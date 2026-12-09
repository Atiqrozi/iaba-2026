"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import type { User, UserRole } from "@/lib/types";
import { initials } from "@/lib/format";
import { EmptyState, ErrorState, LoadingState, StatusPill } from "@/components/data-ui";
import { PageHeading } from "@/components/page-heading";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

interface UserForm {
  username: string;
  email: string;
  fullName: string;
  password: string;
  role: UserRole;
}

const initialForm: UserForm = { username: "", email: "", fullName: "", password: "", role: "PANITIA" };

export default function UsersSettingsPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [form, setForm] = useState<UserForm>(initialForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setUsers(await api.get<User[]>("/users"));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Gagal memuat akun panitia.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const startCreate = () => {
    setEditing(null);
    setForm(initialForm);
    setOpen(true);
  };

  const startEdit = (user: User) => {
    setEditing(user);
    setForm({ username: user.username, email: user.email, fullName: user.fullName, password: "", role: user.role });
    setOpen(true);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        const payload = {
          username: form.username,
          fullName: form.fullName,
          role: form.role,
          ...(form.password ? { password: form.password } : {}),
        };
        await api.patch(`/users/${editing._id ?? editing.id}`, payload);
        toast.success("Akun panitia berhasil diperbarui.");
      } else {
        await api.post("/users", form);
        toast.success("Akun panitia berhasil dibuat.");
      }
      setOpen(false);
      await load();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Gagal menyimpan akun.");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (user: User, isActive: boolean) => {
    try {
      await api.patch(`/users/${user._id ?? user.id}/status`, { isActive });
      toast.success(isActive ? "Akun berhasil diaktifkan." : "Akun berhasil dinonaktifkan.");
      void load();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Gagal mengubah status akun.");
    }
  };

  return (
    <div>
      <PageHeading
        title="Akun Panitia"
        description="Kelola akses administrator dan panitia event."
        action={<Button size="sm" onClick={startCreate} className="h-8 gap-1.5 text-[10px]"><Plus className="size-3.5" /> Tambah Akun</Button>}
      />
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href="/settings/events" className="rounded-md border border-[#e2e8f1] bg-white px-3 py-2 text-[10px] font-medium text-[#68758b] hover:bg-[#f8fafd]">Acara</Link>
        <Link href="/settings/users" className="rounded-md bg-[#2563d9] px-3 py-2 text-[10px] font-semibold text-white">Akun Panitia</Link>
        <Link href="/settings/integrations" className="rounded-md border border-[#e2e8f1] bg-white px-3 py-2 text-[10px] font-medium text-[#68758b] hover:bg-[#f8fafd]">Integrasi Google Sheets</Link>
      </div>
      <Card className="overflow-hidden border-[#e5ebf4] shadow-[0_2px_8px_rgba(27,45,75,0.035)]">
        {loading ? <LoadingState label="Memuat akun..." /> : error ? <ErrorState message={error} onRetry={() => void load()} /> : users.length ? (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-[#f8fafd] hover:bg-[#f8fafd]">
                  <TableHead className="text-[10px]">Pengguna</TableHead>
                  <TableHead className="text-[10px]">Username</TableHead>
                  <TableHead className="text-[10px]">Email</TableHead>
                  <TableHead className="text-[10px]">Role</TableHead>
                  <TableHead className="text-[10px]">Status</TableHead>
                  <TableHead className="text-[10px]">Dibuat</TableHead>
                  <TableHead className="text-right text-[10px]">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user._id ?? user.id} className="text-[10px]">
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <Avatar className="size-8 bg-[#e7efff]">
                          <AvatarFallback className="bg-[#e7efff] text-[9px] font-semibold text-[#315fba]">{initials(user.fullName)}</AvatarFallback>
                        </Avatar>
                        <span className="font-semibold text-[#2c3b54]">{user.fullName}</span>
                      </div>
                    </TableCell>
                    <TableCell className="font-medium text-[#35445d]">{user.username}</TableCell>
                    <TableCell className="text-[#68758b]">{user.email}</TableCell>
                    <TableCell><StatusPill status={user.role} /></TableCell>
                    <TableCell><StatusPill label={user.isActive ? "Aktif" : "Nonaktif"} status={user.isActive ? "ONGOING" : "NOT_SENT"} /></TableCell>
                    <TableCell className="text-[#68758b]">{user.createdAt ? new Date(user.createdAt).toLocaleDateString("id-ID") : "—"}</TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-3">
                        <div className="flex items-center gap-2">
                          <Switch checked={user.isActive} onCheckedChange={(checked) => void toggleStatus(user, checked)} aria-label={`${user.isActive ? "Nonaktifkan" : "Aktifkan"} ${user.fullName}`} />
                          <span className="text-[9px] text-[#7b879a]">{user.isActive ? "Aktif" : "Nonaktif"}</span>
                        </div>
                        <button type="button" onClick={() => startEdit(user)} aria-label={`Edit ${user.fullName}`} className="rounded p-1.5 text-[#728097] hover:bg-[#edf3ff] hover:text-[#2563d9]">
                          <Pencil className="size-3.5" />
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : <EmptyState icon="users" title="Belum ada akun panitia" action={<Button size="sm" onClick={startCreate}>Tambah Akun</Button>} />}
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle className="text-[16px]">{editing ? "Edit Akun" : "Tambah Akun Panitia"}</DialogTitle>
            <DialogDescription className="text-[11px]">Atur identitas dan peran akun dalam sistem.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="user-username" className="text-[10px]">Username *</Label>
              <Input
                id="user-username"
                value={form.username}
                onChange={(event) => setForm({ ...form, username: event.target.value })}
                required
                minLength={3}
                maxLength={32}
                pattern="(?:[A-Za-z0-9._]|-)+"
                autoComplete="username"
                className="h-9 text-[11px]"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="user-name" className="text-[10px]">Nama lengkap *</Label>
              <Input id="user-name" value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} required className="h-9 text-[11px]" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="user-email" className="text-[10px]">Email *</Label>
              <Input id="user-email" type="email" disabled={Boolean(editing)} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required className="h-9 text-[11px]" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="user-role" className="text-[10px]">Role *</Label>
              <select id="user-role" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value as UserRole })} className="h-9 w-full rounded-md border border-input bg-background px-3 text-[11px]">
                <option value="PANITIA">Panitia</option><option value="ADMIN">Admin</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="user-password" className="text-[10px]">{editing ? "Password baru (opsional)" : "Password *"}</Label>
              <Input id="user-password" type="password" autoComplete="new-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required={!editing} minLength={8} className="h-9 text-[11px]" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>Batal</Button>
              <Button type="submit" size="sm" disabled={saving}>{saving ? "Menyimpan..." : "Simpan Akun"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
