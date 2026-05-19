import type { UserResponseDto } from "./dto/response";
import type { UserRequestDto } from "./dto/request";
import { UserMapper } from "./dto/map";
import type { UserRepository } from "./repository";
import AppError from "../../types/error";
import { hash, verify } from "../../utils/hash";
import JWT from "../../utils/jwt";
import { v7 as randomUUIDv7 } from "uuid";
import type { CacheStore } from "../../utils/cache";
import { CACHE_EXPIRATION, REFRESH_TOKEN_EXPIRATION } from "../enum";
import { logger } from "../../utils/log";
import { sendOTP } from "../../utils/email";

type UserResponse = UserResponseDto.UserResponse;

export class UserService {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly cache: CacheStore,
  ) {}

  async requestOtp(email: string): Promise<void> {
    const existingUser = await this.userRepo.findByEmail(email);
    if (existingUser) {
      throw AppError.BadRequest("Email đã được sử dụng");
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const key = `otp:${email.toLowerCase()}`;
    await Promise.all([
      this.cache.set(key, otp, 300), // 5 minutes expiration
      sendOTP(email, otp),
    ]);
  }

  async signUp(data: UserRequestDto.SignUpRequest): Promise<UserResponse> {
    const key = `otp:${data.email.toLowerCase()}`;
    const cachedOtp = await this.cache.get<string>(key);

    if (!cachedOtp || cachedOtp !== data.otp) {
      throw AppError.BadRequest("Mã xác thực không chính xác hoặc đã hết hạn");
    }

    const [user] = await Promise.all([
      this.userRepo.create({
        email: data.email.toLowerCase(),
        fullName: data.fullName,
        passwordHash: await hash(data.password),
        phone: null,
        preferredCurrency: "VND",
      }),
      this.cache.delete(key),
    ]);
    logger.info({ email: user.email, userId: user.id }, "User signed up");
    return UserMapper.toResponse(user);
  }

  async signIn(
    data: UserRequestDto.SignInRequest,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const user = await this.userRepo.findByEmail(data.email);
    if (!user) {
      logger.warn(
        { email: data.email },
        "Failed sign-in attempt: Email not found",
      );
      throw AppError.NotFound("Email hoặc mật khẩu không chính xác");
    }
    const isPasswordValid = await verify(user.passwordHash, data.password);
    if (!isPasswordValid) {
      logger.warn(
        { email: data.email, userId: user.id },
        "Failed sign-in attempt: Invalid password",
      );
      throw AppError.Unauthorized("Email hoặc mật khẩu không chính xác");
    }

    const jti = randomUUIDv7();
    const [accessToken, refreshToken] = await Promise.all([
      JWT.genAccessToken({
        sub: user.id,
        type: "access",
      }),
      JWT.genRefreshToken({
        jti,
        sub: user.id,
        type: "refresh",
      }),
    ]);

    const key = `refreshToken:${jti}`;
    await this.cache.set(key, user.id, REFRESH_TOKEN_EXPIRATION);
    logger.info({ email: user.email, userId: user.id }, "User signed in");
    return { accessToken, refreshToken };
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
    await Promise.all([
      this.cache.delete(refreshKey),
      this.cache.delete(userKey),
    ]);
  }

  async refresh(
    oldRefreshToken?: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const invalid = AppError.Unauthorized("Phiên đăng nhập không hợp lệ");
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

    await this.cache.set(newKey, payload.sub, REFRESH_TOKEN_EXPIRATION);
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
      throw AppError.NotFound("Người dùng không tồn tại");
    }
    const response = UserMapper.toResponse(user);
    await this.cache.set(key, response, CACHE_EXPIRATION);
    return response;
  }

  async findByEmail(email: string): Promise<UserResponse> {
    const user = await this.userRepo.findByEmail(email);
    if (!user) {
      throw AppError.NotFound("Người dùng không tồn tại");
    }
    return UserMapper.toResponse(user);
  }

  async update(
    id: string,
    data: UserRequestDto.UpdateUserRequest,
  ): Promise<UserResponse> {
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
      throw AppError.NotFound("Người dùng không tồn tại hoặc đã bị xóa");
    }
    const key = `user:${id}`;
    await this.cache.delete(key);
  }
}
