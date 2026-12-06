export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="space-y-4">
      <div className="h-9 w-72 animate-pulse rounded-lg bg-foreground/10" />
      <div className="h-4 w-96 max-w-full animate-pulse rounded bg-foreground/5" />
      <div className="mt-8 h-72 animate-pulse rounded-xl bg-foreground/5" />
    </div>
  );
}
