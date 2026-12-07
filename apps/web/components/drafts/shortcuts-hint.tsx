const Key = ({ k }: { k: string }) => (
  <kbd className="rounded border border-border bg-surface px-1.5 font-sans text-xs">{k}</kbd>
);

/** Static, so the Drafts page renders it on the server and passes it into the editor. */
export function ShortcutsHint() {
  return (
    <p className="hidden text-xs text-muted lg:block">
      Shortcuts: <Key k="J" /> <Key k="K" /> move between people · <Key k="E" /> edit the message ·{" "}
      <Key k="S" /> send a test
    </p>
  );
}
