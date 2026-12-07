import type { NextConfig } from "next";

// Single root .env for the whole monorepo (absent on Vercel, where env vars come from the dashboard).
try {
  process.loadEnvFile("../../.env");
} catch {
  // no root .env: fine
}

const config: NextConfig = {
  transpilePackages: [
    "@coldmail/shared",
    "@coldmail/db",
    "@coldmail/profile-svc",
    "@coldmail/match-svc",
    "@coldmail/compose-svc",
    "@coldmail/outreach-svc",
    "@coldmail/storage",
  ],
};

export default config;
