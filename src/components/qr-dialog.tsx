"use client";

import Image from "next/image";
import { Download } from "lucide-react";
import type { QrIssue } from "@/lib/types";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export function QrDialog({
  issue,
  open,
  onOpenChange,
}: {
  issue: QrIssue | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const download = () => {
    if (!issue?.imageDataUrl) return;
    const anchor = document.createElement("a");
    anchor.href = issue.imageDataUrl;
    anchor.download = `${issue.guest.guestCode}-qr.png`;
    anchor.click();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[620px]">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between pr-5 text-[16px] text-[#17243b]">
            QR Code Peserta
          </DialogTitle>
        </DialogHeader>
        {issue && (
          <div className="grid gap-5 pt-1 sm:grid-cols-[220px_1fr] sm:items-center">
            <div className="flex aspect-square items-center justify-center rounded-lg border border-[#e7ebf2] bg-white p-3">
              {issue.imageDataUrl ? (
                <Image
                  src={issue.imageDataUrl}
                  alt={`QR Code ${issue.guest.fullName}`}
                  width={400}
                  height={400}
                  unoptimized
                  className="size-full object-contain"
                />
              ) : (
                <div className="px-4 text-center text-[11px] leading-5 text-[#728097]">
                  QR aktif telah diterbitkan sebelumnya. Untuk keamanan, backend tidak mengirim ulang token atau gambar lama.
                </div>
              )}
            </div>
            <div>
              <p className="text-[16px] font-bold text-[#1b2a43]">{issue.guest.fullName}</p>
              <p className="mt-1 text-[11px] text-[#728097]">{issue.guest.institution || "Institusi belum diisi"}</p>
              <span className="mt-3 inline-flex rounded-full bg-[#edf3ff] px-2.5 py-1 text-[10px] font-semibold text-[#315fba]">
                {issue.guest.guestCategory || "General"}
              </span>
              <p className="mt-4 rounded-md bg-[#eef4ff] px-3 py-2.5 text-[10px] leading-5 text-[#526887]">
                Tunjukkan QR Code ini kepada panitia saat proses check-in di lokasi acara.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {issue.imageDataUrl && (
                  <Button size="sm" onClick={download} className="gap-2">
                    <Download className="size-3.5" />
                    Download QR Code
                  </Button>
                )}
                <Button size="sm" variant="outline" onClick={() => onOpenChange(false)}>
                  Tutup
                </Button>
              </div>
            </div>
          </div>
        )}
        {!issue && (
          <div className="py-12 text-center text-[12px] text-[#7c879a]">
            QR Code belum diterbitkan.
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
