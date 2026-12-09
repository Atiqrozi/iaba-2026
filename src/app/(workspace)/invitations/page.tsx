"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Eye, MailPlus, RefreshCw, RotateCw, Search, Send } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useEvent } from "@/lib/event-context";
import { formatDateTime, guestFrom } from "@/lib/format";
import type { Guest, Invitation, PageMeta } from "@/lib/types";
import { EmptyState, ErrorState, LoadingState, Pagination, StatusPill } from "@/components/data-ui";
import { PageHeading } from "@/components/page-heading";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type StatusFilter = "ALL" | "SMTP_ACCEPTED" | "FAILED" | "QUEUED" | "SENDING";

export default function InvitationsPage() {
  const { selectedEventId } = useEvent();
  const [items, setItems] = useState<Invitation[]>([]);
  const [meta, setMeta] = useState<PageMeta | null>(null);
  const [guestNames, setGuestNames] = useState<Record<string, Guest | null>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [sendOpen, setSendOpen] = useState(false);
  const [guestSearch, setGuestSearch] = useState("");
  const [guestResults, setGuestResults] = useState<Guest[]>([]);
  const [selectedGuests, setSelectedGuests] = useState<Guest[]>([]);
  const [sending, setSending] = useState(false);
  const [detailTarget, setDetailTarget] = useState<Invitation | null>(null);
  const [selectedInvitation, setSelectedInvitation] = useState<Invitation | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const guestNamesRef = useRef(guestNames);

  useEffect(() => {
    guestNamesRef.current = guestNames;
  }, [guestNames]);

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
      const result = await api.page<Invitation>("/invitations", {
        eventId: selectedEventId,
        status: status === "ALL" ? undefined : status,
        page,
        limit: 10,
      });
      setItems(result.items);
      setMeta(result.meta);

      const missingIds = Array.from(new Set(result.items.map((item) => {
        const guest = guestFrom(item.guestId);
        return guest?._id ?? (typeof item.guestId === "string" ? item.guestId : "");
      }).filter((id) => id && !guestNamesRef.current[id])));
      if (missingIds.length) {
        const entries = await Promise.all(missingIds.map(async (id) => {
          try {
            const guest = await api.get<Guest>(`/guests/${id}`);
            return [id, guest] as const;
          } catch {
            return [id, null] as const;
          }
        }));
        setGuestNames((current) => ({ ...current, ...Object.fromEntries(entries) }));
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Gagal memuat riwayat undangan.");
    } finally {
      setLoading(false);
    }
  }, [selectedEventId, status, page]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    if (!sendOpen || !selectedEventId) return;
    const timer = window.setTimeout(async () => {
      try {
        const result = await api.page<Guest>("/guests", {
          eventId: selectedEventId,
          search: guestSearch.trim() || undefined,
          page: 1,
          limit: 8,
        });
        setGuestResults(result.items);
      } catch (cause) {
        toast.error(cause instanceof Error ? cause.message : "Gagal memuat peserta.");
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [sendOpen, selectedEventId, guestSearch]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return items;
    return items.filter((invitation) => {
      const id = typeof invitation.guestId === "string" ? invitation.guestId : invitation.guestId._id;
      const guest = guestNames[id];
      return invitation.recipientEmail.toLowerCase().includes(query) ||
        guest?.fullName.toLowerCase().includes(query) ||
        invitation.subject.toLowerCase().includes(query);
    });
  }, [items, search, guestNames]);

  const send = async () => {
    if (!selectedGuests.length) return;
    setSending(true);
    try {
      if (selectedGuests.length === 1) {
        await api.post(`/invitations/send/${selectedGuests[0]._id}`);
        toast.success(`Undangan untuk ${selectedGuests[0].fullName} masuk antrean.`);
      } else {
        const results = await api.post<Array<{ guestId: string; success: boolean; error?: string }>>(
          "/invitations/bulk-send",
          { guestIds: selectedGuests.map((guest) => guest._id) },
        );
        const accepted = results.filter((result) => result.success).length;
        const failed = results.length - accepted;
        if (failed) toast.warning(`${accepted} undangan masuk antrean, ${failed} gagal diproses.`);
        else toast.success(`${accepted} undangan masuk antrean.`);
      }
      setSendOpen(false);
      setSelectedGuests([]);
      setGuestSearch("");
      void load();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Gagal mengirim undangan.");
    } finally {
      setSending(false);
    }
  };

  const retry = async (invitation: Invitation) => {
    try {
      await api.post(`/invitations/${invitation._id}/retry`);
      toast.success("Undangan masuk antrean ulang.");
      void load();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Gagal mengulang undangan.");
    }
  };

  const showDetails = async (invitation: Invitation) => {
    setDetailTarget(invitation);
    setSelectedInvitation(null);
    setDetailError(null);
    setDetailLoading(true);
    try {
      setSelectedInvitation(await api.get<Invitation>(`/invitations/${invitation._id}`));
    } catch (cause) {
      setDetailError(cause instanceof Error ? cause.message : "Gagal memuat detail undangan.");
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div>
      <PageHeading
        title="Email Undangan"
        description="Kirim undangan digital melalui email ke peserta."
        action={
          <Button size="sm" onClick={() => setSendOpen(true)} className="h-9 gap-2 text-[11px]">
            <MailPlus className="size-3.5" /> Kirim Undangan Manual
          </Button>
        }
      />
      <Card className="overflow-hidden border-[#e5ebf4] shadow-[0_2px_8px_rgba(27,45,75,0.035)]">
        <div className="flex flex-col gap-3 border-b border-[#edf0f5] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1">
            {([
              ["ALL", "Semua"],
              ["SMTP_ACCEPTED", "Terkirim"],
              ["QUEUED", "Antrean"],
              ["FAILED", "Gagal"],
            ] as Array<[StatusFilter, string]>).map(([key, label]) => (
              <button
                type="button"
                key={key}
                onClick={() => { setStatus(key); setPage(1); }}
                className={`rounded-md px-3 py-1.5 text-[10px] font-medium transition ${
                  status === key
                    ? "bg-[#edf3ff] text-[#245bbd]"
                    : "text-[#7b879a] hover:bg-[#f5f7fb] hover:text-[#34435c]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:max-w-[260px]">
            <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[#8994a6]" />
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama atau email..." className="h-8 pl-9 text-[10px]" />
          </div>
        </div>

        {loading ? (
          <LoadingState label="Memuat riwayat undangan..." />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void load()} />
        ) : !filtered.length ? (
          <EmptyState
            icon="mail"
            title={search ? "Undangan tidak ditemukan" : "Belum ada riwayat undangan"}
            description={search ? "Coba kata kunci lain." : "Undangan yang dikirim untuk acara ini akan tampil di sini."}
            action={!search ? <Link href="/guests" className="text-[10px] font-semibold text-[#2563d9] hover:underline">Buka daftar peserta</Link> : undefined}
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-[#f8fafd] hover:bg-[#f8fafd]">
                  <TableHead className="min-w-[155px] text-[10px]">Nama</TableHead>
                  <TableHead className="min-w-[180px] text-[10px]">Email</TableHead>
                  <TableHead className="min-w-[155px] text-[10px]">Tanggal Kirim</TableHead>
                  <TableHead className="text-[10px]">Status</TableHead>
                  <TableHead className="text-[10px]">Percobaan</TableHead>
                  <TableHead className="text-right text-[10px]">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((invitation) => {
                  const guestId = typeof invitation.guestId === "string" ? invitation.guestId : invitation.guestId._id;
                  const guest = guestNames[guestId] ?? guestFrom(invitation.guestId);
                  return (
                    <TableRow key={invitation._id} className="text-[10px]">
                      <TableCell>
                        {guest ? (
                          <Link href={`/guests/${guestId}`} className="font-semibold text-[#2c3b54] hover:text-[#2563d9]">
                            {guest.fullName}
                          </Link>
                        ) : (
                          <span className="font-medium text-[#2c3b54]">{invitation.recipientEmail}</span>
                        )}
                        <p className="mt-0.5 truncate text-[9px] text-[#929dae]">{invitation.subject}</p>
                      </TableCell>
                      <TableCell className="text-[#68758b]">{invitation.recipientEmail}</TableCell>
                      <TableCell className="text-[#68758b]">{formatDateTime(invitation.sentAt || invitation.queuedAt || invitation.createdAt)}</TableCell>
                      <TableCell><StatusPill status={invitation.status} /></TableCell>
                      <TableCell className="text-[#68758b]">{invitation.attemptCount}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" onClick={() => void showDetails(invitation)} aria-label="Detail undangan" className="size-7 p-0 text-[#718098]">
                            <Eye className="size-3.5" />
                          </Button>
                          {invitation.status === "FAILED" && (
                            <Button variant="outline" size="sm" onClick={() => void retry(invitation)} className="h-7 gap-1.5 px-2 text-[9px]">
                              <RotateCw className="size-3" /> Coba Lagi
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
        {!loading && !error && items.length > 0 && <Pagination meta={meta} onPageChange={setPage} />}
      </Card>

      <Dialog open={sendOpen} onOpenChange={setSendOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="text-[16px]">Kirim Undangan Manual</DialogTitle>
            <DialogDescription className="text-[11px]">Pilih satu atau beberapa peserta untuk mengantrekan email undangan.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Input value={guestSearch} onChange={(event) => { setGuestSearch(event.target.value); setSelectedGuests([]); }} placeholder="Cari nama, email, atau kode peserta..." className="h-9 text-[11px]" />
            <div className="max-h-[240px] overflow-y-auto rounded-md border border-[#e5ebf4]">
              {guestResults.length ? guestResults.map((guest) => (
                <button
                  type="button"
                  key={guest._id}
                  onClick={() => setSelectedGuests((current) =>
                    current.some((selected) => selected._id === guest._id)
                      ? current.filter((selected) => selected._id !== guest._id)
                      : [...current, guest],
                  )}
                  className={`flex w-full items-center justify-between border-b border-[#edf0f5] px-3 py-2.5 text-left last:border-0 ${selectedGuests.some((selected) => selected._id === guest._id) ? "bg-[#edf3ff]" : "hover:bg-[#f8fafd]"}`}
                >
                  <span>
                    <span className="block text-[11px] font-medium text-[#2e3e58]">{guest.fullName}</span>
                    <span className="mt-0.5 block text-[9px] text-[#8994a6]">{guest.email} · {guest.guestCode}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <StatusPill status={guest.invitationStatus} />
                    <input type="checkbox" checked={selectedGuests.some((selected) => selected._id === guest._id)} readOnly className="size-3.5 accent-[#2563d9]" aria-label={`Pilih ${guest.fullName}`} />
                  </span>
                </button>
              )) : <p className="px-3 py-7 text-center text-[10px] text-[#8994a6]">Tidak ada peserta yang cocok.</p>}
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setSendOpen(false)}>Batal</Button>
              <Button size="sm" disabled={!selectedGuests.length || sending} onClick={() => void send()} className="gap-1.5">
                {sending ? <RefreshCw className="size-3.5 animate-spin" /> : <Send className="size-3.5" />}
                {sending ? "Mengantrekan..." : `Kirim ${selectedGuests.length || ""} Undangan`}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(detailTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setDetailTarget(null);
            setSelectedInvitation(null);
            setDetailError(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="text-[16px]">Detail Undangan</DialogTitle>
            <DialogDescription className="text-[11px]">Status dan informasi pemrosesan dari backend.</DialogDescription>
          </DialogHeader>
          {detailLoading ? (
            <LoadingState label="Memuat detail undangan..." />
          ) : detailError ? (
            <ErrorState message={detailError} onRetry={() => {
              if (detailTarget) void showDetails(detailTarget);
            }} />
          ) : selectedInvitation ? (
            <dl className="grid gap-3 text-[11px]">
              <div><dt className="text-[#8792a4]">Penerima</dt><dd className="mt-1 break-all font-medium text-[#2c3b54]">{selectedInvitation.recipientEmail}</dd></div>
              <div><dt className="text-[#8792a4]">Subjek</dt><dd className="mt-1 font-medium text-[#2c3b54]">{selectedInvitation.subject}</dd></div>
              <div className="flex items-center justify-between gap-3"><dt className="text-[#8792a4]">Status</dt><dd><StatusPill status={selectedInvitation.status} /></dd></div>
              <div className="flex items-center justify-between gap-3"><dt className="text-[#8792a4]">Percobaan</dt><dd className="font-medium text-[#2c3b54]">{selectedInvitation.attemptCount}</dd></div>
              <div><dt className="text-[#8792a4]">Dibuat</dt><dd className="mt-1 text-[#52627b]">{selectedInvitation.createdAt ? formatDateTime(selectedInvitation.createdAt) : "—"}</dd></div>
              {selectedInvitation.lastError && <div><dt className="text-[#8792a4]">Pesan terakhir</dt><dd className="mt-1 break-words text-rose-700">{selectedInvitation.lastError}</dd></div>}
            </dl>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
