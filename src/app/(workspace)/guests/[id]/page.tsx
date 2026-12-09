"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Download,
  Mail,
  MapPin,
  Pencil,
  QrCode,
  RefreshCw,
  Trash2,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useEvent } from "@/lib/event-context";
import { formatDateTime, userFrom } from "@/lib/format";
import type { AttendanceRecord, Guest, QrIssue } from "@/lib/types";
import { ErrorState, LoadingState, StatusPill } from "@/components/data-ui";
import { GuestFormDialog } from "@/components/guest-form-dialog";
import { PageHeading } from "@/components/page-heading";
import { QrDialog } from "@/components/qr-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export default function GuestDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { selectedEventId } = useEvent();
  const [guest, setGuest] = useState<Guest | null>(null);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [qrMetadata, setQrMetadata] = useState<{ status?: string; issuedAt?: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [qrIssue, setQrIssue] = useState<QrIssue | null>(null);
  const [qrLoading, setQrLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [guestResult, attendanceResult, qrResult] = await Promise.all([
        api.get<Guest>(`/guests/${params.id}`),
        api.get<AttendanceRecord[]>(`/attendance/${params.id}`),
        api.get<{ token: { status?: string; issuedAt?: string } | null }>(`/qr/${params.id}`),
      ]);
      setGuest(guestResult);
      setAttendance(attendanceResult);
      setQrMetadata(qrResult.token);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Gagal memuat detail peserta.");
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const issueQr = async (regenerate = false) => {
    if (!guest) return;
    if (regenerate && !window.confirm("QR lama akan dicabut dan tidak dapat digunakan lagi. Lanjutkan?")) return;
    setQrLoading(true);
    try {
      const result = await api.post<QrIssue>(
        `/qr/${guest._id}/${regenerate ? "regenerate" : "generate"}`,
      );
      setQrIssue(result);
      setQrMetadata({ status: "ACTIVE" });
      setQrOpen(true);
      if (result.reused) {
        toast.info("QR aktif sudah pernah diterbitkan. Token lama tidak dapat ditampilkan kembali.");
      } else {
        toast.success("QR baru berhasil diterbitkan.");
      }
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Gagal menerbitkan QR.");
    } finally {
      setQrLoading(false);
    }
  };

  const revokeQr = async () => {
    if (!guest || !window.confirm("Cabut QR aktif? QR tersebut tidak dapat digunakan untuk check-in.")) return;
    try {
      await api.post(`/qr/${guest._id}/revoke`);
      setQrMetadata(null);
      setQrIssue(null);
      toast.success("QR aktif berhasil dicabut.");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Gagal mencabut QR.");
    }
  };

  const remove = async () => {
    if (!guest || !window.confirm(`Hapus peserta ${guest.fullName}? Riwayat kehadiran tetap tersimpan.`)) return;
    try {
      await api.delete(`/guests/${guest._id}`);
      toast.success("Peserta berhasil dihapus.");
      router.replace("/guests");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Gagal menghapus peserta.");
    }
  };

  const downloadCsvQr = () => {
    if (!qrIssue?.imageDataUrl) return;
    const anchor = document.createElement("a");
    anchor.href = qrIssue.imageDataUrl;
    anchor.download = `${guest?.guestCode ?? "peserta"}-qr.png`;
    anchor.click();
  };

  if (loading) return <LoadingState label="Memuat detail peserta..." />;
  if (error || !guest) {
    return (
      <div>
        <Link href="/guests" className="mb-4 inline-flex items-center gap-1 text-[11px] text-[#62718a] hover:text-[#2563d9]">
          <ArrowLeft className="size-3.5" /> Kembali ke Daftar Peserta
        </Link>
        <Card className="border-[#e5ebf4] shadow-none">
          <ErrorState message={error ?? "Peserta tidak ditemukan."} onRetry={() => void load()} />
        </Card>
      </div>
    );
  }

  const latestAttendance = attendance[0];
  const latestCheckInBy = latestAttendance ? userFrom(latestAttendance.checkInBy) : null;

  return (
    <div>
      <Link href="/guests" className="mb-3 inline-flex items-center gap-1 text-[10px] text-[#6f7d93] hover:text-[#2563d9]">
        <ArrowLeft className="size-3.5" /> Daftar Peserta
      </Link>
      <PageHeading
        title="Detail Peserta"
        description={`Informasi lengkap peserta ${guest.guestCode}`}
        action={
          user?.role === "ADMIN" ? (
            <>
              <Button variant="outline" size="sm" onClick={() => setFormOpen(true)} className="h-8 gap-1.5 text-[10px]">
                <Pencil className="size-3.5" /> Edit Data
              </Button>
              <Button variant="outline" size="sm" onClick={() => void remove()} className="h-8 gap-1.5 border-rose-200 text-[10px] text-rose-600 hover:bg-rose-50">
                <Trash2 className="size-3.5" /> Hapus Data
              </Button>
            </>
          ) : null
        }
      />

      <div className="grid gap-4 xl:grid-cols-[0.7fr_1.45fr_1fr]">
        <Card className="border-[#e5ebf4] shadow-[0_2px_8px_rgba(27,45,75,0.035)]">
          <CardContent className="flex flex-col items-center px-5 py-6 text-center">
            <Avatar className="size-[92px] border-4 border-[#f0f4fb] bg-[#e7efff]">
              <AvatarFallback className="bg-[#e7efff] text-[#3469cc]">
                <UserRound className="size-10" />
              </AvatarFallback>
            </Avatar>
            <p className="mt-3 text-[15px] font-bold text-[#1c2b44]">{guest.fullName}</p>
            <p className="mt-1 text-[10px] text-[#7d899d]">{guest.guestCode}</p>
            <div className="mt-2"><StatusPill label={guest.guestCategory || "General"} /></div>
            <Separator className="my-4" />
            <div className="grid w-full gap-2">
              <div className="flex items-center gap-2 text-left text-[10px] text-[#68758b]">
                <Mail className="size-3.5 text-[#8693a7]" /><span className="break-all">{guest.email}</span>
              </div>
              <div className="flex items-center gap-2 text-left text-[10px] text-[#68758b]">
                <MapPin className="size-3.5 shrink-0 text-[#8693a7]" /><span>{guest.institution || "Institusi belum diisi"}</span>
              </div>
              <div className="flex items-center gap-2 text-left text-[10px] text-[#68758b]">
                <CalendarDays className="size-3.5 text-[#8693a7]" /><span>{formatDateTime(guest.registrationDate)}</span>
              </div>
            </div>
            {user?.role === "ADMIN" && (
              <Button variant="outline" size="sm" className="mt-5 w-full gap-1.5 text-[10px]" onClick={() => setFormOpen(true)}>
                <Pencil className="size-3.5" /> Edit Data
              </Button>
            )}
          </CardContent>
        </Card>

        <Card className="border-[#e5ebf4] shadow-[0_2px_8px_rgba(27,45,75,0.035)]">
          <CardHeader className="px-4 pb-2 pt-4">
            <CardTitle className="text-[13px] font-semibold text-[#25344d]">Informasi Utama</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-x-6 sm:grid-cols-2">
            {[
              ["Nama Lengkap", guest.fullName],
              ["Email", guest.email],
              ["No. Telepon", guest.phoneNumber || "—"],
              ["Institusi", guest.institution || "—"],
              ["Jabatan", guest.position || "—"],
              ["Kategori", guest.guestCategory || "General"],
              ["Sumber Registrasi", guest.registrationSource === "GOOGLE_FORM" ? "Google Form" : "Manual"],
              ["Tanggal Registrasi", formatDateTime(guest.registrationDate)],
            ].map(([label, value]) => (
              <div key={label} className="flex min-h-[48px] items-center justify-between gap-3 border-b border-[#eff2f7] py-2">
                <span className="text-[10px] text-[#8591a4]">{label}</span>
                <span className="max-w-[65%] break-words text-right text-[10px] font-medium text-[#2c3b54]">{value}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="grid gap-4">
          <Card className="border-[#e5ebf4] shadow-[0_2px_8px_rgba(27,45,75,0.035)]">
            <CardHeader className="px-4 pb-2 pt-4">
              <CardTitle className="text-[12px] font-semibold text-[#25344d]">Status Email</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center justify-between px-4 pb-4">
              <StatusPill status={guest.invitationStatus} />
              {guest.invitationStatus === "SMTP_ACCEPTED" && (
                <span className="text-[9px] text-[#8a95a6]">Diterima oleh SMTP</span>
              )}
            </CardContent>
          </Card>
          <Card className="border-[#e5ebf4] shadow-[0_2px_8px_rgba(27,45,75,0.035)]">
            <CardHeader className="px-4 pb-2 pt-4">
              <CardTitle className="text-[12px] font-semibold text-[#25344d]">Status Kehadiran</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center justify-between gap-2 px-4 pb-4">
              <StatusPill status={latestAttendance ? "CHECKED_IN" : "NOT_CHECKED_IN"} />
              {latestAttendance && (
                <span className="text-right text-[9px] leading-4 text-[#8490a2]">
                  {formatDateTime(latestAttendance.checkInTime)}
                  {latestCheckInBy?.fullName ? <><br />oleh {latestCheckInBy.fullName}</> : null}
                </span>
              )}
            </CardContent>
          </Card>
          <Card className="border-[#e5ebf4] shadow-[0_2px_8px_rgba(27,45,75,0.035)]">
            <CardHeader className="flex-row items-center justify-between space-y-0 px-4 pb-2 pt-4">
              <CardTitle className="text-[12px] font-semibold text-[#25344d]">QR Code</CardTitle>
              <QrCode className="size-4 text-[#718098]" />
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="flex items-center justify-between gap-3 rounded-md bg-[#f7f9fc] p-2.5">
                <div>
                  <p className="text-[10px] font-medium text-[#3d4c65]">{qrMetadata?.status === "ACTIVE" ? "QR aktif" : "QR belum diterbitkan"}</p>
                  <p className="mt-1 text-[9px] text-[#8a95a7]">
                    {qrMetadata?.issuedAt ? `Terbit ${formatDateTime(qrMetadata.issuedAt)}` : "Gunakan QR untuk check-in acara"}
                  </p>
                </div>
                {qrIssue?.imageDataUrl && (
                  <button type="button" onClick={downloadCsvQr} title="Download QR" className="rounded border border-[#dbe3ee] bg-white p-2 text-[#4c6388] hover:text-[#2563d9]">
                    <Download className="size-3.5" />
                  </button>
                )}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {user?.role === "ADMIN" && (
                  <>
                    <Button size="sm" onClick={() => void issueQr(false)} disabled={qrLoading} className="h-8 flex-1 gap-1.5 text-[9px]">
                      <QrCode className="size-3.5" /> {qrMetadata?.status === "ACTIVE" ? "QR Aktif" : "Generate QR"}
                    </Button>
                    {qrMetadata?.status === "ACTIVE" ? (
                      <>
                        <Button variant="outline" size="sm" onClick={() => void issueQr(true)} disabled={qrLoading} className="h-8 gap-1.5 text-[9px]">
                          <RefreshCw className="size-3" /> Regenerasi
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => void revokeQr()} className="h-8 border-rose-200 px-2 text-[9px] text-rose-600 hover:bg-rose-50">
                          Cabut
                        </Button>
                      </>
                    ) : null}
                  </>
                )}
                {qrIssue && (
                  <Button variant="outline" size="sm" onClick={() => setQrOpen(true)} className="h-8 gap-1.5 text-[9px]">
                    Lihat QR
                  </Button>
                )}
              </div>
              {qrMetadata?.status === "ACTIVE" && !qrIssue?.imageDataUrl && (
                <p className="mt-2 text-[9px] leading-4 text-[#8994a6]">
                  QR lama tidak dapat ditampilkan ulang. Regenerasi akan mencabut QR sebelumnya.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="mt-4 overflow-hidden border-[#e5ebf4] shadow-[0_2px_8px_rgba(27,45,75,0.035)]">
        <CardHeader className="px-4 py-3.5">
          <CardTitle className="text-[13px] font-semibold text-[#25344d]">Riwayat Kehadiran</CardTitle>
        </CardHeader>
        {attendance.length ? (
          <div className="divide-y divide-[#edf0f5]">
            {attendance.map((record) => {
              const eventName = typeof record.eventId === "object" ? record.eventId.eventName : selectedEventId;
              const checkedBy = userFrom(record.checkInBy);
              return (
                <div key={record._id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[10px]">
                  <div>
                    <p className="font-semibold text-[#35445d]">{eventName}</p>
                    <p className="mt-1 text-[#8390a3]">{formatDateTime(record.checkInTime)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusPill label={record.checkInMethod === "QR_CODE" ? "QR Code" : "Manual"} />
                    <span className="text-[#7b879a]">{checkedBy?.fullName ?? "Panitia"}</span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="px-4 pb-3 text-[10px] text-[#8490a2]">Belum ada riwayat check-in.</div>
        )}
      </Card>

      <GuestFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        eventId={guest.eventId || selectedEventId}
        guest={guest}
        onSaved={() => void load()}
      />
      <QrDialog issue={qrIssue} open={qrOpen} onOpenChange={setQrOpen} />
    </div>
  );
}
