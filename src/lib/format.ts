import type { Guest, User } from "@/lib/types";

export function formatDate(value?: string | Date | null, options?: Intl.DateTimeFormatOptions) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...options,
  }).format(date);
}

export function formatDateTime(value?: string | Date | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function initials(name?: string) {
  return (name ?? "Panitia")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function guestFrom(value: Guest | string | null | undefined): Guest | null {
  return value && typeof value === "object" ? value : null;
}

export function userFrom(value: User | string | null | undefined): User | null {
  return value && typeof value === "object" ? value : null;
}

export function compactNumber(value: number) {
  return new Intl.NumberFormat("id-ID").format(value);
}
