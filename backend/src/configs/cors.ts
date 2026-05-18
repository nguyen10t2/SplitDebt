import { get_env } from "../helpers";

export const corsConfig = {
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  origin: [get_env("FRONTEND_URL", "http://localhost:5173")],
};
