import { Elysia } from "elysia";

export const security = new Elysia({ name: "security" })
  .onBeforeHandle(({ set }) => {
    set.headers["X-Content-Type-Options"] = "nosniff";
    set.headers["X-Frame-Options"] = "DENY";
    set.headers["X-XSS-Protection"] = "1; mode=block";
    set.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains";
    set.headers["Content-Security-Policy"] = "default-src 'self'";
    set.headers["Referrer-Policy"] = "no-referrer";
  });
