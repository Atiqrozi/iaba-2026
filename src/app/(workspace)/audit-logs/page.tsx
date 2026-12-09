"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { api } from "@/lib/api";
import { formatDateTime, userFrom } from "@/lib/format";
import type { AuditLog } from "@/lib/types";
import { EmptyState, ErrorState, LoadingState } from "@/components/data-ui";
import { PageHeading } from "@/components/page-heading";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default function AuditLogsPage() {
  const [items, setItems] = useState<AuditLog[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (targetPage = page) => {
    setLoading(true);
    setError(null);
    try {
      const logs = await api.get<AuditLog[]>(`/audit-logs?page=${targetPage}&limit=20`);
      setItems(logs);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Gagal memuat audit log.");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(page), 0);
    return () => window.clearTimeout(timer);
  }, [load, page]);

  return (
    <div>
      <PageHeading
        title="Audit Log"
        description="Riwayat aktivitas administratif pada sistem."
        action={<Button variant="outline" size="sm" onClick={() => void load()} className="h-8 gap-1.5 text-[10px]"><RefreshCw className="size-3.5" /> Perbarui</Button>}
      />
      <Card className="overflow-hidden border-[#e5ebf4] shadow-[0_2px_8px_rgba(27,45,75,0.035)]">
        {loading ? <LoadingState label="Memuat audit log..." /> : error ? <ErrorState message={error} onRetry={() => void load()} /> : items.length ? (
          <>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-[#f8fafd] hover:bg-[#f8fafd]">
                    <TableHead className="min-w-[155px] text-[10px]">Waktu</TableHead>
                    <TableHead className="text-[10px]">Pengguna</TableHead>
                    <TableHead className="text-[10px]">Modul</TableHead>
                    <TableHead className="text-[10px]">Aksi</TableHead>
                    <TableHead className="min-w-[220px] text-[10px]">Deskripsi</TableHead>
                    <TableHead className="text-[10px]">Target</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((log) => {
                    const user = userFrom(log.userId);
                    return (
                      <TableRow key={log._id} className="text-[10px]">
                        <TableCell className="text-[#68758b]">{formatDateTime(log.createdAt)}</TableCell>
                        <TableCell className="font-medium text-[#35445d]">{user?.fullName ?? "System"}</TableCell>
                        <TableCell><span className="rounded bg-[#f0f3f8] px-2 py-1 text-[9px] text-[#66748b]">{log.module}</span></TableCell>
                        <TableCell className="font-medium text-[#35445d]">{log.action}</TableCell>
                        <TableCell className="text-[#718098]">{log.description || "—"}</TableCell>
                        <TableCell className="max-w-[120px] truncate text-[#8994a6]">{log.targetId || "—"}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
            <div className="flex items-center justify-between border-t border-[#edf0f5] px-4 py-3">
              <p className="text-[10px] text-[#8390a3]">Halaman {page} · {items.length} aktivitas</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="h-7 text-[9px]" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Sebelumnya</Button>
                <Button variant="outline" size="sm" className="h-7 text-[9px]" disabled={items.length < 20} onClick={() => setPage((value) => value + 1)}>Berikutnya</Button>
              </div>
            </div>
          </>
        ) : <EmptyState icon="error" title="Belum ada aktivitas" description="Aktivitas administratif akan tercatat dan ditampilkan di sini." />}
      </Card>
    </div>
  );
}
