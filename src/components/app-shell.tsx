"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  CalendarDays,
  ClipboardList,
  FileBarChart2,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  ScanLine,
  Settings,
  UsersRound,
  X,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useEvent } from "@/lib/event-context";
import { formatDate, initials } from "@/lib/format";
import type { UserRole } from "@/lib/types";

const navigation = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Peserta", href: "/guests", icon: UsersRound },
  { label: "Check-in", href: "/check-in", icon: ScanLine },
  { label: "Email Undangan", href: "/invitations", icon: Mail, admin: true },
  { label: "Laporan", href: "/reports", icon: FileBarChart2 },
  { label: "Pengaturan", href: "/settings/events", icon: Settings, admin: true },
  { label: "Audit Log", href: "/audit-logs", icon: ClipboardList, admin: true },
];

function LogoBlock({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`flex items-center ${compact ? "gap-2.5" : "flex-col gap-2"}`}>
      <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/15 bg-white p-1">
        <Image
          src="/Logo%20IABA.jpeg"
          alt="Logo IABA"
          width={42}
          height={42}
          className="size-full rounded-full object-cover"
          priority
        />
      </div>
      <div className={compact ? "text-left" : "text-center"}>
        <p className="text-[11px] font-semibold leading-tight text-white">Road To IABA</p>
        <p className="text-[10px] leading-tight text-slate-300">East Java Chapter</p>
      </div>
    </div>
  );
}

function SidebarContent({
  role,
  pathname,
  onNavigate,
  onLogout,
}: {
  role: UserRole;
  pathname: string;
  onNavigate?: () => void;
  onLogout: () => void;
}) {
  return (
    <>
      <div className="border-b border-white/10 px-5 py-5">
        <LogoBlock />
      </div>
      <nav className="flex-1 space-y-1 px-3 py-5">
        {navigation
          .filter((item) => !item.admin || role === "ADMIN")
          .map(({ label, href, icon: Icon }) => {
            const active =
              pathname === href ||
              (href !== "/dashboard" && pathname.startsWith(href.split("/").slice(0, 2).join("/")));
            return (
              <Link
                key={href}
                href={href}
                onClick={onNavigate}
                className={`group flex h-10 items-center gap-3 rounded-md px-3 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#102344] ${
                  active
                    ? "bg-[#2563d9] !text-white shadow-sm"
                    : "!text-white hover:bg-white/15"
                }`}
              >
                <Icon className="size-4 shrink-0 !text-white" strokeWidth={1.8} />
                <span>{label}</span>
              </Link>
            );
          })}
      </nav>
      <div className="border-t border-white/10 p-4">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#dce7ff] text-[10px] font-bold text-[#2459bc]">
            PE
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] font-medium text-white">Panitia Event</p>
            <p className="text-[10px] text-slate-400">{role === "ADMIN" ? "Administrator" : "Panitia"}</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="rounded p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
            aria-label="Logout"
            title="Logout"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  const { events, selectedEvent, selectedEventId, setSelectedEventId, loading } = useEvent();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [health, setHealth] = useState<"ok" | "unavailable" | "unknown">("unknown");

  useEffect(() => {
    let active = true;
    const check = async () => {
      try {
        const result = await api.get<{ status: "ok" | "unavailable" }>("/health");
        if (active) setHealth(result.status);
      } catch {
        if (active) setHealth("unavailable");
      }
    };
    void check();
    const timer = window.setInterval(() => void check(), 60_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const logout = async () => {
    try {
      await signOut();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Tidak dapat menghubungi backend.");
    }
  };

  return (
    <div className="min-h-screen bg-[#f3f6fc] lg:pl-[224px]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[224px] flex-col bg-[#102344] lg:flex">
        <SidebarContent
          role={user?.role ?? "PANITIA"}
          pathname={pathname}
          onLogout={() => void logout()}
        />
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            aria-label="Tutup menu"
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-0 bg-slate-950/45"
          />
          <aside className="absolute inset-y-0 left-0 flex w-[260px] flex-col bg-[#102344] shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute right-3 top-3 z-10 rounded p-2 text-white/70 hover:bg-white/10 hover:text-white"
              aria-label="Tutup navigasi"
            >
              <X className="size-4" />
            </button>
            <SidebarContent
              role={user?.role ?? "PANITIA"}
              pathname={pathname}
              onNavigate={() => setMobileMenuOpen(false)}
              onLogout={() => void logout()}
            />
          </aside>
        </div>
      )}

      <header className="sticky top-0 z-20 flex h-[62px] items-center justify-between border-b border-[#e4eaf3] bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="rounded-md p-2 text-[#33435d] hover:bg-slate-100 lg:hidden"
            aria-label="Buka navigasi"
          >
            <Menu className="size-5" />
          </button>
          <div className="flex items-center gap-2 text-[11px] font-medium text-[#57647a]">
            <CalendarDays className="size-3.5 text-[#6d7b91]" />
            <span>{formatDate(selectedEvent?.eventDate, { weekday: "long" })}</span>
          </div>
          <div className="hidden h-6 w-px bg-[#e4eaf3] sm:block" />
          <label className="hidden items-center gap-2 text-[11px] text-[#65728a] md:flex">
            Acara
            <select
              value={selectedEventId}
              disabled={loading || events.length === 0}
              onChange={(event) => setSelectedEventId(event.target.value)}
              className="max-w-[200px] cursor-pointer truncate rounded-md border border-[#e4eaf3] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#24344f] outline-none focus:border-[#2563d9]"
              aria-label="Pilih acara"
            >
              {events.length === 0 && <option value="">Acara belum tersedia</option>}
              {events.map((event) => (
                <option key={event._id} value={event._id}>
                  {event.eventName}
                </option>
              ))}
            </select>
          </label>
          <label className="md:hidden">
            <select
              value={selectedEventId}
              disabled={loading || events.length === 0}
              onChange={(event) => setSelectedEventId(event.target.value)}
              className="max-w-[132px] truncate rounded-md border border-[#e4eaf3] bg-white px-2 py-1 text-[10px] font-medium text-[#315fb0] outline-none focus-visible:ring-2 focus-visible:ring-[#2563d9]/30 disabled:opacity-70"
              aria-label="Pilih acara"
            >
              {events.length === 0 && <option value="">Acara belum tersedia</option>}
              {events.map((event) => (
                <option key={event._id} value={event._id}>
                  {event.eventName}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex items-center gap-3">
          <span
            className="hidden items-center gap-1.5 text-[9px] text-[#7b879a] xl:flex"
            title={health === "ok" ? "Backend terhubung" : "Backend tidak tersedia"}
          >
            <span className={`size-1.5 rounded-full ${health === "ok" ? "bg-[#1fae8a]" : health === "unavailable" ? "bg-[#e25361]" : "bg-[#c6cfdb]"}`} />
            {health === "ok" ? "Terhubung" : health === "unavailable" ? "Backend offline" : "Memeriksa"}
          </span>
          <button
            type="button"
            className="relative rounded-md p-2 text-[#66748b] hover:bg-slate-100"
            aria-label="Notifikasi"
            title="Notifikasi"
          >
            <Bell className="size-[17px]" strokeWidth={1.8} />
            <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-[#2563d9]" />
          </button>
          <Link href="/profile" className="flex size-8 items-center justify-center rounded-full bg-[#dbe7ff] text-[10px] font-bold text-[#2858ad]" aria-label="Profil dan keamanan akun">
            {initials(user?.fullName)}
          </Link>
          <span className="hidden max-w-[130px] truncate text-[11px] font-medium text-[#536179] sm:block">
            {user?.fullName}
          </span>
        </div>
      </header>

      <main className="mx-auto min-h-[calc(100vh-62px)] w-full max-w-[1500px] px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-7">
        {children}
      </main>
    </div>
  );
}

