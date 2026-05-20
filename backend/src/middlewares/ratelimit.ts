import { Elysia } from "elysia";
import Redis from "ioredis";
import { get_env } from "../helpers";
import { getLanguageFromHeader, t as translate } from "../utils/i18n";

const redisClient = new Redis(get_env("REDIS_URL"));

export const ratelimit = new Elysia({ name: "ratelimit" })
  .macro({
    rateLimit(config: { max: number; duration: number }) {
      return {
        async beforeHandle({ request, status, server }) {
          let ip = request.headers.get("x-forwarded-for");
          
          if (!ip && server) {
             const serverIp = server.requestIP(request);
             if (serverIp) {
                 ip = serverIp.address;
             }
          }
          
          ip = ip || "127.0.0.1";

          const url = new URL(request.url).pathname;
          const key = `ratelimit:${url}:${ip}`;

          const current = await redisClient.incr(key);
          if (current === 1) {
            await redisClient.expire(key, Math.floor(config.duration / 1000));
          }

          if (current > config.max) {
            const lang = request.headers.get("accept-language") || "vi";
            return status(429, {
              status: 429,
              message: translate("TOO_MANY_REQUESTS", getLanguageFromHeader(lang)),
            });
          }
        },
      };
    },
  })
  .as("scoped");
