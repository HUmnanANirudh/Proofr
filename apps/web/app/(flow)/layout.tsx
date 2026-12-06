import { Sidebar } from "@/components/sidebar";
import { Stepper } from "@/components/stepper";

export const dynamic = "force-dynamic";

export default function FlowLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <Sidebar />
      <main className="min-w-0 flex-1 p-4 md:p-8">
        <Stepper />
        {children}
      </main>
    </div>
  );
}
