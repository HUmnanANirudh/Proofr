import { Sidebar } from "@/components/sidebar";

export const dynamic = "force-dynamic";

export default function FlowLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1">
      <Sidebar />
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}
