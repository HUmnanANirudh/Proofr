import type { NextConfig } from "next";

// Single root .env for the whole monorepo (absent on Vercel, where env vars come from the dashboard).
try {
  process.loadEnvFile("../../.env");
} catch {
  // no root .env: fine
}

const config: NextConfig = {
  transpilePackages: [
    "@proofr/shared",
    "@proofr/db",
    "@proofr/profile-svc",
    "@proofr/match-svc",
    "@proofr/compose-svc",
    "@proofr/outreach-svc",
    "@proofr/storage",
  ],
};

export default config;
