export const SERVICES = {
  profile: { port: 4001, envUrl: "PROFILE_SVC_URL" },
  match: { port: 4002, envUrl: "MATCH_SVC_URL" },
  compose: { port: 4003, envUrl: "COMPOSE_SVC_URL" },
  outreach: { port: 4004, envUrl: "OUTREACH_SVC_URL" },
} as const;

export type ServiceName = keyof typeof SERVICES;

export const isServiceName = (s: string): s is ServiceName => s in SERVICES;
