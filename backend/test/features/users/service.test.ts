import { beforeEach, describe, expect, mock, test } from "bun:test";
import { UserService } from "../../../src/features/users/service";
import AppError from "../../../src/types/error";

const VALID_HASH =
  "$argon2id$v=19$m=65536,t=3,p=4$c29tZXNhbHQ$Rdesc8v3Bn9487H9UvM4iA";

mock.module("../../../src/utils/hash", () => ({
  hash: mock(() => Promise.resolve(VALID_HASH)),
  verify: mock((h: string, p: string) =>
    Promise.resolve(p === "correct_password"),
  ),
}));

mock.module("../../../src/utils/email", () => ({
  sendOTP: mock(() => Promise.resolve()),
}));

mock.module("../../../src/utils/jwt", () => ({
  default: {
    genAccessToken: mock(() => Promise.resolve("access_token")),
    genRefreshToken: mock(() => Promise.resolve("refresh_token")),
    verifyRefreshToken: mock((t: string) => {
      if (t === "valid_refresh") {
        return Promise.resolve({ jti: "jti", sub: "u1", type: "refresh" });
      }
      throw AppError.Unauthorized("Invalid token");
    }),
  },
}));

describe("UserService - High Coverage", () => {
  let userService: UserService;
  let mockUserRepo: any;
  let mockCache: any;

  beforeEach(() => {
    mockUserRepo = {
      create: mock(),
      findByEmail: mock(),
      findById: mock(),
      softDelete: mock(),
      update: mock(),
    };
    mockCache = {
      delete: mock(),
      get: mock(),
      set: mock(),
    };
    userService = new UserService(mockUserRepo, mockCache);
  });

  describe("requestOtp", () => {
    test("should throw if email already exists", async () => {
      mockUserRepo.findByEmail.mockResolvedValue({ id: "u1" });
      expect(userService.requestOtp("exist@b.com")).rejects.toThrow(
        "USER_ALREADY_EXISTS",
      );
    });

    test("should set cache and send email if email is new", async () => {
      mockUserRepo.findByEmail.mockResolvedValue(null);
      await userService.requestOtp("new@b.com");
      expect(mockCache.set).toHaveBeenCalled();
      const { sendOTP } = require("../../../src/utils/email");
      expect(sendOTP).toHaveBeenCalled();
    });
  });

  describe("signUp", () => {
    test("should throw if OTP is invalid or expired", async () => {
      mockCache.get.mockResolvedValue(null);
      expect(
        userService.signUp({
          email: "a@b.com",
          fullName: "Test User",
          password: "password",
          otp: "123456",
        }),
      ).rejects.toThrow("INVALID_OTP");
    });

    test("should hash password, create user, and delete OTP cache", async () => {
      mockCache.get.mockResolvedValue("123456");
      mockUserRepo.create.mockResolvedValue({
        createdAt: new Date(),
        email: "a@b.com",
        fullName: "Test",
        id: "u1",
        isActive: true,
        passwordHash: VALID_HASH,
        phone: null,
        preferredCurrency: "VND",
        updatedAt: new Date(),
      });
      const res = await userService.signUp({
        email: "a@b.com",
        fullName: "Test User",
        password: "password",
        otp: "123456",
      });

      expect(res.id).toBe("u1");
      expect(mockCache.delete).toHaveBeenCalledWith("otp:a@b.com");
    });
  });

  describe("signIn", () => {
    test("should fail if user not found", async () => {
      mockUserRepo.findByEmail.mockResolvedValue(null);
      expect(
        userService.signIn({ email: "none@ex.com", password: "p" }),
      ).rejects.toThrow("INVALID_CREDENTIALS");
    });

    test("should fail if password incorrect", async () => {
      mockUserRepo.findByEmail.mockResolvedValue({
        id: "u1",
        passwordHash: VALID_HASH,
      });
      expect(
        userService.signIn({ email: "a@b.com", password: "wrong" }),
      ).rejects.toThrow("INVALID_CREDENTIALS");
    });

    test("should succeed and set cache", async () => {
      mockUserRepo.findByEmail.mockResolvedValue({
        id: "u1",
        passwordHash: VALID_HASH,
      });
      const res = await userService.signIn({
        email: "a@b.com",
        password: "correct_password",
      });
      expect(res.accessToken).toBe("access_token");
      expect(mockCache.set).toHaveBeenCalled();
    });
  });

  describe("refresh", () => {
    test("should throw if token missing", async () => {
      expect(userService.refresh(undefined)).rejects.toThrow("INVALID_SESSION");
    });

    test("should throw if jti not in cache", async () => {
      mockCache.get.mockResolvedValue(null);
      expect(userService.refresh("valid_refresh")).rejects.toThrow(
        "INVALID_SESSION",
      );
    });

    test("should succeed and rotate tokens", async () => {
      mockCache.get.mockImplementation((key: string) => {
        if (key.startsWith("refreshToken:")) {
          return Promise.resolve("u1");
        }
        if (key.startsWith("sessions:")) {
          return Promise.resolve(["jti"]);
        }
        return Promise.resolve(null);
      });
      const res = await userService.refresh("valid_refresh");
      expect(res.accessToken).toBe("access_token");
      expect(mockCache.delete).toHaveBeenCalled();
    });
  });

  describe("findById & Caching", () => {
    test("should return from cache if hit", async () => {
      const cached = { fullName: "Cached", id: "u1" };
      mockCache.get.mockResolvedValue(cached);
      const res = await userService.findById("u1");
      expect(res.fullName).toBe("Cached");
      expect(mockUserRepo.findById).not.toHaveBeenCalled();
    });

    test("should fetch from repo and set cache if miss", async () => {
      mockCache.get.mockResolvedValue(null);
      mockUserRepo.findById.mockResolvedValue({
        createdAt: new Date(),
        email: "a@b.com",
        fullName: "Repo",
        id: "u1",
        isActive: true,
        preferredCurrency: "VND",
        updatedAt: new Date(),
      });
      const res = await userService.findById("u1");
      expect(res.fullName).toBe("Repo");
      expect(mockCache.set).toHaveBeenCalled();
    });
  });

  describe("update", () => {
    test("should update repo and cache", async () => {
      mockUserRepo.update.mockResolvedValue({
        createdAt: new Date(),
        email: "a@b.com",
        fullName: "Updated",
        id: "u1",
        isActive: true,
        preferredCurrency: "VND",
        updatedAt: new Date(),
      });
      const res = await userService.update("u1", { fullName: "Updated" });
      expect(res.fullName).toBe("Updated");
      expect(mockCache.set).toHaveBeenCalled();
    });
  });
});
