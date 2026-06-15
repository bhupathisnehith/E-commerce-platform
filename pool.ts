import { Pool } from "pg";
import "dotenv/config";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "Missing DATABASE_URL environment variable. Copy .env.example to .env and configure it.",
  );
}

export const pool = new Pool({
  connectionString,
  // Allow self-signed certs on managed Postgres hosts (Render, Railway, etc.)
  ssl: connectionString.includes("sslmode=require")
    ? { rejectUnauthorized: false }
    : undefined,
});

pool.on("error", (err) => {
  console.error("[pg] Unexpected pool error", err);
});
