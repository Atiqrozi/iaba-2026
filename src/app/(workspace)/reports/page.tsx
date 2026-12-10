"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download, Printer, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useEvent } from "@/lib/event-context";
import { formatDateTime, guestFrom, userFrom } from "@/lib/format";
import type { AttendanceRecord, DashboardOverview } from "@/lib/types";
import { EmptyState, ErrorState, LoadingState, StatCard, StatusPill } from "@/components/data-ui";
import { PageHeading } from "@/components/page-heading";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

function dateKey(value: string) {
  const date = new Date(value);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function chartLabel(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "2-digit",
  }).format(date);
}

export default function ReportsPage() {
  const { selectedEvent, selectedEventId } = useEvent();
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const load = useCallback(async () => {
    if (!selectedEventId) {
      setLoading(false);
      setOverview(null);
      setRecords([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [summary, firstPage] = await Promise.all([
        api.get<DashboardOverview>(`/dashboard/overview?eventId=${encodeURIComponent(selectedEventId)}`),
        api.page<AttendanceRecord>("/attendance", { eventId: selectedEventId, page: 1, limit: 100 }),
      ]);
      const allRecords = [...firstPage.items];
      const pageCount = Math.min(firstPage.meta?.totalPages ?? 1, 100);
      for (let first = 2; first <= pageCount; first += 5) {
        const pageNumbers = Array.from({ length: Math.min(5, pageCount - first + 1) }, (_, index) => first + index);
        const batch = await Promise.all(pageNumbers.map((page) =>
          api.page<AttendanceRecord>("/attendance", { eventId: selectedEventId, page, limit: 100 }),
        ));
        batch.forEach((result) => allRecords.push(...result.items));
      }
      setOverview(summary);
      setRecords(allRecords);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Gagal memuat laporan kehadiran.");
    } finally {
      setLoading(false);
    }
  }, [selectedEventId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const filteredRecords = useMemo(() => records.filter((record) => {
    const time = new Date(record.checkInTime).getTime();
    const from = fromDate ? new Date(`${fromDate}T00:00:00`).getTime() : Number.NEGATIVE_INFINITY;
    const to = toDate ? new Date(`${toDate}T23:59:59.999`).getTime() : Number.POSITIVE_INFINITY;
    return time >= from && time <= to;
  }), [records, fromDate, toDate]);

  const chartData = useMemo(() => {
    if (!overview || filteredRecords.length === 0) return [];
    const dailyCounts = new Map<string, number>();
    for (const record of records) {
      const key = dateKey(record.checkInTime);
      dailyCounts.set(key, (dailyCounts.get(key) ?? 0) + 1);
    }
    const visibleDates = new Set(filteredRecords.map((record) => dateKey(record.checkInTime)));
    const dates = [...dailyCounts.keys()].sort();
    let cumulative = 0;
    return dates.flatMap((date) => {
      cumulative += dailyCounts.get(date) ?? 0;
      if (!visibleDates.has(date)) return [];
      return [{
        date,
        label: chartLabel(date),
        attended: cumulative,
        notAttended: Math.max(0, overview.totalGuests - cumulative),
      }];
    });
  }, [records, filteredRecords, overview]);

  const exportPdf = () => {
    if (!overview) {
      toast.error("Laporan belum siap untuk dicetak.");
      return;
    }
    window.print();
  };

  const exportCsv = async () => {
    if (!selectedEventId) {
      toast.error("Pilih acara sebelum mengekspor data.");
      return;
    }
    try {
      await api.csv("/attendance/export", { eventId: selectedEventId }, "kehadiran.csv");
      toast.success("Data kehadiran berhasil diunduh.");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Gagal mengekspor data kehadiran.");
    }
  };

  return (
    <div>
      <PageHeading
        title="Laporan Kehadiran"
        description="Lihat laporan dan ekspor data peserta."
        action={
          <>
            <Button variant="outline" size="sm" onClick={() => void load()} className="h-8 gap-1.5 text-[10px]">
              <RefreshCw className="size-3.5" /> Perbarui
            </Button>
            <Button variant="outline" size="sm" onClick={() => void exportCsv()} disabled={!selectedEventId} className="h-8 gap-1.5 text-[10px]">
              <Download className="size-3.5" /> Export CSV
            </Button>
            <Button size="sm" onClick={exportPdf} className="h-8 gap-1.5 text-[10px]">
              <Printer className="size-3.5" /> Export PDF
            </Button>
          </>
        }
      />

      <Card className="mb-4 border-[#e5ebf4] shadow-none">
        <CardContent className="flex flex-wrap items-end gap-3 p-3.5">
          <label className="grid gap-1 text-[10px] font-medium text-[#748198]">
            Dari tanggal
            <Input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} className="h-8 w-[150px] text-[10px]" />
          </label>
          <label className="grid gap-1 text-[10px] font-medium text-[#748198]">
            Sampai tanggal
            <Input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} className="h-8 w-[150px] text-[10px]" />
          </label>
          <p className="ml-auto text-[10px] text-[#7c879a]">
            {selectedEvent?.eventName ?? "Pilih acara"} · {filteredRecords.length} catatan check-in pada rentang ini
          </p>
        </CardContent>
      </Card>

      {loading ? (
        <LoadingState label="Memuat laporan..." />
      ) : error ? (
        <Card className="border-[#e5ebf4] shadow-none"><ErrorState message={error} onRetry={() => void load()} /></Card>
      ) : !overview ? (
        <Card className="border-[#e5ebf4] shadow-none"><EmptyState icon="calendar" title="Pilih acara" description="Pilih acara untuk melihat laporan kehadiran." /></Card>
      ) : (
        <>
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatCard label="Total Peserta" value={overview.totalGuests} icon="guests" tone="blue" />
            <StatCard label="Hadir" value={overview.totalAttended} icon="check" tone="green" badge={`${Math.round(overview.attendancePercentage)}%`} />
            <StatCard label={overview.notCheckedInLabel} value={overview.totalNotCheckedIn} icon="clock" tone="red" />
          </div>
          <Card className="mb-4 border-[#e5ebf4] shadow-[0_2px_8px_rgba(27,45,75,0.035)]">
            <CardHeader className="flex-row items-start justify-between gap-2 px-4 pb-0 pt-4">
              <div>
                <CardTitle className="text-[13px] font-semibold text-[#25344d]">Grafik Kehadiran</CardTitle>
                <p className="mt-1 text-[10px] text-[#8792a4]">
                  Jumlah peserta hadir dan belum check-in pada akhir setiap tanggal
                </p>
              </div>
              <div className="no-print hidden items-center gap-1 text-[10px] text-[#718098] sm:flex">
                <Download className="size-3.5" /> Simpan sebagai PDF melalui dialog cetak
              </div>
            </CardHeader>
            <CardContent className="px-2 pb-4 pt-4 sm:px-4">
              {chartData.length ? (
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 8, right: 12, bottom: 4, left: -18 }}>
                      <CartesianGrid stroke="#e8edf5" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 9, fill: "#8290a4" }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 9, fill: "#8290a4" }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{ border: "1px solid #e4eaf3", borderRadius: 8, fontSize: 10 }}
                        labelStyle={{ color: "#35445d", fontWeight: 600 }}
                      />
                      <Legend wrapperStyle={{ fontSize: 10, paddingTop: 10 }} />
                      <Bar dataKey="attended" name="Hadir" fill="#2868df" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="notAttended" name={overview.notCheckedInLabel} fill="#e95c68" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState
                  icon="calendar"
                  title="Belum ada data check-in pada rentang ini"
                  description="Grafik akan terbentuk dari waktu check-in yang benar-benar tercatat di backend."
                />
              )}
            </CardContent>
          </Card>

          <Card className="overflow-hidden border-[#e5ebf4] shadow-[0_2px_8px_rgba(27,45,75,0.035)]">
            <CardHeader className="px-4 py-3.5">
              <CardTitle className="text-[13px] font-semibold text-[#25344d]">Riwayat Check-in</CardTitle>
            </CardHeader>
            {filteredRecords.length ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-[#f8fafd] hover:bg-[#f8fafd]">
                      <TableHead className="text-[10px]">Peserta</TableHead>
                      <TableHead className="text-[10px]">Institusi</TableHead>
                      <TableHead className="text-[10px]">Waktu</TableHead>
                      <TableHead className="text-[10px]">Metode</TableHead>
                      <TableHead className="text-[10px]">Dicatat oleh</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[...filteredRecords].sort((a, b) => new Date(b.checkInTime).getTime() - new Date(a.checkInTime).getTime()).slice(0, 20).map((record) => {
                      const guest = guestFrom(record.guestId);
                      const user = userFrom(record.checkInBy);
                      return (
                        <TableRow key={record._id} className="text-[10px]">
                          <TableCell className="font-medium text-[#2b3a53]">{guest?.fullName ?? "Peserta"}</TableCell>
                          <TableCell className="text-[#718098]">{guest?.institution || "—"}</TableCell>
                          <TableCell className="text-[#718098]">{formatDateTime(record.checkInTime)}</TableCell>
                          <TableCell><StatusPill label={record.checkInMethod === "QR_CODE" ? "QR Code" : "Manual"} /></TableCell>
                          <TableCell className="text-[#718098]">{user?.fullName ?? "Panitia"}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="pb-2"><EmptyState icon="users" title="Belum ada check-in" /></div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
