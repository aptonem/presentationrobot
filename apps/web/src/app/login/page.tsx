"use client";

import { useRouter } from "next/navigation";
import type { JSX } from "react";
import { useState } from "react";
import { login } from "../../lib/api";

const ACCESS_TOKEN_KEY = "pr_access_token";
const USER_NAME_KEY = "pr_user_name";

export default function LoginPage(): JSX.Element {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin(): Promise<void> {
    try {
      setLoading(true);
      setError(null);
      const data = await login();
      localStorage.setItem(ACCESS_TOKEN_KEY, data.accessToken);
      localStorage.setItem(USER_NAME_KEY, data.user.name);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl items-center justify-center px-6 py-10">
      <section className="glass-card grid w-full max-w-5xl overflow-hidden lg:grid-cols-2">
        <div className="relative hidden bg-gradient-to-br from-brand-700/60 via-brand-600/35 to-purple-700/30 p-10 lg:flex lg:flex-col lg:justify-between">
          <div>
            <p className="inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-slate-100">
              Presentation Robot
            </p>
            <h1 className="mt-6 text-4xl font-bold leading-tight">
              Brief ver, AI sunumu hazirlasin.
            </h1>
            <p className="mt-4 max-w-md text-sm text-slate-100/80">
              Template destekli ve tamamen otomatik modlarla hizli deck olustur, revize et, export al.
            </p>
          </div>
          <p className="text-xs text-slate-200/80">Secure auth + queue-based generation pipeline + cloud-ready architecture</p>
        </div>

        <div className="p-8 sm:p-10">
          <h2 className="text-2xl font-bold text-slate-100">Hos geldin</h2>
          <p className="mt-2 text-sm text-slate-400">Demo hesapla giris yapip sunum olusturma akisina gec.</p>

          <div className="mt-8 space-y-4">
            <div className="rounded-xl border border-slate-700 bg-slate-900/70 px-4 py-3">
              <p className="text-xs uppercase tracking-wide text-slate-400">Demo account</p>
              <p className="mt-1 text-sm font-medium text-slate-100">demo@presentationrobot.dev</p>
            </div>

            <button className="btn-primary w-full" onClick={handleLogin} disabled={loading}>
              {loading ? "Signing in..." : "Login"}
            </button>

            {error ? <p className="text-sm text-rose-400">{error}</p> : null}
          </div>
        </div>
      </section>
    </main>
  );
}
