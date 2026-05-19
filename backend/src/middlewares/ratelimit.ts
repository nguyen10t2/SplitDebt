import { Elysia } from "elysia";
import Redis from "ioredis";
import { get_env } from "../helpers";

const redisClient = new Redis(get_env("REDIS_URL"));

export const ratelimit = new Elysia({ name: "ratelimit" })
  .macro({
    rateLimit(config: { max: number; duration: number }) {
      return {
        async beforeHandle({ request, status }) {
          const ip = request.headers.get("x-forwarded-for") || "unknown";
          const url = new URL(request.url).pathname;
          const key = `ratelimit:${url}:${ip}`;

          const current = await redisClient.incr(key);
          if (current === 1) {
            await redisClient.expire(key, Math.floor(config.duration / 1000));
          }

          if (current > config.max) {
            return status(429, {
              status: 429,
              message: "Quá nhiều yêu cầu, vui lòng thử lại sau.",
            });
          }
        },
      };
    },
  })
  .as("scoped");
