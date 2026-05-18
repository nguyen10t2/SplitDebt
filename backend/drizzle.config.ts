import { defineConfig } from "drizzle-kit";
import { get_env } from "./src/helpers";

export default defineConfig({
  out: "./drizzle",
  schema: ["./src/features/*/schema.ts", "./src/features/enum.ts"],
  dialect: "postgresql",
  dbCredentials: {
    url: get_env("DATABASE_URL"),
  },
});
