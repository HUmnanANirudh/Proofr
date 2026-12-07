"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/** A native <dialog>: focus is trapped, Esc closes, and the page behind is inert. Closing drops `?person=`. */
export function DrawerShell({
  closeHref,
  label = "Profile",
  children,
}: {
  closeHref: string;
  label?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onClose={() => router.replace(closeHref, { scroll: false })}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-md bg-surface p-0 text-foreground shadow-2xl"
    >
      <div className="space-y-6 p-6">
        <button
          aria-label="Close"
          onClick={() => ref.current?.close()}
          className="float-right rounded-lg p-2 transition-colors hover:bg-foreground/10 active:scale-90"
        >
          <X className="size-4" />
        </button>
        {children}
      </div>
    </dialog>
  );
}
