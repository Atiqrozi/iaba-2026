"use client";

import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { Eye, EyeOff, LockKeyhole, ShieldCheck, UserRound } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";

function Skyline() {
  return (
    <svg viewBox="0 0 620 150" fill="none" className="login-skyline absolute bottom-0 left-0 w-full" aria-hidden="true">
      <path d="M0 139h620M16 139V92h25v47m-17-47V74h9v18m32 47V102h31v37m-20-37V85h10v17m31 37V69h20v70m-13-70V47h7v22m19 70V91h35v48m-24-48V73h13v18m36 47V58h25v81m-17-81V40h9v18m26 81v-31h39v31m-21-31V83h11v24m28 32V70h30v69m-19-69V50h9v20m29 69V91h42v48m-26-48V69h12v22m31 48V57h26v82m-16-82V34h9v23m21 82v-32h34v32m-19-32V88h11v26m28 25V75h25v64m-16-64V57h8v18m28 64v-34h32v34m-18-34V91h10v20m20 28V67h25v72m-15-72V46h8v21" stroke="currentColor" strokeWidth="1.2" />
      <path d="m6 116 21-25 21 25m489 7 28-35 29 35" stroke="currentColor" strokeWidth="1.1" />
    </svg>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { signIn } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await signIn(username.trim(), password);
      toast.success("Berhasil masuk.");
      const next = searchParams.get("next");
      router.replace(next?.startsWith("/") ? next : "/dashboard");
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Username atau password tidak sesuai.";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[minmax(360px,0.92fr)_1.08fr]">
      <section className="relative hidden min-h-screen overflow-hidden bg-[#102344] lg:flex lg:items-center lg:justify-center">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_55%_20%,rgba(81,135,210,0.45),transparent_38%),radial-gradient(ellipse_at_20%_90%,rgba(14,48,98,0.9),transparent_45%),linear-gradient(140deg,#183d70_0%,#102344_48%,#07142c_100%)]" />
        <div className="absolute inset-0 opacity-30 [background-image:linear-gradient(120deg,transparent_0%,rgba(255,255,255,0.08)_50%,transparent_51%),radial-gradient(circle_at_22%_28%,white_0.7px,transparent_1px)] [background-size:100%_100%,18px_18px]" />
        <div className="absolute inset-x-0 bottom-0 h-[38%] bg-gradient-to-t from-[#07142c]/80 to-transparent" />
        <div className="relative z-10 flex max-w-[380px] flex-col items-center px-8 text-center">
          <div className="mb-5 flex size-[76px] items-center justify-center rounded-full border border-white/30 bg-white p-2 shadow-[0_8px_24px_rgba(0,0,0,0.25)]">
            <Image src="/Logo%20IABA.jpeg" alt="Logo IABA" width={72} height={72} className="size-full rounded-full object-cover" priority />
          </div>
          <p className="text-[20px] font-bold leading-tight tracking-wide text-white">Road To IABA</p>
          <p className="mt-1 text-[15px] font-semibold text-[#f3f6fc]">East Java Chapter</p>
          <p className="mt-3 text-[11px] tracking-wide text-slate-200">Together for a Stronger Impact</p>
          <div className="mt-7 flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.23em] text-[#d7b867]">
            <ShieldCheck className="size-3.5" />
            Guest & attendance management
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0">
          <Skyline />
        </div>
        <div className="absolute bottom-5 left-0 right-0 text-center text-[9px] tracking-wide text-white/40">
          ROAD TO IABA EAST JAVA CHAPTER
        </div>
      </section>

      <section className="relative flex min-h-screen items-center justify-center overflow-hidden px-6 py-10 sm:px-12 lg:px-16">
        <div className="absolute left-6 top-6 flex items-center gap-2 lg:hidden">
          <Image src="/Logo%20IABA.jpeg" alt="Logo IABA" width={36} height={36} className="size-9 rounded-full object-cover" />
          <span className="text-[11px] font-semibold text-[#1f2e47]">Road To IABA East Java</span>
        </div>
        <div className="relative z-10 w-full max-w-[390px]">
          <div className="mb-7">
            <h1 className="text-[25px] font-bold tracking-[-0.03em] text-[#17243b]">Welcome Back</h1>
            <p className="mt-1.5 text-[12px] text-[#7c879a]">Silakan masuk untuk melanjutkan</p>
          </div>
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label htmlFor="username" className="mb-1.5 block text-[11px] font-medium text-[#65728a]">Username</label>
              <div className="relative">
                <UserRound className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8793a7]" />
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  required
                  autoComplete="username"
                  minLength={3}
                  maxLength={32}
                  pattern="(?:[A-Za-z0-9._]|-)+"
                  placeholder="Masukkan username"
                  className="h-10 w-full rounded-md border border-[#dfe5ee] bg-white pl-9 pr-3 text-[12px] text-[#26354e] outline-none transition placeholder:text-[#a7b0be] focus:border-[#2563d9] focus:ring-2 focus:ring-[#2563d9]/10"
                />
              </div>
            </div>
            <div>
              <label htmlFor="password" className="mb-1.5 block text-[11px] font-medium text-[#65728a]">Password</label>
              <div className="relative">
                <LockKeyhole className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8793a7]" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="Masukkan password"
                  className="h-10 w-full rounded-md border border-[#dfe5ee] bg-white pl-9 pr-10 text-[12px] text-[#26354e] outline-none transition placeholder:text-[#a7b0be] focus:border-[#2563d9] focus:ring-2 focus:ring-[#2563d9]/10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#8793a7] hover:text-[#26354e]"
                  aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>
            {error && <p role="alert" className="rounded-md bg-rose-50 px-3 py-2 text-[11px] leading-5 text-rose-700">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="flex h-10 w-full items-center justify-center rounded-md bg-[#2563d9] text-[12px] font-semibold text-white transition hover:bg-[#1e55bd] disabled:cursor-wait disabled:opacity-70"
            >
              {loading ? "Memeriksa..." : "Login"}
            </button>
          </form>
          <div className="my-5 flex items-center gap-3 text-[10px] text-[#9ba5b4]">
            <span className="h-px flex-1 bg-[#e7ebf2]" />
            atau
            <span className="h-px flex-1 bg-[#e7ebf2]" />
          </div>
          <p className="text-center text-[10px] leading-5 text-[#8b96a8]">
            Gunakan akun panitia yang telah terdaftar untuk melanjutkan.
          </p>
        </div>
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 hidden h-[110px] lg:block">
          <svg viewBox="0 0 720 130" fill="none" className="h-full w-full text-[#dce5f2] opacity-60" aria-hidden="true">
            <path d="M0 119h720M15 119V74h30v45m-19-45V55h9v19m37 45V82h38v37m-25-37V64h12v18m43 55V48h22v71m-15-71V28h8v20m28 71V70h40v49m-27-49V50h13v20m36 69V40h30v79m-21-79V20h11v20m29 79V72h41v47m-25-47V51h12v21m40 47V49h26v70m-17-70V29h9v20m28 70V76h46v43m-31-43V55h15v21m40 43V35h29v84m-18-84V15h10v20m28 84V72h38v47m-25-47V52h12v20m37 47V50h24v69m-16-69V29h8v21m29 69V74h43v45m-29-45V53h14v21" stroke="currentColor" strokeWidth="1.15"/>
            <path d="m3 116 27-32 28 32m584 0 31-37 34 37" stroke="currentColor" strokeWidth="1.2"/>
          </svg>
        </div>
      </section>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <LoginForm />
    </Suspense>
  );
}
