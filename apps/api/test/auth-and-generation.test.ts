import assert from "node:assert/strict";
import test from "node:test";

process.env.NODE_ENV = "test";
process.env.PORT = "3001";
process.env.HOST = "127.0.0.1";
process.env.LOG_LEVEL = "silent";
process.env.CORS_ORIGINS = "http://localhost:3000";
process.env.REDIS_HOST = "127.0.0.1";
process.env.REDIS_PORT = "6379";
process.env.JWT_ACCESS_SECRET = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
process.env.JWT_REFRESH_SECRET = "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";
process.env.ACCESS_TOKEN_TTL = "15m";
process.env.REFRESH_TOKEN_TTL = "7d";

type QueuedJob = {
  id: string;
  name: string;
  data: unknown;
};

type PersistedJob = {
  queueJobId: string;
  userId: string;
  status: "queued" | "running" | "completed" | "failed";
  resultPayload: unknown | null;
  failureReason: string | null;
};

type PersistedExport = {
  id: string;
  userId: string;
  status: "queued" | "running" | "completed" | "failed";
  failureReason: string | null;
  fileData: Buffer | null;
  fileName: string | null;
  contentType: string | null;
};

class MockQueue {
  public readonly jobs: QueuedJob[] = [];

  async add(name: string, data: unknown, opts?: { jobId?: string }): Promise<{ id: string }> {
    const id = opts?.jobId ?? `job-${this.jobs.length + 1}`;
    this.jobs.push({ id, name, data });
    return { id };
  }

  async close(): Promise<void> {}
}

class MockExportQueue {
  public readonly jobs: Array<{ id: string; name: string; data: unknown }> = [];

  async add(name: string, data: unknown, opts?: { jobId?: string }): Promise<{ id: string }> {
    const id = opts?.jobId ?? `export-${this.jobs.length + 1}`;
    this.jobs.push({ id, name, data });
    return { id };
  }

  async close(): Promise<void> {}
}

class MockJobRepository {
  private readonly byJobId = new Map<string, PersistedJob>();

  async init(): Promise<void> {}

  async createQueuedJob(input: { queueJobId: string; userId: string }): Promise<void> {
    this.byJobId.set(input.queueJobId, {
      queueJobId: input.queueJobId,
      userId: input.userId,
      status: "queued",
      resultPayload: null,
      failureReason: null
    });
  }

  markCompleted(queueJobId: string): void {
    const item = this.byJobId.get(queueJobId);
    if (item) {
      item.status = "completed";
      item.resultPayload = {
        deckTitle: "Ready Deck",
        summary: "ready",
        slides: []
      };
    }
  }

  async getByQueueJobIdForUser(queueJobId: string, userId: string): Promise<PersistedJob | null> {
    const item = this.byJobId.get(queueJobId);
    if (!item || item.userId !== userId) {
      return null;
    }
    return item;
  }
}

class MockExportRepository {
  private readonly byId = new Map<string, PersistedExport>();

  async init(): Promise<void> {}

  async createQueuedExport(input: { id: string; userId: string }): Promise<void> {
    this.byId.set(input.id, {
      id: input.id,
      userId: input.userId,
      status: "queued",
      failureReason: null,
      fileData: null,
      fileName: null,
      contentType: null
    });
  }

  async getByIdForUser(id: string, userId: string): Promise<PersistedExport | null> {
    const item = this.byId.get(id);
    if (!item || item.userId !== userId) {
      return null;
    }
    return item;
  }
}

async function createApp() {
  const queue = new MockQueue();
  const exportQueue = new MockExportQueue();
  const repo = new MockJobRepository();
  const exportRepo = new MockExportRepository();
  const mod = await import("../src/app.ts");
  const app = mod.buildApp({
    generationQueue: queue as any,
    exportQueue: exportQueue as any,
    jobRepository: repo as any,
    exportRepository: exportRepo as any
  });
  return { app, queue, repo, exportQueue };
}

test("login returns access token and sets refresh cookie", async () => {
  const { app } = await createApp();
  const response = await app.inject({
    method: "POST",
    path: "/api/v1/auth/login"
  });
  assert.equal(response.statusCode, 200);

  const body = response.json();
  assert.equal(typeof body.accessToken, "string");
  assert.equal(body.user.email, "demo@presentationrobot.dev");

  const cookies = response.cookies;
  assert.equal(cookies.length > 0, true);
  assert.equal(cookies[0]?.name, "refresh_token");
  await app.close();
});

test("me endpoint denies unauthorized request", async () => {
  const { app } = await createApp();
  const response = await app.inject({
    method: "GET",
    path: "/api/v1/me"
  });
  assert.equal(response.statusCode, 401);
  await app.close();
});

test("refresh endpoint rotates refresh cookie", async () => {
  const { app } = await createApp();

  const login = await app.inject({
    method: "POST",
    path: "/api/v1/auth/login"
  });
  const refreshCookie = login.cookies.find((cookie) => cookie.name === "refresh_token");
  assert.ok(refreshCookie?.value);

  const refresh = await app.inject({
    method: "POST",
    path: "/api/v1/auth/refresh",
    cookies: {
      refresh_token: refreshCookie.value
    }
  });
  assert.equal(refresh.statusCode, 200);
  assert.equal(typeof refresh.json().accessToken, "string");

  const nextCookie = refresh.cookies.find((cookie) => cookie.name === "refresh_token");
  assert.ok(nextCookie?.value);
  assert.notEqual(nextCookie?.value, refreshCookie.value);
  await app.close();
});

test("generation jobs endpoint queues request for authorized user", async () => {
  const { app, queue } = await createApp();
  const login = await app.inject({
    method: "POST",
    path: "/api/v1/auth/login"
  });
  const accessToken = login.json().accessToken as string;

  const response = await app.inject({
    method: "POST",
    path: "/api/v1/generation/jobs",
    headers: {
      authorization: `Bearer ${accessToken}`
    },
    payload: {
      topic: "AI in Product Teams",
      audience: "Product managers",
      tone: "professional",
      language: "en",
      slideCount: 10
    }
  });

  assert.equal(response.statusCode, 202);
  assert.equal(queue.jobs.length, 1);
  assert.equal(queue.jobs[0]?.name, "generate-deck");
  await app.close();
});

test("generation job status endpoint returns state for authorized user", async () => {
  const { app } = await createApp();
  const login = await app.inject({
    method: "POST",
    path: "/api/v1/auth/login"
  });
  const accessToken = login.json().accessToken as string;

  const queued = await app.inject({
    method: "POST",
    path: "/api/v1/generation/jobs",
    headers: {
      authorization: `Bearer ${accessToken}`
    },
    payload: {
      topic: "AI in Product Teams",
      audience: "Product managers",
      tone: "professional",
      language: "en",
      slideCount: 10
    }
  });
  const queuedJobId = String(queued.json().jobId);

  const response = await app.inject({
    method: "GET",
    path: `/api/v1/generation/jobs/${queuedJobId}`,
    headers: {
      authorization: `Bearer ${accessToken}`
    }
  });

  assert.equal(response.statusCode, 200);
  assert.equal(response.json().state, "queued");
  await app.close();
});

test("export endpoint queues pptx export for completed generation", async () => {
  const { app, repo, exportQueue } = await createApp();
  const login = await app.inject({
    method: "POST",
    path: "/api/v1/auth/login"
  });
  const accessToken = login.json().accessToken as string;

  const queued = await app.inject({
    method: "POST",
    path: "/api/v1/generation/jobs",
    headers: {
      authorization: `Bearer ${accessToken}`
    },
    payload: {
      topic: "AI in Product Teams",
      audience: "Product managers",
      tone: "professional",
      language: "en",
      slideCount: 10
    }
  });
  const queuedJobId = String(queued.json().jobId);
  repo.markCompleted(queuedJobId);

  const response = await app.inject({
    method: "POST",
    path: "/api/v1/exports/pptx",
    headers: {
      authorization: `Bearer ${accessToken}`
    },
    payload: {
      generationJobId: queuedJobId
    }
  });

  assert.equal(response.statusCode, 202);
  assert.equal(exportQueue.jobs.length, 1);
  assert.equal(exportQueue.jobs[0]?.name, "export-pptx");
  await app.close();
});
