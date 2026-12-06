import type { NextConfig } from "next";

const config: NextConfig = {
  transpilePackages: [
    "@coldmail/shared",
    "@coldmail/profile-svc",
    "@coldmail/match-svc",
    "@coldmail/compose-svc",
    "@coldmail/outreach-svc",
  ],
};

export default config;
