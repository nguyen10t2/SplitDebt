import { describe, expect, mock, test, beforeEach } from "bun:test";
import { Elysia } from "elysia";

// Mock ioredis before importing ratelimit
let mockIncrValue = 0;
mock.module("ioredis", () => {
  return {
    default: class RedisMock {
      incr() {
        mockIncrValue++;
        return Promise.resolve(mockIncrValue);
      }
      expire() {
        return Promise.resolve(1);
      }
    },
  };
});

import { ratelimit } from "../../src/middlewares/ratelimit";

describe("Rate Limit Middleware", () => {
  beforeEach(() => {
    mockIncrValue = 0;
  });

  const app = new Elysia()
    .use(ratelimit)
    .get("/test", () => "ok", {
      rateLimit: {
        max: 2,
        duration: 60000,
      },
    })
    .get("/unlimited", () => "ok");

  test("should allow requests under the limit", async () => {
    const req1 = new Request("http://localhost/test", {
      headers: { "x-forwarded-for": "127.0.0.1" },
    });
    const res1 = await app.handle(req1);
    expect(res1.status).toBe(200);

    const req2 = new Request("http://localhost/test", {
      headers: { "x-forwarded-for": "127.0.0.1" },
    });
    const res2 = await app.handle(req2);
    expect(res2.status).toBe(200);
  });

  test("should block requests over the limit", async () => {
    // 1st request
    await app.handle(new Request("http://localhost/test"));
    // 2nd request
    await app.handle(new Request("http://localhost/test"));

    // 3rd request (should be blocked)
    const req3 = new Request("http://localhost/test");
    const res3 = await app.handle(req3);

    expect(res3.status).toBe(429);
    const body = await res3.json();
    expect(body.message).toBe("Quá nhiều yêu cầu, vui lòng thử lại sau.");
  });

  test("should NOT rate limit other routes (FIFO fix verification)", async () => {
    // Spam the unlimited route
    for (let i = 0; i < 5; i++) {
      const req = new Request("http://localhost/unlimited");
      const res = await app.handle(req);
      expect(res.status).toBe(200);
    }
  });
});
