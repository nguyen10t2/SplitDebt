import logixlysia from "logixlysia";
import pino from "pino";
import { get_env } from "../helpers";

const isDev = get_env("NODE_ENV", "development") === "development";

// Create a standalone pino instance for manual logging
export const logger = pino({
  level: isDev ? "debug" : "info",
  transport: isDev
    ? {
        target: "pino-pretty",
        options: {
          colorize: true,
          translateTime: "HH:MM:ss Z",
          ignore: "pid,hostname",
        },
      }
    : undefined,
});

// The Elysia plugin for automatic request/response logging
export const defaultLogger = logixlysia({
  config: {
    showStartupMessage: true,
    startupMessageFormat: "simple",
    showContextTree: true,
    slowThreshold: 500,
    verySlowThreshold: 1000,
    useColors: isDev,
    ip: true,
    autoRedact: false, // Disabled to avoid ReadableStream issues
    customLogFormat:
      "{now} {level} {duration} {method} {pathname} {status} {ip}",
  },
});
