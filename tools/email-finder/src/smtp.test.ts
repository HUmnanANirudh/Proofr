import { describe, expect, it } from "vitest";
import { classify, providerFromMx } from "./smtp";

describe("smtp helpers", () => {
  it("classifies RCPT replies", () => {
    expect(classify(250)).toBe("accepted");
    expect(classify(550)).toBe("rejected");
    expect(classify(451)).toBe("unknown");
  });
  it("detects the mail provider from the MX host", () => {
    expect(providerFromMx("aspmx.l.google.com")).toBe("google");
    expect(providerFromMx("acme-com.mail.protection.outlook.com")).toBe("microsoft");
    expect(providerFromMx("mx.zoho.in")).toBe("other");
  });
});
