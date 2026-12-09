"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type { CreateGuestInput, Guest } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface GuestFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  eventId: string;
  guest?: Guest | null;
  onSaved: () => void;
}

export function GuestFormDialog({
  open,
  onOpenChange,
  eventId,
  guest,
  onSaved,
}: GuestFormDialogProps) {
  const [values, setValues] = useState<CreateGuestInput>(() => ({
    eventId,
    fullName: guest?.fullName ?? "",
    email: guest?.email ?? "",
    phoneNumber: guest?.phoneNumber ?? "",
    institution: guest?.institution ?? "",
    position: guest?.position ?? "",
    guestCategory: guest?.guestCategory ?? "General",
  }));
  const [submitting, setSubmitting] = useState(false);

  const setField = (field: keyof CreateGuestInput, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      if (guest) {
        await api.patch(`/guests/${guest._id}`, {
          fullName: values.fullName,
          email: values.email,
          phoneNumber: values.phoneNumber,
          institution: values.institution,
          position: values.position,
          guestCategory: values.guestCategory,
        });
        toast.success("Data peserta berhasil diperbarui.");
      } else {
        await api.post("/guests", values);
        toast.success("Peserta dibuat dan undangan masuk antrean.");
      }
      onOpenChange(false);
      onSaved();
    } catch (error) {
      const message = error instanceof ApiError
        ? error.message
        : error instanceof Error
          ? error.message
          : "Gagal menyimpan peserta.";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="text-[17px] text-[#17243b]">
            {guest ? "Edit Data Peserta" : "Tambah Peserta"}
          </DialogTitle>
          <DialogDescription className="text-[11px]">
            {guest
              ? "Perbarui informasi peserta yang tersimpan."
              : "Peserta manual akan menerima QR dan undangan melalui antrean email."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-3 pt-1 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="guest-name" className="text-[11px]">Nama lengkap *</Label>
            <Input id="guest-name" value={values.fullName} onChange={(event) => setField("fullName", event.target.value)} minLength={2} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="guest-email" className="text-[11px]">Email *</Label>
            <Input id="guest-email" type="email" value={values.email} onChange={(event) => setField("email", event.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="guest-phone" className="text-[11px]">Nomor telepon</Label>
            <Input id="guest-phone" value={values.phoneNumber} onChange={(event) => setField("phoneNumber", event.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="guest-institution" className="text-[11px]">Institusi</Label>
            <Input id="guest-institution" value={values.institution} onChange={(event) => setField("institution", event.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="guest-position" className="text-[11px]">Jabatan</Label>
            <Input id="guest-position" value={values.position} onChange={(event) => setField("position", event.target.value)} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="guest-category" className="text-[11px]">Kategori</Label>
            <select
              id="guest-category"
              value={values.guestCategory}
              onChange={(event) => setField("guestCategory", event.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-[12px] outline-none focus:border-[#2563d9]"
            >
              {["General", "VIP", "Speaker", "Sponsor", "Media", "Partner"].map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" size="sm" disabled={submitting || !eventId} className="gap-2">
              {submitting && <LoaderCircle className="size-3.5 animate-spin" />}
              {guest ? "Simpan Perubahan" : "Tambah Peserta"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
