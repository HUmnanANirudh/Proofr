"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Notice } from "@/components/ui/page";
import { api, jsonInit } from "@/lib/api";
import { useAction } from "@/lib/use-action";

const COPY = {
  login: {
    cta: "Log in",
    other: ["New here?", "Create an account", "/signup"],
    autocomplete: "current-password",
  },
  signup: {
    cta: "Create account",
    other: ["Already have an account?", "Log in", "/login"],
    autocomplete: "new-password",
  },
} as const;

/** One form for both: sign up sends a new person to About you, log in sends an admin to /admin. */
export function AuthForm({ mode }: { mode: keyof typeof COPY }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { busy, msg, run } = useAction();
  const copy = COPY[mode];
  const submit = () =>
    run(async () => {
      const res = await api<{ role?: string }>(
        `/auth/${mode}`,
        jsonInit("POST", { email, password }),
      );
      router.push(res.role === "admin" ? "/admin" : "/onboarding");
      router.refresh();
    });

  return (
    <form
      className="max-w-sm space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <Field label="Email">
        <Input
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </Field>
      <Field label="Password" hint={mode === "signup" ? "At least 8 characters." : undefined}>
        <Input
          type="password"
          autoComplete={copy.autocomplete}
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </Field>
      {msg && !msg.ok && <Notice ok={false}>{msg.text}</Notice>}
      <Button type="submit" className="w-full" disabled={busy || !email || !password}>
        {busy && <Loader2 className="size-4 animate-spin" />}
        {copy.cta}
      </Button>
      <p className="text-sm text-muted">
        {copy.other[0]}{" "}
        <Link
          href={copy.other[2]}
          className="font-semibold text-primary underline-offset-2 hover:underline"
        >
          {copy.other[1]}
        </Link>
      </p>
    </form>
  );
}
