import { Stepper } from "@/components/stepper";

export const dynamic = "force-dynamic";

export default function FlowLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-2 px-4 py-3 md:px-8">
          <span className="text-lg font-semibold tracking-tight">Coldmail</span>
          <Stepper />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 md:px-8">{children}</main>
    </>
  );
}
