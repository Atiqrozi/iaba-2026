"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useAuth } from "@/lib/auth";
import { EventProvider } from "@/lib/event-context";

export function WorkspaceGuard({ children }: { children: ReactNode }) {
  const { user, isReady } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const isAdminRoute =
    pathname.startsWith("/invitations") ||
    pathname.startsWith("/settings") ||
    pathname.startsWith("/audit-logs");

  useEffect(() => {
    if (isReady && !user) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    else if (isReady && user && user.role !== "ADMIN" && isAdminRoute) router.replace("/dashboard");
  }, [isReady, user, pathname, isAdminRoute, router]);

  if (!isReady || !user || (user.role !== "ADMIN" && isAdminRoute)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f3f6fc] text-[#7c879a]">
        <LoaderCircle className="mr-2 size-5 animate-spin text-[#2563d9]" />
        Memuat ruang kerja...
      </div>
    );
  }

  return (
    <EventProvider>
      <AppShell>{children}</AppShell>
    </EventProvider>
  );
}
