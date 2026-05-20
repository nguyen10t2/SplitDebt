import type { UserResponseDto } from "./dto/response";
import type { UserRequestDto } from "./dto/request";
import { UserMapper } from "./dto/map";
import type { UserRepository } from "./repository";
import AppError from "../../types/error";
import { hash, verify } from "../../utils/hash";
import JWT from "../../utils/jwt";
import { v7 as randomUUIDv7 } from "uuid";
import type { CacheStore } from "../../utils/cache";
import { CACHE_EXPIRATION, REFRESH_TOKEN_EXPIRATION, OTP_EXPIRATION, Currency } from "../enum";
import { logger } from "../../utils/log";
import { sendOTP } from "../../utils/email";
import { generateOTP } from "../../utils/random";

type UserResponse = UserResponseDto.UserResponse;

export class UserService {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly cache: CacheStore,
  ) {}

  async requestOtp(email: string): Promise<void> {
    const existingUser = await this.userRepo.findByEmail(email);
    if (existingUser) {
      throw AppError.BadRequest("USER_ALREADY_EXISTS");
    }

    const otp = generateOTP();
    const key = `otp:${email.toLowerCase()}`;
    await Promise.all([this.cache.set(key, otp, OTP_EXPIRATION), sendOTP(email, otp)]);
  }

  async signUp(data: UserRequestDto.SignUpRequest): Promise<UserResponse> {
    const key = `otp:${data.email.toLowerCase()}`;
    const cachedOtp = await this.cache.get<string>(key);

    if (!cachedOtp || cachedOtp !== data.otp) {
      throw AppError.BadRequest("INVALID_OTP");
    }

    const [user] = await Promise.all([
      this.userRepo.create({
        email: data.email.toLowerCase(),
        fullName: data.fullName,
        passwordHash: await hash(data.password),
        phone: null,
        preferredCurrency: Currency.VND,
      }),
      this.cache.delete(key),
    ]);
    logger.info({ email: user.email, userId: user.id }, "User signed up");
    return UserMapper.toResponse(user);
  }

  private async createSession(userId: string): Promise<{ accessToken: string; refreshToken: string }> {
    const jti = randomUUIDv7();
    const [accessToken, refreshToken] = await Promise.all([
      JWT.genAccessToken({
        sub: userId,
        type: "access",
      }),
      JWT.genRefreshToken({
        jti,
        sub: userId,
        type: "refresh",
      }),
    ]);

    const key = `refreshToken:${jti}`;
    
    // Manage max sessions per user to prevent cache bloat
    const sessionKey = `sessions:${userId}`;
    const MAX_SESSIONS = 5;
    
    const activeSessions = (await this.cache.get<string[]>(sessionKey)) || [];
    activeSessions.push(jti);
    
    if (activeSessions.length > MAX_SESSIONS) {
      // Remove oldest sessions if limit exceeded
      const oldestSessions = activeSessions.splice(0, activeSessions.length - MAX_SESSIONS);
      await Promise.all(
        oldestSessions.map((oldJti) => this.cache.delete(`refreshToken:${oldJti}`))
      );
    }

    await Promise.all([
      this.cache.set(key, userId, REFRESH_TOKEN_EXPIRATION),
      this.cache.set(sessionKey, activeSessions, REFRESH_TOKEN_EXPIRATION)
    ]);
    
    return { accessToken, refreshToken };
  }

  async signIn(
    data: UserRequestDto.SignInRequest,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const user = await this.userRepo.findByEmail(data.email);
    if (!user) {
      logger.warn({ email: data.email }, "Failed sign-in attempt: Email not found");
      throw AppError.NotFound("INVALID_CREDENTIALS");
    }
    
    // If user registered with Google only, they might not have a password
    if (!user.passwordHash) {
      throw AppError.Unauthorized("PLEASE_USE_GOOGLE_LOGIN");
    }
    
    const isPasswordValid = await verify(user.passwordHash, data.password);
    if (!isPasswordValid) {
      logger.warn(
        { email: data.email, userId: user.id },
        "Failed sign-in attempt: Invalid password",
      );
      throw AppError.Unauthorized("INVALID_CREDENTIALS");
    }

    const tokens = await this.createSession(user.id);
    logger.info({ email: user.email, userId: user.id }, "User signed in");
    return tokens;
  }

  async signInWithGoogle(
    googleId: string,
    email: string,
    fullName: string,
    avatarUrl?: string
  ): Promise<{ accessToken: string; refreshToken: string }> {
    let user = await this.userRepo.findByGoogleId(googleId);

    if (!user) {
      // Try finding by email to link accounts
      user = await this.userRepo.findByEmail(email);
      
      if (user) {
        // Link google account to existing email
        user = await this.userRepo.update(user.id, { 
          googleId, 
          avatarUrl: user.avatarUrl || avatarUrl 
        });
        logger.info({ userId: user.id, email }, "Linked Google account to existing user");
      } else {
        // Create new user
        user = await this.userRepo.create({
          email: email.toLowerCase(),
          fullName,
          googleId,
          avatarUrl,
          emailVerified: true, // Google verified it
          passwordHash: null, // No password for Google users
          phone: null,
          preferredCurrency: Currency.VND,
        });
        logger.info({ userId: user.id, email }, "Created new user via Google Sign-In");
      }
    } else {
      // Update avatar if it changed (optional, but good practice)
      if (avatarUrl && user.avatarUrl !== avatarUrl) {
         await this.userRepo.update(user.id, { avatarUrl });
      }
    }

    const tokens = await this.createSession(user.id);
    logger.info({ email: user.email, userId: user.id }, "User signed in with Google");
    return tokens;
  }


  async signOut(refreshToken?: string): Promise<void> {
    if (!refreshToken) {
      return;
    }
    const payload = await JWT.verifyRefreshToken(refreshToken);
    if (payload.type !== "refresh" || !payload.jti) {
      return;
    }
    const refreshKey = `refreshToken:${payload.jti}`;
    const userKey = `user:${payload.sub}`;
    const sessionKey = `sessions:${payload.sub}`;

    const activeSessions = (await this.cache.get<string[]>(sessionKey)) || [];
    const updatedSessions = activeSessions.filter((jti) => jti !== payload.jti);

    const promises: Promise<void>[] = [
      this.cache.delete(refreshKey),
      this.cache.delete(userKey)
    ];

    if (updatedSessions.length === 0) {
      promises.push(this.cache.delete(sessionKey));
    } else {
      promises.push(this.cache.set(sessionKey, updatedSessions, REFRESH_TOKEN_EXPIRATION));
    }

    await Promise.all(promises);
  }

  async refresh(oldRefreshToken?: string): Promise<{ accessToken: string; refreshToken: string }> {
    const invalid = AppError.Unauthorized("INVALID_SESSION");
    if (!oldRefreshToken) {
      throw invalid;
    }
    const payload = await JWT.verifyRefreshToken(oldRefreshToken);
    if (payload.type !== "refresh" || !payload.jti) {
      throw invalid;
    }
    const key = `refreshToken:${payload.jti}`;
    if (!(await this.cache.get(key))) {
      throw invalid;
    }

    const newJti = randomUUIDv7();
    const newKey = `refreshToken:${newJti}`;

    const sessionKey = `sessions:${payload.sub}`;
    const activeSessions = (await this.cache.get<string[]>(sessionKey)) || [];
    
    // Replace old JTI with new JTI in active sessions
    const updatedSessions = activeSessions.filter((jti) => jti !== payload.jti);
    updatedSessions.push(newJti);

    const [newAccessToken, newRefreshToken] = await Promise.all([
      JWT.genAccessToken({
        sub: payload.sub,
        type: "access",
      }),
      JWT.genRefreshToken({
        jti: newJti,
        sub: payload.sub,
        type: "refresh",
      }),
      this.cache.delete(key),
    ]);

    await Promise.all([
      this.cache.set(newKey, payload.sub, REFRESH_TOKEN_EXPIRATION),
      this.cache.set(sessionKey, updatedSessions, REFRESH_TOKEN_EXPIRATION)
    ]);

    return { accessToken: newAccessToken, refreshToken: newRefreshToken };
  }

  async findById(id: string): Promise<UserResponse> {
    const key = `user:${id}`;
    const cachedUser = await this.cache.get<UserResponse>(key);
    if (cachedUser) {
      return cachedUser;
    }
    const user = await this.userRepo.findById(id);
    if (!user) {
      throw AppError.NotFound("USER_NOT_FOUND");
    }
    const response = UserMapper.toResponse(user);
    await this.cache.set(key, response, CACHE_EXPIRATION);
    return response;
  }

  async findByEmail(email: string): Promise<UserResponse> {
    const user = await this.userRepo.findByEmail(email);
    if (!user) {
      throw AppError.NotFound("USER_NOT_FOUND");
    }
    return UserMapper.toResponse(user);
  }

  async update(id: string, data: UserRequestDto.UpdateUserRequest): Promise<UserResponse> {
    const updatedUser = await this.userRepo.update(id, {
      fullName: data.fullName,
      isActive: data.isActive,
      phone: data.phone ?? null,
      preferredCurrency: data.preferredCurrency,
    });

    const response = UserMapper.toResponse(updatedUser);
    const key = `user:${id}`;
    await this.cache.set(key, response, CACHE_EXPIRATION);
    return response;
  }

  async delete(id: string): Promise<void> {
    const result = await this.userRepo.softDelete(id);
    if (!result) {
      throw AppError.NotFound("USER_NOT_FOUND");
    }
    const key = `user:${id}`;
    await this.cache.delete(key);
  }

  async changePassword(userId: string, data: UserRequestDto.ChangePasswordRequest): Promise<void> {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw AppError.NotFound("USER_NOT_FOUND");
    }

    const isPasswordValid = await verify(user.passwordHash, data.oldPassword);
    if (!isPasswordValid) {
      throw AppError.BadRequest("INVALID_OLD_PASSWORD");
    }

    const passwordHash = await hash(data.newPassword);
    await this.userRepo.update(userId, { passwordHash });

    // Force re-login on all devices by deleting active refresh tokens and user cache
    const sessionKey = `sessions:${userId}`;
    const activeSessions = (await this.cache.get<string[]>(sessionKey)) || [];
    
    await Promise.all([
      this.cache.delete(`user:${userId}`),
      this.cache.delete(sessionKey),
      ...activeSessions.map((jti) => this.cache.delete(`refreshToken:${jti}`))
    ]);

    logger.info({ userId }, "User changed password");
  }

  async requestForgotPasswordOtp(email: string): Promise<void> {
    const user = await this.userRepo.findByEmail(email);
    if (!user) {
      // Return early but don't throw to prevent email enumeration
      return;
    }

    const otp = generateOTP();
    const key = `forgot_otp:${email.toLowerCase()}`;
    await Promise.all([this.cache.set(key, otp, OTP_EXPIRATION), sendOTP(email, otp)]);
  }

  async resetPassword(data: UserRequestDto.ResetPasswordRequest): Promise<void> {
    const key = `forgot_otp:${data.email.toLowerCase()}`;
    const cachedOtp = await this.cache.get<string>(key);

    if (!cachedOtp || cachedOtp !== data.otp) {
      throw AppError.BadRequest("INVALID_OTP");
    }

    const user = await this.userRepo.findByEmail(data.email);
    if (!user) {
      throw AppError.NotFound("USER_NOT_FOUND");
    }

    const passwordHash = await hash(data.newPassword);
    
    // Invalidate all active sessions
    const sessionKey = `sessions:${user.id}`;
    const activeSessions = (await this.cache.get<string[]>(sessionKey)) || [];

    await Promise.all([
      this.userRepo.update(user.id, { passwordHash }),
      this.cache.delete(key),
      this.cache.delete(`user:${user.id}`), // Invalidate user cache
      this.cache.delete(sessionKey),
      ...activeSessions.map((jti) => this.cache.delete(`refreshToken:${jti}`))
    ]);

    logger.info({ userId: user.id }, "User reset password");
  }
}
