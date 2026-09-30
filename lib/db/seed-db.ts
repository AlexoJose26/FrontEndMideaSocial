import fs from "node:fs";
import path from "node:path";

import dotenv from "dotenv";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";

import * as schema from "./schema";

// Localiza o .env.local na raiz do projeto
const envPath = path.resolve(process.cwd(), ".env.local");

if (!fs.existsSync(envPath)) {
  throw new Error(
    `Arquivo .env.local não encontrado em:\n${envPath}`,
  );
}

// Carrega explicitamente o .env.local
dotenv.config({
  path: envPath,
});

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    `DATABASE_URL não foi encontrada em:\n${envPath}\n\n` +
      "Verifique se o arquivo .env.local contém DATABASE_URL.",
  );
}

const client = postgres(databaseUrl, {
  prepare: false,
});

export const seedDb = drizzle(client, {
  schema,
});
