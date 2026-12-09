"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Mail,
  RefreshCw,
  ScanLine,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useEvent } from "@/lib/event-context";
import { compactNumber, formatDateTime, guestFrom, userFrom } from "@/lib/format";
import type { AttendanceRecord, DashboardOverview, Guest, InvitationCounts } from "@/lib/types";
import { EmptyState, ErrorState, LoadingState, StatCard, StatusPill } from "@/components/data-ui";
import { PageHeading } from "@/components/page-heading";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default function DashboardPage() {
  const { selectedEvent, selectedEventId, loading: eventsLoading, error: eventError } = useEvent();
  const { user } = useAuth();
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [attendanceStats, setAttendanceStats] = useState<DashboardOverview | null>(null);
  const [invitationStats, setInvitationStats] = useState<InvitationCounts>({});
  const [recentCheckins, setRecentCheckins] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!selectedEventId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [summary, attendance, invitations, checkins, guestPage] = await Promise.all([
        api.get<DashboardOverview>(`/dashboard/overview?eventId=${encodeURIComponent(selectedEventId)}`),
        api.get<DashboardOverview>(`/dashboard/attendance?eventId=${encodeURIComponent(selectedEventId)}`),
        api.get<InvitationCounts>(`/dashboard/invitations?eventId=${encodeURIComponent(selectedEventId)}`),
        api.get<AttendanceRecord[]>(`/dashboard/recent-checkins?eventId=${encodeURIComponent(selectedEventId)}&limit=5`),
        api.page<Guest>("/dashboard/guests", { eventId: selectedEventId, page: 1, limit: 5 }),
      ]);
      setOverview(summary);
      setAttendanceStats(attendance);
      setInvitationStats(invitations);
      setRecentCheckins(checkins);
      setGuests(guestPage.items);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Gagal memuat ringkasan acara.");
    } finally {
      setLoading(false);
    }
  }, [selectedEventId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const attendance = attendanceStats?.attendancePercentage ?? overview?.attendancePercentage ?? 0;
  const attending = attendanceStats?.totalAttended ?? overview?.totalAttended ?? 0;
  const notAttending = attendanceStats?.totalNotCheckedIn ?? overview?.totalNotCheckedIn ?? 0;
  const circumference = 2 * Math.PI * 44;
  const offset = circumference - (Math.min(attendance, 100) / 100) * circumference;

  return (
    <div>
      <PageHeading
        title="Dashboard"
        description="Ringkasan kehadiran dan undangan peserta"
        action={
          <Button variant="outline" size="sm" onClick={() => void load()} className="h-8 gap-2 text-[11px]">
            <RefreshCw className="size-3.5" />
            Perbarui
          </Button>
        }
      />

      {eventError && <p className="mb-4 rounded-md bg-rose-50 px-3 py-2 text-[11px] text-rose-700">{eventError}</p>}
      {eventsLoading || loading ? (
        <LoadingState label="Memuat ringkasan acara..." />
      ) : !selectedEvent ? (
        <Card className="border-[#e5ebf4] shadow-none">
          <EmptyState
            icon="calendar"
            title="Acara belum tersedia"
            description="Pastikan backend aktif dan acara telah dikonfigurasi untuk melihat ringkasan."
          />
        </Card>
      ) : error ? (
        <Card className="border-[#e5ebf4] shadow-none"><ErrorState message={error} onRetry={() => void load()} /></Card>
      ) : overview ? (
        <>
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatCard
              label="Total Undangan"
              value={overview.totalGuests}
              icon="guests"
              tone="blue"
              note="Peserta terdaftar"
            />
            <StatCard
              label="Tamu Datang"
              value={overview.totalAttended}
              icon="check"
              tone="green"
              badge={`${Math.round(attendance)}%`}
            />
            <StatCard
              label={overview.notCheckedInLabel}
              value={overview.totalNotCheckedIn}
              icon="clock"
              tone="red"
              badge={`${overview.totalGuests ? Math.round((notAttending / overview.totalGuests) * 100) : 0}%`}
            />
          </div>

          <div className="mb-4 grid grid-cols-1 gap-4 xl:grid-cols-[1.25fr_0.85fr]">
            <Card className="border-[#e5ebf4] shadow-[0_2px_8px_rgba(27,45,75,0.035)]">
              <CardHeader className="flex-row items-center justify-between space-y-0 px-4 pb-1 pt-4">
                <div>
                  <CardTitle className="text-[13px] font-semibold text-[#25344d]">Status Kehadiran</CardTitle>
                  <p className="mt-1 text-[10px] text-[#8792a4]">{selectedEvent.eventName}</p>
                </div>
                <span className="flex items-center gap-1 text-[10px] text-[#718098]">
                  <CalendarDays className="size-3.5" />
                  {selectedEvent.eventDate ? new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(selectedEvent.eventDate)) : "Tanggal belum diatur"}
                </span>
              </CardHeader>
              <CardContent className="flex flex-col items-center justify-center gap-5 px-4 pb-5 pt-4 sm:flex-row sm:justify-start sm:gap-8">
                <div className="relative flex size-[150px] shrink-0 items-center justify-center">
                  <svg viewBox="0 0 110 110" className="size-full -rotate-90" aria-label={`${attendance}% kehadiran`}>
                    <circle cx="55" cy="55" r="44" fill="none" stroke="#e9eef5" strokeWidth="12" />
                    <circle
                      cx="55"
                      cy="55"
                      r="44"
                      fill="none"
                      stroke="#22b897"
                      strokeLinecap="round"
                      strokeWidth="12"
                      strokeDasharray={circumference}
                      strokeDashoffset={offset}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-[25px] font-bold text-[#23324a]">{Math.round(attendance)}%</span>
                    <span className="text-[9px] text-[#7b879a]">Kehadiran</span>
                  </div>
                </div>
                <div className="grid w-full max-w-[240px] gap-3">
                  <div className="flex items-center justify-between gap-5">
                    <span className="flex items-center gap-2 text-[11px] text-[#617088]">
                      <span className="size-2 rounded-full bg-[#22b897]" /> Hadir
                    </span>
                    <span className="text-[13px] font-semibold text-[#263650]">{compactNumber(attending)}</span>
                  </div>
                  <div className="h-px bg-[#edf0f5]" />
                  <div className="flex items-center justify-between gap-5">
                    <span className="flex items-center gap-2 text-[11px] text-[#617088]">
                      <span className="size-2 rounded-full bg-[#cbd4e1]" /> {overview.notCheckedInLabel}
                    </span>
                    <span className="text-[13px] font-semibold text-[#263650]">{compactNumber(notAttending)}</span>
                  </div>
                  <p className="pt-1 text-[10px] leading-5 text-[#8994a6]">
                    {selectedEvent.status === "COMPLETED"
                      ? "Data kehadiran akhir untuk acara ini."
                      : "Peserta yang belum check-in belum tentu berarti tidak hadir."}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-[#e5ebf4] shadow-[0_2px_8px_rgba(27,45,75,0.035)]">
              <CardHeader className="px-4 pb-2 pt-4">
                <CardTitle className="text-[13px] font-semibold text-[#25344d]">Aksi Cepat</CardTitle>
                <p className="text-[10px] text-[#8792a4]">Akses fitur utama dengan cepat</p>
              </CardHeader>
              <CardContent className="grid gap-2 px-4 pb-4">
                <Link
                  href="/check-in"
                  className="flex min-h-[48px] items-center justify-between rounded-md bg-[#2563d9] px-3.5 text-white transition hover:bg-[#1d55c1]"
                >
                  <span className="flex items-center gap-2.5">
                    <span className="flex size-7 items-center justify-center rounded bg-white/15">
                      <ScanLine className="size-4" />
                    </span>
                    <span>
                      <span className="block text-[11px] font-semibold">Scan QR Code</span>
                      <span className="block text-[9px] text-white/75">Check-in peserta</span>
                    </span>
                  </span>
                  <ArrowUpRight className="size-4" />
                </Link>
                {user?.role === "ADMIN" && (
                  <Link
                    href="/invitations"
                    className="flex min-h-[48px] items-center justify-between rounded-md border border-[#e2e8f1] bg-white px-3.5 text-[#2a3952] transition hover:border-[#b8c9e8] hover:bg-[#f8faff]"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="flex size-7 items-center justify-center rounded bg-[#eef3fb] text-[#47658e]">
                        <Mail className="size-4" />
                      </span>
                      <span>
                        <span className="block text-[11px] font-semibold">Kirim Ulang Email</span>
                        <span className="block text-[9px] text-[#8792a4]">Kelola undangan peserta</span>
                      </span>
                    </span>
                    <ArrowRight className="size-4 text-[#718098]" />
                  </Link>
                )}
                <div className="mt-1 flex items-center justify-between rounded-md bg-[#f7f9fc] px-3 py-2">
                  <span className="text-[10px] text-[#76839a]">Undangan diterima SMTP</span>
                  <span className="text-[11px] font-semibold text-[#263650]">
                    {compactNumber(invitationStats.SMTP_ACCEPTED ?? overview.invitationMetrics.smtpAccepted)}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-md px-3 py-1">
                  <span className="text-[10px] text-[#76839a]">Dalam antrean</span>
                  <span className="text-[11px] font-semibold text-[#263650]">
                    {compactNumber(invitationStats.QUEUED ?? 0)}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-md px-3 py-1">
                  <span className="text-[10px] text-[#76839a]">Gagal</span>
                  <span className="text-[11px] font-semibold text-[#263650]">
                    {compactNumber(invitationStats.FAILED ?? overview.invitationMetrics.failed)}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="overflow-hidden border-[#e5ebf4] shadow-[0_2px_8px_rgba(27,45,75,0.035)]">
            <CardHeader className="flex-row items-center justify-between space-y-0 px-4 py-3.5">
              <div>
                <CardTitle className="text-[13px] font-semibold text-[#25344d]">Daftar Undangan</CardTitle>
                <p className="mt-1 text-[10px] text-[#8792a4]">Status peserta terbaru untuk acara ini</p>
              </div>
              <Link href="/guests" className="flex items-center gap-1 text-[10px] font-semibold text-[#2563d9] hover:underline">
                Lihat Semua <ArrowRight className="size-3" />
              </Link>
            </CardHeader>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-[#f8fafd] hover:bg-[#f8fafd]">
                    <TableHead className="w-12 text-[10px]">No</TableHead>
                    <TableHead className="text-[10px]">Nama</TableHead>
                    <TableHead className="text-[10px]">Email</TableHead>
                    <TableHead className="text-[10px]">Institusi</TableHead>
                    <TableHead className="text-[10px]">Status Email</TableHead>
                    <TableHead className="text-[10px]">Status Kehadiran</TableHead>
                    <TableHead className="w-10" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {guests.map((guest, index) => (
                    <TableRow key={guest._id} className="text-[10px]">
                      <TableCell className="text-[#8994a6]">{index + 1}</TableCell>
                      <TableCell className="font-medium text-[#2a3952]">{guest.fullName}</TableCell>
                      <TableCell className="text-[#68758b]">{guest.email}</TableCell>
                      <TableCell className="text-[#68758b]">{guest.institution || "—"}</TableCell>
                      <TableCell><StatusPill status={guest.invitationStatus} /></TableCell>
                      <TableCell><StatusPill status={guest.attendanceStatus} /></TableCell>
                      <TableCell>
                        <Link className="text-[#718098] hover:text-[#2563d9]" href={`/guests/${guest._id}`} aria-label={`Detail ${guest.fullName}`}>
                          <ArrowUpRight className="size-3.5" />
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                  {guests.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7}>
                        <EmptyState
                          icon="users"
                          title="Belum ada peserta"
                          description="Peserta akan muncul di sini setelah terdaftar pada acara ini."
                        />
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>

          <Card className="mt-4 overflow-hidden border-[#e5ebf4] shadow-[0_2px_8px_rgba(27,45,75,0.035)]">
            <CardHeader className="flex-row items-center justify-between space-y-0 px-4 py-3.5">
              <div>
                <CardTitle className="text-[13px] font-semibold text-[#25344d]">Check-in Terbaru</CardTitle>
                <p className="mt-1 text-[10px] text-[#8792a4]">Lima aktivitas kehadiran terakhir untuk acara ini</p>
              </div>
              <Link href="/reports" className="flex items-center gap-1 text-[10px] font-semibold text-[#2563d9] hover:underline">
                Lihat Laporan <ArrowRight className="size-3" />
              </Link>
            </CardHeader>
            {recentCheckins.length ? (
              <div className="divide-y divide-[#edf0f5]">
                {recentCheckins.map((record) => {
                  const guest = guestFrom(record.guestId);
                  const checkedBy = userFrom(record.checkInBy);
                  return (
                    <div key={record._id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[10px]">
                      <div>
                        <p className="font-semibold text-[#2a3952]">{guest?.fullName ?? "Peserta"}</p>
                        <p className="mt-0.5 text-[#8490a2]">{guest?.institution || guest?.guestCode || "—"}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[#52627b]">{formatDateTime(record.checkInTime)}</p>
                        <p className="mt-0.5 text-[#8994a6]">oleh {checkedBy?.fullName ?? "Panitia"}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyState icon="users" title="Belum ada check-in" description="Aktivitas check-in akan muncul di sini." />
            )}
          </Card>
        </>
      ) : null}
    </div>
  );
}
