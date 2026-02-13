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

class MockQueue {
  public readonly jobs: QueuedJob[] = [];

  async add(name: string, data: unknown): Promise<{ id: string }> {
    const id = `job-${this.jobs.length + 1}`;
    this.jobs.push({ id, name, data });
    return { id };
  }

  async getJob(id: string): Promise<{ id: string; getState: () => Promise<string>; returnvalue?: unknown } | null> {
    const found = this.jobs.find((job) => job.id === id);
    if (!found) {
      return null;
    }
    return {
      id: found.id,
      getState: async () => "completed",
      returnvalue: {
        deckTitle: "Mock Deck",
        summary: "Mock summary",
        slides: []
      }
    };
  }

  async close(): Promise<void> {}
}

async function createApp() {
  const queue = new MockQueue();
  const mod = await import("../src/app.ts");
  const app = mod.buildApp({ generationQueue: queue });
  return { app, queue };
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
  const { app, queue } = await createApp();
  const login = await app.inject({
    method: "POST",
    path: "/api/v1/auth/login"
  });
  const accessToken = login.json().accessToken as string;

  const queued = await queue.add("generate-deck", {});
  const response = await app.inject({
    method: "GET",
    path: `/api/v1/generation/jobs/${queued.id}`,
    headers: {
      authorization: `Bearer ${accessToken}`
    }
  });

  assert.equal(response.statusCode, 200);
  assert.equal(response.json().state, "completed");
  await app.close();
});
