"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { api, jsonInit } from "@/lib/api";

export function LogoutButton() {
  const router = useRouter();
  return (
    <Button
      size="sm"
      variant="ghost"
      onClick={async () => {
        await api("/auth/logout", jsonInit("POST"));
        router.push("/");
        router.refresh();
      }}
    >
      Log out
    </Button>
  );
}
