"use client";

import { useState, type FormEvent } from "react";
import { KeyRound, ShieldCheck, UserRound } from "lucide-react";
import { toast } from "sonner";
import { api, clearTokens } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { PageHeading } from "@/components/page-heading";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ProfilePage() {
  const { user } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [saving, setSaving] = useState(false);

  const changePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (newPassword !== confirmation) {
      toast.error("Konfirmasi password baru tidak sama.");
      return;
    }
    setSaving(true);
    try {
      await api.patch("/auth/change-password", { currentPassword, newPassword });
      toast.success("Password berhasil diubah. Silakan masuk kembali.");
      clearTokens();
      window.location.replace("/login");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Gagal mengubah password.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeading title="Profil & Keamanan" description="Informasi akun dan pengaturan keamanan." />
      <div className="grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
        <Card className="border-[#e5ebf4] shadow-[0_2px_8px_rgba(27,45,75,0.035)]">
          <CardContent className="flex flex-col items-center px-5 py-7 text-center">
            <Avatar className="size-[76px] bg-[#e7efff]">
              <AvatarFallback className="bg-[#e7efff] text-[#315fba]"><UserRound className="size-8" /></AvatarFallback>
            </Avatar>
            <h2 className="mt-3 text-[15px] font-bold text-[#25344d]">{user?.fullName}</h2>
            <p className="mt-1 text-[11px] text-[#7c879a]">{user?.email}</p>
            <span className="mt-3 rounded-full bg-[#edf3ff] px-3 py-1 text-[9px] font-semibold text-[#315fba]">{user?.role}</span>
            <div className="mt-5 grid w-full gap-2 rounded-md bg-[#f7f9fc] p-3 text-left">
              <div className="flex items-center gap-2 text-[10px] text-[#6f7d93]">
                <ShieldCheck className="size-3.5 text-[#1fae8a]" />
                Status akun: {user?.isActive ? "Aktif" : "Nonaktif"}
              </div>
              <p className="text-[9px] leading-4 text-[#8994a6]">Perubahan role dan status akun hanya dapat dilakukan oleh Admin.</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-[#e5ebf4] shadow-[0_2px_8px_rgba(27,45,75,0.035)]">
          <CardHeader className="px-4 pb-2 pt-4">
            <CardTitle className="flex items-center gap-2 text-[13px] text-[#25344d]">
              <KeyRound className="size-4 text-[#5674ac]" /> Ubah Password
            </CardTitle>
            <p className="text-[10px] text-[#8792a4]">Setelah berhasil, Anda akan diminta untuk masuk kembali.</p>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <form onSubmit={changePassword} className="max-w-[440px] space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="current-password" className="text-[10px]">Password saat ini *</Label>
                <Input id="current-password" type="password" autoComplete="current-password" required value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} className="h-9 text-[11px]" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-password" className="text-[10px]">Password baru *</Label>
                <Input id="new-password" type="password" autoComplete="new-password" minLength={8} required value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className="h-9 text-[11px]" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirm-password" className="text-[10px]">Konfirmasi password baru *</Label>
                <Input id="confirm-password" type="password" autoComplete="new-password" minLength={8} required value={confirmation} onChange={(event) => setConfirmation(event.target.value)} className="h-9 text-[11px]" />
              </div>
              <Button type="submit" disabled={saving} size="sm" className="h-8">
                {saving ? "Menyimpan..." : "Simpan Password"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
