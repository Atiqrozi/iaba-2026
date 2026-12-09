"use client";

import type { ReactNode } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CalendarDays,
  CheckCircle2,
  CircleHelp,
  Clock3,
  LoaderCircle,
  Mail,
  UsersRound,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEvent } from "@/lib/event-context";
import { compactNumber } from "@/lib/format";
import type { EventRecord, PageMeta } from "@/lib/types";

export function StatCard({
  label,
  value,
  note,
  icon,
  tone = "blue",
  badge,
}: {
  label: string;
  value: number | string;
  note?: string;
  icon: "guests" | "check" | "clock" | "mail";
  tone?: "blue" | "green" | "red" | "gold";
  badge?: string;
}) {
  const iconMap = {
    guests: UsersRound,
    check: CheckCircle2,
    clock: Clock3,
    mail: Mail,
  };
  const colors = {
    blue: "bg-[#eaf1ff] text-[#2862ce]",
    green: "bg-[#e1f7f0] text-[#16a681]",
    red: "bg-[#fff0f1] text-[#df5965]",
    gold: "bg-[#fff7e6] text-[#c28b22]",
  };
  const Icon = iconMap[icon];
  return (
    <div className="flex min-h-[82px] items-center gap-3 rounded-lg border border-[#e7edf5] bg-white px-3.5 py-3 shadow-[0_1px_2px_rgba(27,45,75,0.03)] sm:px-4">
      <div className={`flex size-10 shrink-0 items-center justify-center rounded-full ${colors[tone]}`}>
        <Icon className="size-[18px]" strokeWidth={2} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[10px] font-medium text-[#748198] sm:text-[11px]">{label}</p>
        <p className="mt-0.5 text-[20px] font-bold leading-none text-[#1a2942] sm:text-[22px]">
          {typeof value === "number" ? compactNumber(value) : value}
        </p>
      </div>
      {badge && (
        <span className={`rounded-full px-2 py-1 text-[9px] font-semibold ${colors[tone]}`}>
          {badge}
        </span>
      )}
      {note && <span className="hidden text-[10px] text-[#8490a2] md:block">{note}</span>}
    </div>
  );
}

const statusStyles: Record<string, string> = {
  SMTP_ACCEPTED: "bg-[#e3f7ef] text-[#168264]",
  QUEUED: "bg-[#edf3ff] text-[#315fba]",
  SENDING: "bg-[#fff5dd] text-[#a97917]",
  FAILED: "bg-[#fff0f1] text-[#d64e5b]",
  NOT_SENT: "bg-[#f0f2f6] text-[#69758a]",
  CHECKED_IN: "bg-[#e3f7ef] text-[#168264]",
  NOT_CHECKED_IN: "bg-[#fff0f1] text-[#d64e5b]",
  MANUAL: "bg-[#edf3ff] text-[#315fba]",
  GOOGLE_FORM: "bg-[#f2efff] text-[#6756b8]",
  UPCOMING: "bg-[#edf3ff] text-[#315fba]",
  ONGOING: "bg-[#e3f7ef] text-[#168264]",
  COMPLETED: "bg-[#f0f2f6] text-[#69758a]",
  ADMIN: "bg-[#fff5dd] text-[#a97917]",
  PANITIA: "bg-[#edf3ff] text-[#315fba]",
};

const statusLabels: Record<string, string> = {
  SMTP_ACCEPTED: "Terkirim",
  QUEUED: "Dalam antrean",
  SENDING: "Mengirim",
  FAILED: "Gagal",
  NOT_SENT: "Belum dikirim",
  CHECKED_IN: "Hadir",
  NOT_CHECKED_IN: "Belum check-in",
  MANUAL: "Manual",
  GOOGLE_FORM: "Form",
  UPCOMING: "Akan datang",
  ONGOING: "Berlangsung",
  COMPLETED: "Selesai",
};

export function StatusPill({ status, label }: { status?: string; label?: string }) {
  const normalized = status ?? "UNKNOWN";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-[3px] text-[9px] font-semibold leading-none ${
        statusStyles[normalized] ?? "bg-slate-100 text-slate-600"
      }`}
    >
      {label ?? statusLabels[normalized] ?? normalized.replaceAll("_", " ")}
    </span>
  );
}

export function LoadingState({ label = "Memuat data..." }: { label?: string }) {
  return (
    <div className="flex min-h-[180px] items-center justify-center gap-2 text-[12px] text-[#77849a]">
      <LoaderCircle className="size-4 animate-spin text-[#2563d9]" />
      {label}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon = "help",
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: "help" | "users" | "calendar" | "error" | "mail";
}) {
  const Icon =
    icon === "users"
      ? UsersRound
      : icon === "calendar"
        ? CalendarDays
        : icon === "error"
          ? AlertCircle
          : icon === "mail"
            ? Mail
          : CircleHelp;
  return (
    <div className="flex min-h-[210px] flex-col items-center justify-center px-5 text-center">
      <div className="mb-3 flex size-10 items-center justify-center rounded-full bg-[#edf3ff] text-[#5579c0]">
        <Icon className="size-5" />
      </div>
      <p className="text-[13px] font-semibold text-[#283650]">{title}</p>
      {description && <p className="mt-1 max-w-[380px] text-[11px] leading-5 text-[#7c879a]">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex min-h-[180px] flex-col items-center justify-center px-5 text-center">
      <XCircle className="mb-2 size-6 text-[#e25361]" />
      <p className="text-[12px] font-semibold text-[#283650]">Data gagal dimuat</p>
      <p className="mt-1 max-w-[440px] text-[11px] text-[#7c879a]">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-3 h-8 text-[11px]">
          Coba lagi
        </Button>
      )}
    </div>
  );
}

export function Pagination({
  meta,
  onPageChange,
}: {
  meta: PageMeta | null;
  onPageChange: (page: number) => void;
}) {
  if (!meta || meta.totalPages <= 1) return null;
  const from = (meta.page - 1) * meta.limit + 1;
  const to = Math.min(meta.page * meta.limit, meta.total);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#edf0f5] px-4 py-3">
      <p className="text-[10px] text-[#8390a3]">
        Menampilkan {from}–{to} dari {compactNumber(meta.total)} data
      </p>
      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="icon"
          className="size-7"
          disabled={meta.page <= 1}
          onClick={() => onPageChange(meta.page - 1)}
          aria-label="Halaman sebelumnya"
        >
          <ArrowDown className="size-3.5 rotate-90" />
        </Button>
        <span className="min-w-12 text-center text-[10px] font-semibold text-[#42516a]">
          {meta.page} / {meta.totalPages}
        </span>
        <Button
          variant="outline"
          size="icon"
          className="size-7"
          disabled={meta.page >= meta.totalPages}
          onClick={() => onPageChange(meta.page + 1)}
          aria-label="Halaman berikutnya"
        >
          <ArrowUp className="size-3.5 rotate-90" />
        </Button>
      </div>
    </div>
  );
}

export function EventSelector({
  events,
  value,
  onChange,
  disabled,
}: {
  events: EventRecord[];
  value: string;
  onChange: (id: string) => void;
  disabled?: boolean;
}) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      disabled={disabled || events.length === 0}
      className="h-9 min-w-[180px] rounded-md border border-[#dfe6f0] bg-white px-3 text-[11px] text-[#273751] outline-none focus:border-[#2563d9] disabled:cursor-not-allowed disabled:bg-slate-50"
      aria-label="Pilih acara"
    >
      {events.length === 0 && <option value="">Acara belum tersedia</option>}
      {events.map((event) => (
        <option value={event._id} key={event._id}>
          {event.eventName}
        </option>
      ))}
    </select>
  );
}

export function EventPicker() {
  const { events, selectedEventId, setSelectedEventId, loading } = useEvent();
  return (
    <EventSelector
      events={events}
      value={selectedEventId}
      onChange={setSelectedEventId}
      disabled={loading}
    />
  );
}
