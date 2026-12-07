"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { api, jsonInit } from "@/lib/api";

export function LogoutButton() {
  const router = useRouter();
  return (
    <Button
      size="sm"
      variant="outline"
      onClick={async () => {
        await api("/admin/logout", jsonInit("POST"));
        router.push("/admin/login");
      }}
    >
      Log out
    </Button>
  );
}
