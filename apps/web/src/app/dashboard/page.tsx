"use client";

import { useRouter } from "next/navigation";
import type { FormEvent, JSX } from "react";
import { useEffect, useMemo, useState } from "react";
import {
  createPptxExport,
  getExportDownloadUrl,
  getExportStatus,
  getGenerationJob,
  getMe,
  submitGenerationJob,
  type GenerationJobStatus
} from "../../lib/api";

const ACCESS_TOKEN_KEY = "pr_access_token";
const USER_NAME_KEY = "pr_user_name";

type FormState = {
  topic: string;
  audience: string;
  tone: string;
  language: string;
  slideCount: number;
};

const initialState: FormState = {
  topic: "AI destekli urun yol haritasi",
  audience: "Urun ve muhendislik ekipleri",
  tone: "profesyonel",
  language: "tr",
  slideCount: 10
};

export default function DashboardPage(): JSX.Element {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(initialState);
  const [accessToken, setAccessToken] = useState<string>("");
  const [name, setName] = useState<string>("");
  const [status, setStatus] = useState<string>("Ready");
  const [busy, setBusy] = useState(false);
  const [jobId, setJobId] = useState<string>("");
  const [result, setResult] = useState<GenerationJobStatus["result"] | null>(null);
  const [exportStatus, setExportStatus] = useState<string>("Idle");

  const canSubmit = useMemo(() => {
    return form.topic.trim().length >= 3 && form.audience.trim().length >= 2 && form.slideCount >= 3 && form.slideCount <= 30;
  }, [form]);

  useEffect(() => {
    const token = localStorage.getItem(ACCESS_TOKEN_KEY);
    const savedName = localStorage.getItem(USER_NAME_KEY);
    if (!token) {
      router.push("/login");
      return;
    }
    setAccessToken(token);
    if (savedName) {
      setName(savedName);
    }
    void getMe(token).catch(() => {
      localStorage.removeItem(ACCESS_TOKEN_KEY);
      localStorage.removeItem(USER_NAME_KEY);
      router.push("/login");
    });
  }, [router]);

  async function handleGenerate(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!accessToken || !canSubmit) {
      return;
    }

    try {
      setBusy(true);
      setStatus("Queueing generation job...");
      const result = await submitGenerationJob(accessToken, form);
      const nextJobId = String(result.jobId);
      setJobId(nextJobId);
      setResult(null);
      setStatus(`Job queued successfully: ${nextJobId}`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unexpected error");
    } finally {
      setBusy(false);
    }
  }

  function logout(): void {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(USER_NAME_KEY);
    router.push("/login");
  }

  async function handleExport(): Promise<void> {
    if (!accessToken || !jobId) {
      return;
    }
    try {
      setExportStatus("Queueing export...");
      const { exportId } = await createPptxExport(accessToken, jobId);
      setExportStatus(`Export queued: ${exportId}`);
      const interval = setInterval(() => {
        void getExportStatus(accessToken, exportId)
          .then((status) => {
            setExportStatus(`Export ${status.state}`);
            if (status.state === "completed") {
              clearInterval(interval);
              window.open(getExportDownloadUrl(exportId), "_blank");
            }
            if (status.state === "failed") {
              clearInterval(interval);
              setExportStatus(`Export failed: ${status.failureReason ?? "unknown"}`);
            }
          })
          .catch(() => {
            clearInterval(interval);
            setExportStatus("Failed to poll export status");
          });
      }, 2000);
    } catch (error) {
      setExportStatus(error instanceof Error ? error.message : "Export request failed");
    }
  }

  useEffect(() => {
    if (!accessToken || !jobId) {
      return;
    }
    let stopped = false;
    const interval = setInterval(() => {
      void getGenerationJob(accessToken, jobId)
        .then((job) => {
          if (stopped) {
            return;
          }
          setStatus(`Job ${job.state}`);
          if (job.state === "completed" && job.result) {
            setResult(job.result);
            clearInterval(interval);
          }
          if (job.state === "failed") {
            setStatus(`Job failed: ${job.failureReason ?? "unknown error"}`);
            clearInterval(interval);
          }
        })
        .catch(() => {
          if (!stopped) {
            setStatus("Failed to poll job status");
          }
        });
    }, 2000);
    return () => {
      stopped = true;
      clearInterval(interval);
    };
  }, [accessToken, jobId]);

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl px-6 py-10">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Presentation Generator</h1>
          <p className="mt-1 text-sm text-slate-400">Merhaba {name || "User"}, brief gir ve job queue'ya gonder.</p>
        </div>
        <button className="btn-secondary" onClick={logout}>
          Logout
        </button>
      </header>

      <section className="glass-card grid gap-6 p-6 lg:grid-cols-[1fr_320px]">
        <form className="space-y-4" onSubmit={handleGenerate}>
          <div>
            <label className="mb-1.5 block text-sm text-slate-300">Topic</label>
            <input
              className="input"
              value={form.topic}
              onChange={(event) => setForm((prev) => ({ ...prev, topic: event.target.value }))}
              placeholder="Sunum konusu"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm text-slate-300">Audience</label>
              <input
                className="input"
                value={form.audience}
                onChange={(event) => setForm((prev) => ({ ...prev, audience: event.target.value }))}
                placeholder="Hedef kitle"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm text-slate-300">Tone</label>
              <input
                className="input"
                value={form.tone}
                onChange={(event) => setForm((prev) => ({ ...prev, tone: event.target.value }))}
                placeholder="profesyonel, teknik..."
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm text-slate-300">Language</label>
              <input
                className="input"
                value={form.language}
                onChange={(event) => setForm((prev) => ({ ...prev, language: event.target.value }))}
                placeholder="tr / en"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm text-slate-300">Slide Count (3-30)</label>
              <input
                className="input"
                type="number"
                min={3}
                max={30}
                value={form.slideCount}
                onChange={(event) =>
                  setForm((prev) => ({
                    ...prev,
                    slideCount: Number(event.target.value)
                  }))
                }
              />
            </div>
          </div>

          <button className="btn-primary w-full sm:w-auto" type="submit" disabled={!canSubmit || busy}>
            {busy ? "Submitting..." : "Generate Presentation"}
          </button>
        </form>

        <aside className="rounded-xl border border-slate-700 bg-slate-900/60 p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-300">Job Status</h2>
          <p className="mt-3 rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-slate-200">{status}</p>
          {jobId ? <p className="mt-3 text-xs text-slate-400">Job ID: {jobId}</p> : null}
          {result ? (
            <>
              <button className="btn-primary mt-4 w-full" onClick={handleExport}>
                Export PPTX
              </button>
              <p className="mt-3 text-xs text-slate-400">{exportStatus}</p>
            </>
          ) : null}
        </aside>
      </section>

      {result ? (
        <section className="glass-card mt-6 p-6">
          <h2 className="text-xl font-semibold text-slate-100">{result.deckTitle}</h2>
          <p className="mt-2 text-sm text-slate-300">{result.summary}</p>
          <div className="mt-4 grid gap-3">
            {result.slides.map((slide, index) => (
              <article key={`${slide.title}-${index}`} className="rounded-xl border border-slate-700 bg-slate-900/60 p-4">
                <h3 className="text-sm font-semibold text-slate-100">
                  {index + 1}. {slide.title}
                </h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-300">
                  {slide.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
