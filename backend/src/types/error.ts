import Elysia, { t, type TSchema } from "elysia";

export const ok = <T>(message = "OK", data?: T) => ({
  message,
  success: true as const,
  ...(data !== undefined && { data }),
});

export const err = <T>(message = "Error", details?: T) => ({
  message,
  success: false as const,
  ...(details !== undefined && { details }),
});

export const SuccessResponse = <T extends TSchema>(schema?: T) =>
  t.Object({
    data: schema ? t.Optional(schema) : t.Optional(t.Null()),
    message: t.String(),
    success: t.Literal(true),
  });

export const ErrorResponse = <T extends TSchema>(schema?: T) =>
  t.Object({
    details: schema ? t.Optional(schema) : t.Optional(t.Null()),
    message: t.String(),
    success: t.Literal(false),
  });

type HttpError = 400 | 401 | 403 | 404 | 409 | 422 | 500;

class AppError extends Error {
  public readonly status: HttpError;
  private constructor(status: HttpError, message: string) {
    super(message);
    this.status = status;

    Object.setPrototypeOf(this, new.target.prototype);

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  static BadRequest(message = "BadRequest") {
    return new AppError(400, message);
  }

  static Unauthorized(message = "Unauthorized") {
    return new AppError(401, message);
  }

  static Forbidden(message = "Forbidden") {
    return new AppError(403, message);
  }

  static NotFound(message = "Not Found") {
    return new AppError(404, message);
  }

  static Conflict(message = "Conflict") {
    return new AppError(409, message);
  }

  static Unprocessable(message = "Unprocessable Entity") {
    return new AppError(422, message);
  }

  static Internal(message = "Internal Server Error") {
    return new AppError(500, message);
  }
}

import { getLanguageFromHeader, t as translate } from "../utils/i18n";

export const errorHandle = new Elysia({
  name: "AppError",
})
  .error({
    AppError,
  })
  .onError(({ error, code, status, request }) => {
    const lang = getLanguageFromHeader(request.headers.get("accept-language"));

    switch (code) {
      case "AppError": {
        let msg = error.message;
        // Check if message is a JSON string (for params)
        if (msg.startsWith("{") && msg.endsWith("}")) {
          try {
            const parsed = JSON.parse(msg);
            msg = translate(parsed.key, lang, parsed.params);
          } catch {
            msg = translate(error.message, lang);
          }
        } else {
          msg = translate(error.message, lang);
        }
        return status(error.status, err(msg));
      }

      case "NOT_FOUND":
        return status(404, err(translate("NOT_FOUND", lang)));

      case "VALIDATION":
        return status(422, err(translate("VALIDATION_ERROR", lang)));

      default:
        return status(500, err(translate("INTERNAL_SERVER_ERROR", lang)));
    }
  })
  .as("global");

export default AppError;
