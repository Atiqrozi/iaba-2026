"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import {
  Download,
  Eye,
  FileUp,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  UserRoundPen,
} from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useEvent } from "@/lib/event-context";
import type {
  AttendanceStatus,
  CreateGuestInput,
  Guest,
  GuestFilters,
  InvitationStatus,
  PageMeta,
  RegistrationSource,
} from "@/lib/types";
import { EmptyState, ErrorState, LoadingState, Pagination, StatusPill } from "@/components/data-ui";
import { GuestFormDialog } from "@/components/guest-form-dialog";
import { PageHeading } from "@/components/page-heading";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

interface CsvImportRow {
  [key: string]: string;
}

function parseCsv(text: string): CsvImportRow[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (char === '"' && quoted && text[index + 1] === '"') {
      field += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      row.push(field.trim());
      field = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[index + 1] === "\n") index += 1;
      row.push(field.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }
  row.push(field.trim());
  if (row.some(Boolean)) rows.push(row);
  const headers = rows.shift()?.map((header) => header.trim().toLowerCase()) ?? [];
  return rows.map((values) =>
    Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""])),
  );
}

function normalizeImportRows(input: unknown, eventId: string): CreateGuestInput[] {
  const rows = Array.isArray(input) ? input : parseCsv(String(input));
  const get = (row: Record<string, unknown>, ...keys: string[]) => {
    const entries = Object.entries(row);
    for (const key of keys) {
      const match = entries.find(([name]) => name.toLowerCase() === key.toLowerCase());
      if (match?.[1] !== undefined) return String(match[1]).trim();
    }
    return "";
  };
  return rows.map((value) => {
    if (!value || typeof value !== "object") throw new Error("Setiap baris harus berupa objek peserta.");
    const row = value as Record<string, unknown>;
    const fullName = get(row, "fullName", "nama lengkap", "nama");
    const email = get(row, "email");
    if (fullName.length < 2 || !email.includes("@")) {
      throw new Error("Pastikan setiap baris memiliki nama lengkap dan email yang valid.");
    }
    return {
      eventId,
      fullName,
      email,
      phoneNumber: get(row, "phoneNumber", "nomor telepon", "telepon"),
      institution: get(row, "institution", "instansi", "institusi"),
      position: get(row, "position", "jabatan"),
      guestCategory: get(row, "guestCategory", "kategori") || "General",
    };
  });
}

export default function GuestsPage() {
  const { selectedEventId } = useEvent();
  const { user } = useAuth();
  const [items, setItems] = useState<Guest[]>([]);
  const [meta, setMeta] = useState<PageMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [category, setCategory] = useState("");
  const [source, setSource] = useState<RegistrationSource | "">("");
  const [emailStatus, setEmailStatus] = useState<InvitationStatus | "">("");
  const [attendance, setAttendance] = useState<AttendanceStatus | "">("");
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingGuest, setEditingGuest] = useState<Guest | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const filters = useMemo<GuestFilters>(() => ({
    eventId: selectedEventId,
    search: debouncedSearch || undefined,
    guestCategory: category || undefined,
    registrationSource: source || undefined,
    invitationStatus: emailStatus || undefined,
    attendanceStatus: attendance || undefined,
    page,
    limit: 10,
    sortBy: "createdAt",
    sortOrder: "desc",
  }), [selectedEventId, debouncedSearch, category, source, emailStatus, attendance, page]);

  const load = useCallback(async () => {
    if (!selectedEventId) {
      setItems([]);
      setMeta(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await api.page<Guest>("/guests", filters);
      setItems(result.items);
      setMeta(result.meta);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Gagal memuat peserta.");
    } finally {
      setLoading(false);
    }
  }, [selectedEventId, filters]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const openCreate = () => {
    setEditingGuest(null);
    setDialogOpen(true);
  };

  const openEdit = (guest: Guest) => {
    setEditingGuest(guest);
    setDialogOpen(true);
  };

  const remove = async (guest: Guest) => {
    if (!window.confirm(`Hapus peserta ${guest.fullName}? Data kehadiran historis tetap tersimpan.`)) return;
    try {
      await api.delete(`/guests/${guest._id}`);
      toast.success("Peserta berhasil dihapus.");
      void load();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Gagal menghapus peserta.");
    }
  };

  const exportCsv = async () => {
    try {
      await api.csv("/guests/export", filters, "daftar-peserta.csv");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Gagal mengunduh CSV.");
    }
  };

  const importFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !selectedEventId) return;
    try {
      const text = await file.text();
      const payload: unknown = file.name.toLowerCase().endsWith(".json") ? JSON.parse(text) : text;
      const rows = normalizeImportRows(payload, selectedEventId);
      if (!rows.length) throw new Error("File tidak berisi data peserta.");
      const result = await api.post<{ total: number; created: number; results: Array<{ index: number; success: boolean; error?: string }> }>(
        "/guests/bulk",
        rows,
      );
      const failed = result.total - result.created;
      toast.success(`${result.created} peserta berhasil dibuat${failed ? `, ${failed} gagal` : ""}.`);
      void load();
    } catch (cause) {
      const message = cause instanceof ApiError
        ? cause.message
        : cause instanceof Error
          ? cause.message
          : "Gagal mengimpor peserta.";
      toast.error(message);
    }
  };

  return (
    <div>
      <PageHeading
        title="Daftar Peserta"
        description="Kelola seluruh data tamu undangan acara."
        action={
          user?.role === "ADMIN" ? (
            <>
              <input ref={fileInput} type="file" accept=".csv,.json,text/csv,application/json" className="hidden" onChange={importFile} />
              <Button variant="outline" size="sm" onClick={() => fileInput.current?.click()} className="h-9 gap-2 text-[11px]">
                <FileUp className="size-3.5" /> Import
              </Button>
              <Button size="sm" onClick={openCreate} className="h-9 gap-2 text-[11px]">
                <Plus className="size-3.5" /> Tambah Peserta
              </Button>
            </>
          ) : null
        }
      />

      <Card className="overflow-hidden border-[#e5ebf4] shadow-[0_2px_8px_rgba(27,45,75,0.035)]">
        <div className="flex flex-col gap-2.5 border-b border-[#edf0f5] px-3.5 py-3.5 xl:flex-row xl:items-center xl:justify-between sm:px-4">
          <div className="relative w-full xl:max-w-[300px]">
            <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[#8994a6]" />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Cari nama, email, atau instansi..."
              className="h-9 pl-9 text-[11px]"
              aria-label="Cari peserta"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 text-[10px] text-[#7b879a]">
              <SlidersHorizontal className="size-3.5" />
              Filter
            </div>
            <select value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }} className="h-8 rounded-md border border-[#dfe6f0] bg-white px-2.5 text-[10px] text-[#4c5a71]">
              <option value="">Semua Kategori</option>
              {["VIP", "Speaker", "Sponsor", "General", "Media", "Partner"].map((item) => <option key={item}>{item}</option>)}
            </select>
            <select value={source} onChange={(event) => { setSource(event.target.value as RegistrationSource | ""); setPage(1); }} className="h-8 rounded-md border border-[#dfe6f0] bg-white px-2.5 text-[10px] text-[#4c5a71]">
              <option value="">Semua Sumber</option>
              <option value="MANUAL">Manual</option>
              <option value="GOOGLE_FORM">Form</option>
            </select>
            <select value={emailStatus} onChange={(event) => { setEmailStatus(event.target.value as InvitationStatus | ""); setPage(1); }} className="h-8 rounded-md border border-[#dfe6f0] bg-white px-2.5 text-[10px] text-[#4c5a71]">
              <option value="">Semua Status Email</option>
              <option value="SMTP_ACCEPTED">Terkirim</option>
              <option value="QUEUED">Dalam antrean</option>
              <option value="FAILED">Gagal</option>
              <option value="NOT_SENT">Belum dikirim</option>
            </select>
            <select value={attendance} onChange={(event) => { setAttendance(event.target.value as AttendanceStatus | ""); setPage(1); }} className="h-8 rounded-md border border-[#dfe6f0] bg-white px-2.5 text-[10px] text-[#4c5a71]">
              <option value="">Semua Kehadiran</option>
              <option value="CHECKED_IN">Hadir</option>
              <option value="NOT_CHECKED_IN">Belum check-in</option>
            </select>
            <Button variant="outline" size="sm" onClick={() => void exportCsv()} className="h-8 gap-1.5 text-[10px]">
              <Download className="size-3.5" /> Export
            </Button>
          </div>
        </div>

        {loading ? (
          <LoadingState label="Memuat daftar peserta..." />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void load()} />
        ) : items.length === 0 ? (
          <EmptyState
            icon="users"
            title={search || category || source || emailStatus || attendance ? "Peserta tidak ditemukan" : "Belum ada peserta"}
            description={search || category || source || emailStatus || attendance ? "Ubah pencarian atau filter untuk melihat hasil lainnya." : "Tambahkan peserta atau impor daftar untuk memulai."}
            action={user?.role === "ADMIN" && !search && !category && !source && !emailStatus && !attendance ? (
              <Button size="sm" onClick={openCreate} className="gap-1.5"><Plus className="size-3.5" /> Tambah Peserta</Button>
            ) : undefined}
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-[#f8fafd] hover:bg-[#f8fafd]">
                  <TableHead className="w-12 text-[10px]">No</TableHead>
                  <TableHead className="min-w-[155px] text-[10px]">Nama</TableHead>
                  <TableHead className="min-w-[170px] text-[10px]">Email</TableHead>
                  <TableHead className="min-w-[125px] text-[10px]">Instansi</TableHead>
                  <TableHead className="text-[10px]">Kategori</TableHead>
                  <TableHead className="text-[10px]">Sumber</TableHead>
                  <TableHead className="text-[10px]">Status Email</TableHead>
                  <TableHead className="text-[10px]">Status Kehadiran</TableHead>
                  <TableHead className="w-16 text-right text-[10px]">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((guest, index) => (
                  <TableRow key={guest._id} className="text-[10px]">
                    <TableCell className="text-[#909bad]">{(page - 1) * 10 + index + 1}</TableCell>
                    <TableCell>
                      <Link href={`/guests/${guest._id}`} className="font-semibold text-[#2a3952] hover:text-[#2563d9]">
                        {guest.fullName}
                      </Link>
                      <p className="mt-0.5 text-[9px] text-[#97a1b0]">{guest.guestCode}</p>
                    </TableCell>
                    <TableCell className="text-[#637088]">{guest.email}</TableCell>
                    <TableCell className="text-[#637088]">{guest.institution || "—"}</TableCell>
                    <TableCell><span className="rounded-full bg-[#f0f3f8] px-2 py-1 text-[9px] text-[#627087]">{guest.guestCategory || "General"}</span></TableCell>
                    <TableCell><StatusPill status={guest.registrationSource} /></TableCell>
                    <TableCell><StatusPill status={guest.invitationStatus} /></TableCell>
                    <TableCell><StatusPill status={guest.attendanceStatus ?? "NOT_CHECKED_IN"} /></TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Link href={`/guests/${guest._id}`} aria-label={`Detail ${guest.fullName}`} className="rounded p-1.5 text-[#728097] hover:bg-[#edf3ff] hover:text-[#2563d9]">
                          <Eye className="size-3.5" />
                        </Link>
                        {user?.role === "ADMIN" && (
                          <>
                            <button onClick={() => openEdit(guest)} aria-label={`Edit ${guest.fullName}`} className="rounded p-1.5 text-[#728097] hover:bg-[#edf3ff] hover:text-[#2563d9]">
                              <UserRoundPen className="size-3.5" />
                            </button>
                            <button onClick={() => void remove(guest)} aria-label={`Hapus ${guest.fullName}`} className="rounded p-1.5 text-[#8994a6] hover:bg-rose-50 hover:text-[#d94f5d]">
                              <Trash2 className="size-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
        {!loading && !error && items.length > 0 && <Pagination meta={meta} onPageChange={setPage} />}
      </Card>

      <GuestFormDialog
        key={`${editingGuest?._id ?? "create"}-${dialogOpen}`}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        eventId={selectedEventId}
        guest={editingGuest}
        onSaved={() => void load()}
      />
    </div>
  );
}
