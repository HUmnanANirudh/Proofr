import type { ProbeResult } from "./smtp";

export type Status = "valid" | "catch_all" | "invalid" | "unknown";

/** valid beats catch_all-with-a-likely-pattern, which beats unknown. Confidence is 0-100. */
export function score(
  result: ProbeResult | "catch_all",
  prior: number,
): { status: Status; confidence: number } {
  switch (result) {
    case "accepted":
      return { status: "valid", confidence: 95 };
    case "catch_all":
      return { status: "catch_all", confidence: Math.round(40 + prior * 40) };
    case "rejected":
      return { status: "invalid", confidence: 0 };
    default:
      return { status: "unknown", confidence: Math.round(prior * 45) }; // a guess from format frequency alone
  }
}
