"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, Eye, RefreshCw, RotateCw, Save, Sheet, XCircle } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useEvent } from "@/lib/event-context";
import type { IntegrationConfig, IntegrationLog } from "@/lib/types";
import { formatDateTime } from "@/lib/format";
import { EmptyState, ErrorState, LoadingState, StatusPill } from "@/components/data-ui";
import { PageHeading } from "@/components/page-heading";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface IntegrationStatus {
  webhookConfigured: boolean;
  sheetsConfigured: boolean;
  submissions: { completed: number; failed: number; processing: number };
  lastIntegration?: { action: string; status: string; createdAt: string } | null;
}

interface PreviewResult {
  spreadsheetId: string;
  range: string;
  rowCount: number;
  rows: unknown[][];
}

const initialConfig: IntegrationConfig = {
  spreadsheetId: "",
  worksheetName: "Form Responses 1",
  eventId: "",
  range: "A:K",
  columnMapping: {
    fullName: "Nama Lengkap",
    email: "Email",
    phoneNumber: "Nomor Telepon",
    institution: "Instansi",
    position: "Jabatan",
  },
};

function logSubmissionId(log: IntegrationLog) {
  const value = log.metadata?.submissionId;
  return typeof value === "string" ? value : null;
}

export default function IntegrationsSettingsPage() {
  const { events, selectedEventId } = useEvent();
  const [config, setConfig] = useState<IntegrationConfig>(initialConfig);
  const [status, setStatus] = useState<IntegrationStatus | null>(null);
  const [logs, setLogs] = useState<IntegrationLog[]>([]);
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [saved, integrationStatus, integrationLogs] = await Promise.all([
        api.get<IntegrationConfig>("/integrations/google-sheets/config"),
        api.get<IntegrationStatus>("/integrations/google-sheets/status"),
        api.get<IntegrationLog[]>("/integrations/google-sheets/logs"),
      ]);
      setConfig({
        ...initialConfig,
        ...saved,
        eventId: saved.eventId || selectedEventId,
        columnMapping: { ...initialConfig.columnMapping, ...saved.columnMapping },
      });
      setStatus(integrationStatus);
      setLogs(integrationLogs);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Gagal memuat konfigurasi integrasi.");
    } finally {
      setLoading(false);
    }
  }, [selectedEventId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const saveConfig = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      const saved = await api.post<IntegrationConfig>("/integrations/google-sheets/config", {
        spreadsheetId: config.spreadsheetId,
        worksheetName: config.worksheetName,
        eventId: config.eventId,
        range: config.range,
        columnMapping: config.columnMapping,
      });
      setConfig(saved);
      toast.success("Konfigurasi Google Sheets berhasil disimpan.");
      await load();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Gagal menyimpan konfigurasi.");
    } finally {
      setSaving(false);
    }
  };

  const fetchPreview = async () => {
    setPreview(null);
    try {
      setPreview(await api.get<PreviewResult>("/integrations/google-sheets/preview"));
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Gagal menampilkan preview.");
    }
  };

  const sync = async () => {
    setSyncing(true);
    try {
      const result = await api.post<{ imported: number; failed: number }>("/integrations/google-sheets/sync");
      if (result.failed) toast.warning(`Sinkronisasi selesai: ${result.imported} berhasil, ${result.failed} gagal.`);
      else toast.success(`Sinkronisasi selesai: ${result.imported} baris diproses.`);
      await load();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Sinkronisasi gagal.");
    } finally {
      setSyncing(false);
    }
  };

  const retry = async (id: string) => {
    try {
      await api.post(`/integrations/google-sheets/retry/${id}`);
      toast.success("Submission berhasil diproses ulang.");
      await load();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Retry submission gagal.");
    }
  };

  const setMapping = (key: keyof IntegrationConfig["columnMapping"], value: string) => {
    setConfig((current) => ({
      ...current,
      columnMapping: { ...current.columnMapping, [key]: value },
    }));
  };

  return (
    <div>
      <PageHeading
        title="Integrasi Google Sheets"
        description="Atur pemetaan kolom dan sinkronisasi registrasi Google Form."
        action={<Button variant="outline" size="sm" onClick={() => void load()} className="h-8 gap-1.5 text-[10px]"><RefreshCw className="size-3.5" /> Perbarui</Button>}
      />
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href="/settings/events" className="rounded-md border border-[#e2e8f1] bg-white px-3 py-2 text-[10px] font-medium text-[#68758b] hover:bg-[#f8fafd]">Acara</Link>
        <Link href="/settings/users" className="rounded-md border border-[#e2e8f1] bg-white px-3 py-2 text-[10px] font-medium text-[#68758b] hover:bg-[#f8fafd]">Akun Panitia</Link>
        <Link href="/settings/integrations" className="rounded-md bg-[#2563d9] px-3 py-2 text-[10px] font-semibold text-white">Integrasi Google Sheets</Link>
      </div>
      {loading ? <LoadingState label="Memuat konfigurasi integrasi..." /> : error ? (
        <Card className="border-[#e5ebf4] shadow-none"><ErrorState message={error} onRetry={() => void load()} /></Card>
      ) : (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-3">
            <StatusCard label="Webhook" ready={status?.webhookConfigured ?? false} description="Autentikasi Apps Script" />
            <StatusCard label="Google Sheets API" ready={status?.sheetsConfigured ?? false} description="Spreadsheet dan service account" />
            <div className="rounded-lg border border-[#e5ebf4] bg-white px-4 py-3.5">
              <p className="text-[10px] font-medium text-[#7c879a]">Submission</p>
              <p className="mt-1 text-[16px] font-bold text-[#293953]">{status?.submissions.completed ?? 0} selesai</p>
              <p className="mt-1 text-[9px] text-[#8290a4]">{status?.submissions.failed ?? 0} gagal · {status?.submissions.processing ?? 0} diproses</p>
            </div>
          </div>
          <div className="grid gap-4 xl:grid-cols-[0.95fr_1.05fr]">
            <div className="grid content-start gap-4">
              <Card className="border-[#e5ebf4] shadow-[0_2px_8px_rgba(27,45,75,0.035)]">
                <CardHeader className="px-4 pb-2 pt-4">
                  <CardTitle className="flex items-center gap-2 text-[13px] text-[#25344d]"><Sheet className="size-4 text-[#388e65]" /> Konfigurasi Spreadsheet</CardTitle>
                  <p className="text-[10px] text-[#8792a4]">Kredensial service account tetap berada di backend.</p>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  <form onSubmit={saveConfig} className="grid gap-3 sm:grid-cols-2">
                    <Field label="Spreadsheet ID" value={config.spreadsheetId} onChange={(value) => setConfig({ ...config, spreadsheetId: value })} required className="sm:col-span-2" />
                    <Field label="Nama worksheet" value={config.worksheetName} onChange={(value) => setConfig({ ...config, worksheetName: value })} required className="sm:col-span-2" />
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="integration-event" className="text-[10px]">Acara tujuan peserta</Label>
                      <select
                        id="integration-event"
                        value={config.eventId}
                        onChange={(event) => setConfig({ ...config, eventId: event.target.value })}
                        required
                        className="h-8 w-full rounded-md border border-input bg-transparent px-2 text-[10px] shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                      >
                        <option value="" disabled>Pilih acara tujuan</option>
                        {events.map((event) => <option key={event._id} value={event._id}>{event.eventName}</option>)}
                      </select>
                      <p className="text-[9px] text-[#8792a4]">Peserta baru dari spreadsheet akan didaftarkan ke acara ini.</p>
                    </div>
                    <Field label="Range data (mis. A:K)" value={config.range} onChange={(value) => setConfig({ ...config, range: value })} required className="sm:col-span-2" />
                    <Field label="Kolom nama" value={config.columnMapping.fullName} onChange={(value) => setMapping("fullName", value)} required />
                    <Field label="Kolom email" value={config.columnMapping.email} onChange={(value) => setMapping("email", value)} required />
                    <Field label="Kolom telepon" value={config.columnMapping.phoneNumber ?? ""} onChange={(value) => setMapping("phoneNumber", value)} />
                    <Field label="Kolom institusi" value={config.columnMapping.institution ?? ""} onChange={(value) => setMapping("institution", value)} />
                    <Field label="Kolom jabatan" value={config.columnMapping.position ?? ""} onChange={(value) => setMapping("position", value)} />
                    <div className="flex justify-end pt-1 sm:col-span-2">
                      <Button type="submit" size="sm" disabled={saving} className="h-8 gap-1.5 text-[10px]">
                        <Save className="size-3.5" /> {saving ? "Menyimpan..." : "Simpan Konfigurasi"}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>

              <Card className="border-[#e5ebf4] shadow-[0_2px_8px_rgba(27,45,75,0.035)]">
                <CardHeader className="px-4 pb-2 pt-4">
                  <CardTitle className="text-[13px] text-[#25344d]">Preview & Sinkronisasi</CardTitle>
                  <p className="text-[10px] text-[#8792a4]">Sinkronisasi membaca seluruh baris yang sudah ada. Undangan dikirim ke peserta yang belum memiliki email terkirim atau tertunda; sinkronisasi ulang tidak mengirim ulang undangan yang sudah terkirim.</p>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Button variant="outline" size="sm" onClick={() => void fetchPreview()} className="h-9 gap-1.5 text-[10px]">
                      <Eye className="size-3.5" /> Preview
                    </Button>
                    <Button size="sm" disabled={syncing} onClick={() => void sync()} className="h-9 gap-1.5 text-[10px]">
                      <RefreshCw className={`size-3.5 ${syncing ? "animate-spin" : ""}`} /> Sinkronkan
                    </Button>
                  </div>
                  {preview && (
                    <div className="mt-3 rounded-md border border-[#e5ebf4] bg-[#f8fafd] p-3">
                      <div className="mb-2 flex flex-wrap justify-between gap-2 text-[9px] text-[#77849a]">
                        <span>Range: {preview.range}</span><span>{preview.rowCount} baris</span>
                      </div>
                      <div className="max-h-[180px] overflow-auto">
                        <pre className="whitespace-pre-wrap break-all text-[9px] leading-4 text-[#56647a]">
                          {JSON.stringify(preview.rows.slice(0, 8), null, 2)}
                        </pre>
                      </div>
                    </div>
                  )}
                  {!preview && <p className="mt-2 text-[9px] leading-4 text-[#8994a6]">Preview menampilkan maksimal 100 baris dari backend. Webhook Google Apps Script tidak dipanggil dari browser.</p>}
                </CardContent>
              </Card>
            </div>

            <Card className="overflow-hidden border-[#e5ebf4] shadow-[0_2px_8px_rgba(27,45,75,0.035)]">
              <CardHeader className="flex-row items-center justify-between space-y-0 px-4 py-3.5">
                <div>
                  <CardTitle className="text-[13px] text-[#25344d]">Log Integrasi</CardTitle>
                  <p className="mt-1 text-[10px] text-[#8792a4]">Aktivitas webhook dan sinkronisasi terbaru.</p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => void load()} aria-label="Muat ulang log" className="size-8">
                  <RefreshCw className="size-3.5" />
                </Button>
              </CardHeader>
              {logs.length ? (
                <div className="max-h-[620px] overflow-auto divide-y divide-[#edf0f5]">
                  {logs.map((log) => {
                    const submissionId = logSubmissionId(log);
                    return (
                      <div key={log._id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusPill label={log.status} status={log.status === "FAILED" ? "FAILED" : log.status === "COMPLETED" ? "SMTP_ACCEPTED" : "QUEUED"} />
                            <span className="text-[10px] font-semibold text-[#35445d]">{log.action.replaceAll("_", " ")}</span>
                          </div>
                          <p className="mt-1 text-[10px] leading-4 text-[#7b879a]">{log.message}</p>
                          <p className="mt-1 text-[9px] text-[#9aa4b2]">{formatDateTime(log.createdAt)}</p>
                        </div>
                        {log.status === "FAILED" && submissionId && (
                          <Button variant="outline" size="sm" onClick={() => void retry(submissionId)} className="h-7 gap-1 text-[9px]">
                            <RotateCw className="size-3" /> Retry
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <EmptyState icon="calendar" title="Belum ada log integrasi" description="Log akan muncul setelah webhook atau sinkronisasi berjalan." />
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

function StatusCard({ label, ready, description }: { label: string; ready: boolean; description: string }) {
  return (
    <div className="rounded-lg border border-[#e5ebf4] bg-white px-4 py-3.5">
      <div className="flex items-center gap-2">
        {ready ? <CheckCircle2 className="size-4 text-[#1fae8a]" /> : <XCircle className="size-4 text-[#e25361]" />}
        <p className="text-[10px] font-medium text-[#7c879a]">{label}</p>
      </div>
      <p className={`mt-1 text-[14px] font-bold ${ready ? "text-[#168264]" : "text-[#c7505b]"}`}>{ready ? "Terhubung" : "Belum dikonfigurasi"}</p>
      <p className="mt-1 text-[9px] text-[#8290a4]">{description}</p>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  required,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  className?: string;
}) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <Label className="text-[10px]">{label}</Label>
      <Input value={value} onChange={(event) => onChange(event.target.value)} required={required} className="h-8 text-[10px]" />
    </div>
  );
}
