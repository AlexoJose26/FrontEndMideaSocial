import { defineConfig } from "drizzle-kit";
import dotenv from "dotenv";

dotenv.config({
  path: ".env.local",
});

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL não encontrada no arquivo .env.local",
  );
}

export default defineConfig({
  schema: "./lib/db/schema.ts",

  out: "./drizzle",

  dialect: "postgresql",

  dbCredentials: {
    url: process.env.DATABASE_URL,
  },

  strict: true,

  verbose: true,
});
