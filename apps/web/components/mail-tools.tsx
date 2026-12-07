"use client";

import { useState } from "react";
import { MERGE_TAGS, TemplateSchema, type Deliverability, type Template } from "@coldmail/shared";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { api, jsonInit } from "@/lib/api";
import { cn } from "@/lib/utils";

type Content = { subject: string; body: string };

/** Load, save, duplicate and delete templates. Templates keep their {{merge tags}} unfilled. */
export function TemplateBar({
  templates,
  onTemplates,
  current,
  onUse,
}: {
  templates: Template[];
  onTemplates: (t: Template[]) => void;
  current: Content;
  onUse: (t: Content) => void;
}) {
  const [picked, setPicked] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const chosen = templates.find((t) => String(t.id) === picked);

  const add = async (n: string, c: Content) => {
    setError("");
    try {
      const made = TemplateSchema.parse(
        await api("/compose/templates", jsonInit("POST", { name: n, ...c })),
      );
      onTemplates([made, ...templates]);
      setPicked(String(made.id));
      setName("");
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const remove = async () => {
    if (!chosen) return;
    setError("");
    try {
      await api(`/compose/templates/${chosen.id}`, jsonInit("DELETE"));
      onTemplates(templates.filter((t) => t.id !== chosen.id));
      setPicked("");
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <fieldset className="space-y-2 rounded-xl border border-border bg-surface p-3">
      <legend className="px-1 text-sm font-semibold">Templates</legend>
      <div className="flex flex-wrap items-center gap-2">
        <Select aria-label="Template" value={picked} onChange={(e) => setPicked(e.target.value)}>
          <option value="">{templates.length ? "Choose a template" : "No templates yet"}</option>
          {templates.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </Select>
        <Button
          size="sm"
          variant="outline"
          disabled={!chosen}
          onClick={() => chosen && onUse(chosen)}
        >
          Use
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={!chosen}
          onClick={() => chosen && add(`${chosen.name} copy`, chosen)}
        >
          Duplicate
        </Button>
        <Button size="sm" variant="ghost" disabled={!chosen} onClick={remove}>
          Delete
        </Button>
      </div>
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) void add(name.trim(), current);
        }}
      >
        <Input
          aria-label="Template name"
          placeholder="Name this draft as a template"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-64"
        />
        <Button size="sm" variant="outline" type="submit" disabled={!name.trim()}>
          Save as template
        </Button>
      </form>
      <p className="text-xs text-muted">
        Merge tags: {MERGE_TAGS.map((t) => `{{${t}}}`).join(" ")}. They fill in when you send.
      </p>
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}

export function Preview({ subject, body }: Content) {
  return (
    <div className="space-y-1.5">
      <h3 className="text-sm font-semibold">Preview with real values</h3>
      <div className="rounded-lg border border-border bg-surface px-4 py-3 text-sm">
        <p className="font-medium">{subject}</p>
        <p className="mt-2 whitespace-pre-wrap leading-relaxed">{body}</p>
      </div>
    </div>
  );
}

export function CheckPanel({ result }: { result: Deliverability }) {
  const tone =
    result.score >= 85 ? "text-success" : result.score >= 60 ? "text-warn" : "text-danger";
  return (
    <section aria-label="Deliverability check" className="space-y-2">
      <h3 className="text-sm font-semibold">
        Deliverability <span className={cn("tabular-nums", tone)}>{result.score}/100</span>
      </h3>
      <ul className="space-y-1 text-sm">
        {result.checks.map((c) => (
          <li key={c.id} className={c.ok ? "text-muted" : "text-foreground"}>
            <span aria-hidden>{c.ok ? "✓ " : "✗ "}</span>
            <span className="sr-only">{c.ok ? "Passed: " : "Fix: "}</span>
            {c.ok ? passed[c.id] : c.message}
          </li>
        ))}
      </ul>
    </section>
  );
}

const passed: Record<string, string> = {
  length: "Good length",
  subject: "Subject is short and calm",
  links: "Links are fine",
  attachment: "No attachment",
  spam: "No spam-like words",
  personal: "Personal: first name and a shared fact",
  "opt-out": "Polite opt-out present",
  tags: "All merge tags filled",
};
