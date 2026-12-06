"use client";

import { Button } from "@/components/ui/button";

export default function FlowError({ reset }: { reset: () => void }) {
  return (
    <div role="alert" className="max-w-lg rounded-xl bg-danger-soft p-6 text-danger">
      <p className="font-medium">We couldn&apos;t load this page.</p>
      <p className="mt-1 text-sm">
        Your work is safe. Check your connection and the database, then try again.
      </p>
      <Button variant="outline" className="mt-4" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
