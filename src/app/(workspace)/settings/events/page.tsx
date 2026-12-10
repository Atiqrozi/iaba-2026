"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { CalendarDays, MapPin, Pencil, Plus, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useEvent } from "@/lib/event-context";
import { formatDate } from "@/lib/format";
import type { EventRecord, EventStatus } from "@/lib/types";
import { EmptyState, ErrorState, LoadingState, StatusPill } from "@/components/data-ui";
import { PageHeading } from "@/components/page-heading";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  DEFAULT_EMAIL_SUBJECT,
  DEFAULT_EMAIL_TEMPLATE,
  DEFAULT_EMAIL_TEMPLATE_FIELDS,
  EmailTemplateEditor,
} from "@/components/email-template-editor";
import type { EmailTemplateField } from "@/lib/types";

interface EventForm {
  eventName: string;
  eventDate: string;
  eventDescription: string;
  startTime: string;
  endTime: string;
  location: string;
  venue: string;
  status: EventStatus;
  invitationMessage: string;
  organizerContact: string;
  emailSubject: string;
  emailTemplate: string;
  emailTemplateFields: EmailTemplateField[];
}

const emptyForm: EventForm = {
  eventName: "",
  eventDate: "",
  eventDescription: "",
  startTime: "",
  endTime: "",
  location: "",
  venue: "",
  status: "UPCOMING",
  invitationMessage: "",
  organizerContact: "",
  emailSubject: DEFAULT_EMAIL_SUBJECT,
  emailTemplate: DEFAULT_EMAIL_TEMPLATE,
  emailTemplateFields: DEFAULT_EMAIL_TEMPLATE_FIELDS,
};

function toInputDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

export default function EventSettingsPage() {
  const { events, refreshEvents, setSelectedEventId, selectedEventId } = useEvent();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<EventRecord | null>(null);
  const [form, setForm] = useState<EventForm>(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await refreshEvents();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Gagal memuat acara.");
    } finally {
      setLoading(false);
    }
  }, [refreshEvents]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const openNew = () => {
    setEditing(null);
    setForm(emptyForm);
    setOpen(true);
  };

  const openEdit = async (record: EventRecord) => {
    try {
      const event = await api.get<EventRecord>(`/events/${record._id}`);
      setEditing(event);
      setForm({
        eventName: event.eventName,
        eventDate: toInputDate(event.eventDate),
        eventDescription: event.eventDescription ?? "",
        startTime: event.startTime ?? "",
        endTime: event.endTime ?? "",
        location: event.location ?? "",
        venue: event.venue ?? "",
        status: event.status,
        invitationMessage: event.invitationMessage ?? "",
        organizerContact: event.organizerContact ?? "",
        emailSubject: event.emailSubject ?? DEFAULT_EMAIL_SUBJECT,
        emailTemplate: event.emailTemplate ?? DEFAULT_EMAIL_TEMPLATE,
        emailTemplateFields: event.emailTemplateFields ?? DEFAULT_EMAIL_TEMPLATE_FIELDS,
      });
      setOpen(true);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Gagal memuat detail acara.");
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, eventDate: new Date(`${form.eventDate}T00:00:00`).toISOString() };
      if (editing) {
        await api.patch(`/events/${editing._id}`, payload);
        toast.success("Informasi acara berhasil diperbarui.");
      } else {
        const created = await api.post<EventRecord>("/events", payload);
        toast.success("Acara berhasil dibuat.");
        if (created?._id) setSelectedEventId(created._id);
      }
      setOpen(false);
      await refreshEvents();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Gagal menyimpan acara.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeading
        title="Pengaturan Acara"
        description="Kelola informasi acara yang menjadi dasar data peserta dan laporan."
        action={
          <>
            <Button variant="outline" size="sm" onClick={() => void load()} className="h-8 gap-1.5 text-[10px]">
              <RefreshCw className="size-3.5" /> Perbarui
            </Button>
            <Button size="sm" onClick={openNew} className="h-8 gap-1.5 text-[10px]">
              <Plus className="size-3.5" /> Tambah Acara
            </Button>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <Link href="/settings/events" className="rounded-md bg-[#2563d9] px-3 py-2 text-[10px] font-semibold text-white">Acara</Link>
        <Link href="/settings/users" className="rounded-md border border-[#e2e8f1] bg-white px-3 py-2 text-[10px] font-medium text-[#68758b] hover:bg-[#f8fafd]">Akun Panitia</Link>
        <Link href="/settings/integrations" className="rounded-md border border-[#e2e8f1] bg-white px-3 py-2 text-[10px] font-medium text-[#68758b] hover:bg-[#f8fafd]">Integrasi Google Sheets</Link>
      </div>

      {loading ? (
        <LoadingState label="Memuat konfigurasi acara..." />
      ) : error ? (
        <Card className="border-[#e5ebf4] shadow-none"><ErrorState message={error} onRetry={() => void load()} /></Card>
      ) : events.length ? (
        <div className="grid gap-3 lg:grid-cols-2">
          {events.map((event) => (
            <Card key={event._id} className={`border shadow-[0_2px_8px_rgba(27,45,75,0.035)] ${selectedEventId === event._id ? "border-[#b9cdf3] ring-1 ring-[#d9e5fb]" : "border-[#e5ebf4]"}`}>
              <CardHeader className="flex-row items-start justify-between gap-3 px-4 pb-2 pt-4">
                <div className="min-w-0">
                  <CardTitle className="truncate text-[14px] font-semibold text-[#25344d]">{event.eventName}</CardTitle>
                  <p className="mt-1 text-[10px] text-[#8792a4]">{event.eventDescription || "Deskripsi acara belum diisi."}</p>
                </div>
                <StatusPill status={event.status} />
              </CardHeader>
              <CardContent className="px-4 pb-4">
                <div className="flex flex-wrap gap-x-5 gap-y-2 text-[10px] text-[#68758b]">
                  <span className="flex items-center gap-1.5"><CalendarDays className="size-3.5 text-[#8290a4]" />{formatDate(event.eventDate)}</span>
                  <span className="flex items-center gap-1.5"><MapPin className="size-3.5 text-[#8290a4]" />{[event.location, event.venue].filter(Boolean).join(" · ") || "Lokasi belum diatur"}</span>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#edf0f5] pt-3">
                  <button type="button" onClick={() => setSelectedEventId(event._id)} className={`text-[10px] font-semibold ${selectedEventId === event._id ? "text-[#168264]" : "text-[#2563d9] hover:underline"}`}>
                    {selectedEventId === event._id ? "Acara aktif" : "Jadikan acara aktif"}
                  </button>
                  <Button variant="outline" size="sm" onClick={() => void openEdit(event)} className="h-7 gap-1.5 text-[9px]">
                    <Pencil className="size-3" /> Edit Acara
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="border-[#e5ebf4] shadow-none"><EmptyState icon="calendar" title="Belum ada acara" action={<Button size="sm" onClick={openNew}>Tambah Acara</Button>} /></Card>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="grid h-[90vh] max-h-[90vh] grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden bg-white p-0 sm:max-w-[720px]">
          <DialogHeader className="border-b border-[#e2e8f0] bg-white px-6 py-5 sm:px-7">
            <DialogTitle className="pr-10 text-lg font-semibold text-[#17243b]">{editing ? "Edit Acara" : "Tambah Acara"}</DialogTitle>
            <DialogDescription className="text-[13px] leading-5 text-[#596980]">Informasi ini digunakan pada undangan dan ringkasan acara.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="flex min-h-0 flex-col overflow-hidden bg-white">
            <div className="min-h-0 flex-1 overflow-y-auto bg-white px-6 py-5 sm:px-7">
              <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="event-name" className="text-[12px] font-semibold text-[#334155]">Nama acara *</Label>
                  <Input id="event-name" value={form.eventName} onChange={(event) => setForm({ ...form, eventName: event.target.value })} required className="h-11 border-[#cbd5e1] bg-white text-[13px] text-[#17243b] shadow-sm focus-visible:border-[#2563d9] focus-visible:ring-[#2563d9]/20" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="event-date" className="text-[12px] font-semibold text-[#334155]">Tanggal acara *</Label>
                  <Input id="event-date" type="date" value={form.eventDate} onChange={(event) => setForm({ ...form, eventDate: event.target.value })} required className="h-11 border-[#cbd5e1] bg-white text-[13px] text-[#17243b] shadow-sm focus-visible:border-[#2563d9] focus-visible:ring-[#2563d9]/20" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="event-status" className="text-[12px] font-semibold text-[#334155]">Status</Label>
                  <select id="event-status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as EventStatus })} className="h-11 w-full rounded-md border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#17243b] shadow-sm outline-none focus-visible:border-[#2563d9] focus-visible:ring-3 focus-visible:ring-[#2563d9]/20">
                    <option value="UPCOMING">Akan datang</option><option value="ONGOING">Berlangsung</option><option value="COMPLETED">Selesai</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="event-start" className="text-[12px] font-semibold text-[#334155]">Waktu mulai</Label>
                  <Input id="event-start" type="time" value={form.startTime} onChange={(event) => setForm({ ...form, startTime: event.target.value })} className="h-11 border-[#cbd5e1] bg-white text-[13px] text-[#17243b] shadow-sm focus-visible:border-[#2563d9] focus-visible:ring-[#2563d9]/20" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="event-end" className="text-[12px] font-semibold text-[#334155]">Waktu selesai</Label>
                  <Input id="event-end" type="time" value={form.endTime} onChange={(event) => setForm({ ...form, endTime: event.target.value })} className="h-11 border-[#cbd5e1] bg-white text-[13px] text-[#17243b] shadow-sm focus-visible:border-[#2563d9] focus-visible:ring-[#2563d9]/20" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="event-location" className="text-[12px] font-semibold text-[#334155]">Lokasi</Label>
                  <Input id="event-location" value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} className="h-11 border-[#cbd5e1] bg-white text-[13px] text-[#17243b] shadow-sm focus-visible:border-[#2563d9] focus-visible:ring-[#2563d9]/20" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="event-venue" className="text-[12px] font-semibold text-[#334155]">Venue</Label>
                  <Input id="event-venue" value={form.venue} onChange={(event) => setForm({ ...form, venue: event.target.value })} className="h-11 border-[#cbd5e1] bg-white text-[13px] text-[#17243b] shadow-sm focus-visible:border-[#2563d9] focus-visible:ring-[#2563d9]/20" />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="event-description" className="text-[12px] font-semibold text-[#334155]">Deskripsi</Label>
                  <Textarea id="event-description" rows={3} value={form.eventDescription} onChange={(event) => setForm({ ...form, eventDescription: event.target.value })} className="min-h-24 border-[#cbd5e1] bg-white text-[13px] leading-5 text-[#17243b] shadow-sm focus-visible:border-[#2563d9] focus-visible:ring-[#2563d9]/20" />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="event-invitation" className="text-[12px] font-semibold text-[#334155]">Pesan undangan</Label>
                  <Textarea id="event-invitation" rows={3} value={form.invitationMessage} onChange={(event) => setForm({ ...form, invitationMessage: event.target.value })} className="min-h-24 border-[#cbd5e1] bg-white text-[13px] leading-5 text-[#17243b] shadow-sm focus-visible:border-[#2563d9] focus-visible:ring-[#2563d9]/20" />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="event-contact" className="text-[12px] font-semibold text-[#334155]">Kontak penyelenggara</Label>
                  <Input id="event-contact" value={form.organizerContact} onChange={(event) => setForm({ ...form, organizerContact: event.target.value })} className="h-11 border-[#cbd5e1] bg-white text-[13px] text-[#17243b] shadow-sm focus-visible:border-[#2563d9] focus-visible:ring-[#2563d9]/20" />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="email-subject" className="text-[12px] font-semibold text-[#334155]">Subjek email</Label>
                  <Input
                    id="email-subject"
                    maxLength={200}
                    value={form.emailSubject}
                    onChange={(event) => setForm({ ...form, emailSubject: event.target.value })}
                    className="h-11 border-[#cbd5e1] bg-white text-[13px] text-[#17243b] shadow-sm focus-visible:border-[#2563d9] focus-visible:ring-[#2563d9]/20"
                  />
                </div>
                <EmailTemplateEditor
                  value={form.emailTemplate}
                  fields={form.emailTemplateFields}
                  onChange={(emailTemplate) => setForm((current) => ({ ...current, emailTemplate }))}
                  onFieldsChange={(emailTemplateFields) => setForm((current) => ({ ...current, emailTemplateFields }))}
                />
              </div>
            </div>
            <div className="flex shrink-0 justify-end gap-2 border-t border-[#e2e8f0] bg-white px-6 py-4 sm:px-7">
              <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)} className="h-10 px-4 text-[13px]">Batal</Button>
              <Button type="submit" size="sm" disabled={saving} className="h-10 px-4 text-[13px]">{saving ? "Menyimpan..." : "Simpan Acara"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
