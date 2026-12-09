"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  LoaderCircle,
  ScanLine,
  UserRound,
  XCircle,
} from "lucide-react";
import { BrowserMultiFormatReader, type IScannerControls } from "@zxing/browser";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { Guest } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

interface CheckInResult {
  guestCode: string;
  fullName: string;
  institution?: string;
  attendanceStatus: "CHECKED_IN";
  checkInTime: string;
}

export function CheckinScanner({ eventId, canManualCheckIn }: { eventId: string; canManualCheckIn: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [result, setResult] = useState<CheckInResult | null>(null);
  const [resultError, setResultError] = useState("");
  const [manualOpen, setManualOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [matches, setMatches] = useState<Guest[]>([]);
  const [selectedGuest, setSelectedGuest] = useState<Guest | null>(null);
  const [notes, setNotes] = useState("");
  const [manualLoading, setManualLoading] = useState(false);
  const [rawInput, setRawInput] = useState("");

  const stopCamera = useCallback(() => {
    controlsRef.current?.stop();
    controlsRef.current = null;
    setCameraActive(false);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const submitToken = useCallback(async (raw: string) => {
    if (!raw.trim() || !eventId || busy) return;
    setBusy(true);
    setResult(null);
    setResultError("");
    stopCamera();
    let token = raw.trim();
    try {
      if (/^https?:\/\//i.test(token)) {
        const url = new URL(token);
        token = url.searchParams.get("token") ?? "";
      }
      if (!token) throw new Error("QR tidak berisi token check-in yang valid.");
      const response = await api.post<CheckInResult>("/attendance/check-in", {
        eventId,
        token,
      });
      setResult(response);
      setRawInput("");
      toast.success("Check-in berhasil.");
    } catch (cause) {
      const message = cause instanceof ApiError && cause.code === "ALREADY_CHECKED_IN"
        ? "Peserta ini sudah melakukan check-in."
        : cause instanceof Error
          ? cause.message
          : "QR tidak dapat divalidasi.";
      setResultError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }, [eventId, busy, stopCamera]);

  const startCamera = async () => {
    setCameraError("");
    setResult(null);
    setResultError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Browser ini tidak mendukung kamera. Masukkan token QR secara manual.");
      return;
    }
    try {
      const reader = new BrowserMultiFormatReader();
      const controls = await reader.decodeFromVideoDevice(
        undefined,
        videoRef.current!,
        (decoded) => {
          if (decoded && !busy) {
            const text = decoded.getText();
            stopCamera();
            void submitToken(text);
          }
        },
      );
      controlsRef.current = controls;
      setCameraActive(true);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Izin kamera tidak tersedia.";
      setCameraError(message);
      setCameraActive(false);
    }
  };

  useEffect(() => {
    if (!manualOpen || !eventId) return;
    const timer = window.setTimeout(async () => {
      try {
        const response = await api.page<Guest>("/guests", {
          eventId,
          search: search.trim() || undefined,
          searchMode: "prefix",
          page: 1,
          limit: 6,
        });
        setMatches(response.items);
      } catch (cause) {
        toast.error(cause instanceof Error ? cause.message : "Gagal mencari peserta.");
      }
    }, 150);
    return () => window.clearTimeout(timer);
  }, [manualOpen, eventId, search]);

  const manualCheckIn = async () => {
    if (!selectedGuest || !eventId) return;
    setManualLoading(true);
    setResultError("");
    setResult(null);
    try {
      const response = await api.post<CheckInResult>("/attendance/manual", {
        eventId,
        guestId: selectedGuest._id,
        notes: notes.trim() || undefined,
      });
      setResult(response);
      setManualOpen(false);
      setSelectedGuest(null);
      setNotes("");
      toast.success("Check-in manual berhasil.");
    } catch (cause) {
      const message = cause instanceof ApiError && cause.code === "ALREADY_CHECKED_IN"
        ? "Peserta ini sudah melakukan check-in."
        : cause instanceof Error
          ? cause.message
          : "Check-in manual gagal.";
      setResultError(message);
      toast.error(message);
    } finally {
      setManualLoading(false);
    }
  };

  return (
    <>
      <div className="grid gap-4 xl:grid-cols-[1.4fr_0.85fr]">
        <Card className="overflow-hidden border-[#e5ebf4] shadow-[0_2px_8px_rgba(27,45,75,0.035)]">
          <CardHeader className="px-4 pb-2 pt-4">
            <CardTitle className="text-[13px] font-semibold text-[#25344d]">Pemindai QR Code</CardTitle>
            <p className="text-[10px] text-[#8792a4]">Pastikan QR terlihat jelas di area pemindaian.</p>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="relative flex min-h-[300px] items-center justify-center overflow-hidden rounded-lg bg-[#151e2f] sm:min-h-[350px]">
              <video
                ref={videoRef}
                className={`absolute inset-0 size-full object-cover ${cameraActive ? "block" : "hidden"}`}
                muted
                playsInline
                aria-label="Pratinjau kamera pemindai QR"
              />
              {cameraActive && (
                <div className="pointer-events-none absolute z-10 size-[210px] sm:size-[240px]">
                  <span className="camera-corner top-left" />
                  <span className="camera-corner top-right" />
                  <span className="camera-corner bottom-left" />
                  <span className="camera-corner bottom-right" />
                  <span className="absolute left-2 right-2 top-1/2 h-px animate-pulse bg-[#42d4b0]/80" />
                </div>
              )}
              {!cameraActive && (
                <div className="relative z-10 flex flex-col items-center px-5 text-center text-white">
                  <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-white/10">
                    <ScanLine className="size-8 text-white/85" strokeWidth={1.4} />
                  </div>
                  <p className="text-[12px] font-semibold">Arahkan QR Code ke kamera</p>
                  <p className="mt-1 text-[10px] text-white/55">Tekan tombol di bawah untuk memulai pemindaian.</p>
                  {cameraError && <p role="alert" className="mt-3 max-w-[330px] text-[10px] leading-5 text-amber-200">{cameraError}</p>}
                </div>
              )}
              {cameraActive && (
                <p className="absolute bottom-4 z-10 rounded-full bg-black/45 px-3 py-1.5 text-[10px] text-white">
                  Mencari QR Code...
                </p>
              )}
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              {!cameraActive ? (
                <Button onClick={() => void startCamera()} disabled={busy || !eventId} className="h-9 gap-2 text-[11px]">
                  <Camera className="size-4" /> Mulai Scan
                </Button>
              ) : (
                <Button variant="outline" onClick={stopCamera} className="h-9 gap-2 text-[11px]">
                  Hentikan Kamera
                </Button>
              )}
              {busy && <span className="flex items-center gap-1.5 text-[10px] text-[#77849a]"><LoaderCircle className="size-3.5 animate-spin" /> Memvalidasi...</span>}
            </div>
            <div className="mt-4 flex gap-2">
              <Input
                value={rawInput}
                onChange={(event) => setRawInput(event.target.value)}
                placeholder="Tempel token atau URL QR"
                aria-label="Token QR manual"
                className="h-9 text-[11px]"
                onKeyDown={(event) => {
                  if (event.key === "Enter") void submitToken(rawInput);
                }}
              />
              <Button variant="outline" size="sm" onClick={() => void submitToken(rawInput)} disabled={busy || !rawInput.trim()} className="h-9 px-3 text-[10px]">
                Validasi
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="grid content-start gap-4">
          <Card className="border-[#e5ebf4] shadow-[0_2px_8px_rgba(27,45,75,0.035)]">
            <CardHeader className="px-4 pb-2 pt-4">
              <CardTitle className="text-[13px] font-semibold text-[#25344d]">Informasi Peserta</CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              {result ? (
                <div className="flex items-center gap-3 rounded-md bg-[#f7f9fc] p-3">
                  <div className="flex size-10 items-center justify-center rounded-full bg-[#e6efff] text-[#3166c8]">
                    <UserRound className="size-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-semibold text-[#263650]">{result.fullName}</p>
                    <p className="mt-0.5 text-[10px] text-[#7d899d]">{result.institution || result.guestCode}</p>
                  </div>
                </div>
              ) : (
                <div className="flex min-h-[68px] items-center justify-center gap-2 rounded-md bg-[#f7f9fc] text-[10px] text-[#8994a6]">
                  <UserRound className="size-4" />
                  Informasi peserta muncul setelah QR tervalidasi.
                </div>
              )}
              {canManualCheckIn && (
                <Button variant="outline" size="sm" className="mt-3 h-8 w-full gap-2 text-[10px]" onClick={() => setManualOpen(true)}>
                  <UserRound className="size-3.5" /> Check-in Manual
                </Button>
              )}
            </CardContent>
          </Card>

          <Card className={`border shadow-[0_2px_8px_rgba(27,45,75,0.035)] ${result ? "border-[#bfeadd] bg-[#f0fbf7]" : resultError ? "border-[#f4cdd1] bg-[#fff7f7]" : "border-[#e5ebf4] bg-white"}`}>
            <CardContent className="p-4">
              {result ? (
                <div className="flex gap-3">
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[#20ad88]" />
                  <div>
                    <p className="text-[12px] font-semibold text-[#187c62]">Check-in Berhasil!</p>
                    <p className="mt-1 text-[11px] font-medium text-[#2c4b46]">{result.fullName}</p>
                    <p className="mt-1 text-[10px] text-[#64877f]">{formatDateTime(result.checkInTime)}</p>
                    <p className="mt-1 text-[9px] text-[#78948e]">{result.guestCode} · {result.institution || "Peserta"}</p>
                    <Button variant="outline" size="sm" onClick={() => { setResult(null); setResultError(""); }} className="mt-3 h-8 gap-1.5 border-[#c7e8dc] bg-white text-[10px] text-[#27846b]">
                      <ScanLine className="size-3.5" /> Scan Lagi
                    </Button>
                  </div>
                </div>
              ) : resultError ? (
                <div className="flex gap-3">
                  {resultError.includes("sudah melakukan") ? <AlertCircle className="mt-0.5 size-5 shrink-0 text-[#c88921]" /> : <XCircle className="mt-0.5 size-5 shrink-0 text-[#d65360]" />}
                  <div>
                    <p className="text-[12px] font-semibold text-[#b04750]">{resultError.includes("sudah melakukan") ? "Sudah Check-in" : "Check-in Gagal"}</p>
                    <p className="mt-1 text-[10px] leading-5 text-[#8b6268]">{resultError}</p>
                    <Button variant="outline" size="sm" onClick={() => { setResultError(""); setRawInput(""); }} className="mt-2 h-8 gap-1.5 text-[10px]">
                      <ScanLine className="size-3.5" /> Scan Lagi
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex min-h-[72px] items-center justify-center gap-2 text-[10px] text-[#8792a4]">
                  <CheckCircle2 className="size-4 text-[#bcc7d6]" />
                  Hasil check-in akan tampil di sini.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={manualOpen} onOpenChange={setManualOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="text-[16px]">Check-in Manual</DialogTitle>
            <DialogDescription className="text-[11px]">Cari dan pilih peserta, lalu catat check-in oleh panitia.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Input value={search} onChange={(event) => { setSearch(event.target.value); setSelectedGuest(null); }} placeholder="Cari nama, email, atau kode peserta..." className="h-9 text-[11px]" />
            <div className="max-h-[220px] overflow-y-auto rounded-md border border-[#e5ebf4]">
              {matches.length ? matches.map((guest) => (
                <button
                  type="button"
                  key={guest._id}
                  onClick={() => setSelectedGuest(guest)}
                  className={`flex w-full items-center justify-between border-b border-[#edf0f5] px-3 py-2.5 text-left last:border-0 ${selectedGuest?._id === guest._id ? "bg-[#edf3ff]" : "hover:bg-[#f8fafd]"}`}
                >
                  <span>
                    <span className="block text-[11px] font-medium text-[#2e3e58]">{guest.fullName}</span>
                    <span className="mt-0.5 block text-[9px] text-[#8994a6]">{guest.email} · {guest.guestCode}</span>
                  </span>
                  {selectedGuest?._id === guest._id && <CheckCircle2 className="size-4 text-[#2563d9]" />}
                </button>
              )) : <p className="px-3 py-6 text-center text-[10px] text-[#8994a6]">Tidak ada peserta yang cocok.</p>}
            </div>
            <Input value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Catatan (opsional)" className="h-9 text-[11px]" />
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setManualOpen(false)}>Batal</Button>
              <Button size="sm" disabled={!selectedGuest || manualLoading} onClick={() => void manualCheckIn()}>
                {manualLoading ? "Menyimpan..." : "Konfirmasi Check-in"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
