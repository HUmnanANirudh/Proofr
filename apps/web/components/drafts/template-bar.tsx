"use client";

import { useState } from "react";
import { MERGE_TAGS, TemplateSchema, type Template } from "@coldmail/shared";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { api, jsonInit } from "@/lib/api";

export type Content = { subject: string; body: string };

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
    <details className="rounded-lg bg-surface p-3 [&>*:not(summary)]:mt-3">
      <summary className="cursor-pointer text-sm font-semibold">
        Templates
        {templates.length > 0 && (
          <span className="font-normal text-muted"> ({templates.length})</span>
        )}
      </summary>
      {templates.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <Select aria-label="Template" value={picked} onChange={(e) => setPicked(e.target.value)}>
            <option value="">Choose a template</option>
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
      )}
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
    </details>
  );
}
