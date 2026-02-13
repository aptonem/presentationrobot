import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import jwt from "@fastify/jwt";
import rateLimit from "@fastify/rate-limit";
import Fastify, { type FastifyInstance } from "fastify";
import { Queue } from "bullmq";
import IORedis from "ioredis";
import { authUserSchema, generationRequestSchema, QUEUES } from "@presentationrobot/shared";
import { env, getCorsOrigins } from "./config/env.js";
import { RefreshTokenStore } from "./auth/refresh-token-store.js";
import { ttlToMs } from "./auth/time.js";
const demoUser = authUserSchema.parse({
  id: "11111111-1111-4111-8111-111111111111",
  email: "demo@presentationrobot.dev",
  name: "Demo User"
});

type TokenPayload = {
  sub: string;
  email: string;
  name: string;
  type: "access" | "refresh";
};

type GenerationQueue = {
  add: (
    name: string,
    data: unknown,
    opts?: {
      attempts: number;
      removeOnComplete: number;
      backoff: {
        type: "exponential";
        delay: number;
      };
    }
  ) => Promise<{ id: string | number }>;
  getJob: (id: string) => Promise<{
    id: string | number;
    getState: () => Promise<string>;
    returnvalue?: unknown;
    failedReason?: string;
  } | null>;
  close: () => Promise<void>;
};

type BuildAppOptions = {
  generationQueue?: GenerationQueue;
};

export function buildApp(options: BuildAppOptions = {}): FastifyInstance {
  const refreshStore = new RefreshTokenStore();

  const redisConnection =
    options.generationQueue === undefined
      ? new IORedis({
          host: env.REDIS_HOST,
          port: env.REDIS_PORT,
          maxRetriesPerRequest: null
        })
      : null;
  const generationQueue: GenerationQueue =
    options.generationQueue ??
    new Queue(QUEUES.GENERATION, { connection: redisConnection as IORedis });

  const app = Fastify({
    logger: {
      level: env.LOG_LEVEL,
      transport: env.NODE_ENV === "development" ? { target: "pino-pretty" } : undefined
    }
  });

  void app.register(helmet);
  void app.register(cookie);
  void app.register(cors, {
    credentials: true,
    origin: getCorsOrigins(env.CORS_ORIGINS)
  });
  void app.register(rateLimit, {
    global: true,
    max: 100,
    timeWindow: "1 minute"
  });
  void app.register(jwt, {
    secret: env.JWT_ACCESS_SECRET,
    sign: {
      expiresIn: env.ACCESS_TOKEN_TTL
    }
  });

  app.get("/healthz", async () => ({ status: "ok" }));

  app.post("/api/v1/auth/login", async (request, reply) => {
    const accessPayload: TokenPayload = {
      sub: demoUser.id,
      email: demoUser.email,
      name: demoUser.name,
      type: "access"
    };
    const refreshPayload: TokenPayload = {
      ...accessPayload,
      type: "refresh"
    };

    const accessToken = await reply.jwtSign(accessPayload, {
      expiresIn: env.ACCESS_TOKEN_TTL
    });
    const refreshToken = await reply.jwtSign(refreshPayload, {
      secret: env.JWT_REFRESH_SECRET,
      expiresIn: env.REFRESH_TOKEN_TTL
    });
    refreshStore.store(refreshToken, demoUser.id, ttlToMs(env.REFRESH_TOKEN_TTL));

    reply.setCookie("refresh_token", refreshToken, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: env.NODE_ENV === "production"
    });

    return {
      accessToken,
      user: demoUser
    };
  });

  app.post("/api/v1/auth/refresh", async (request, reply) => {
    const refreshToken = request.cookies.refresh_token;
    if (!refreshToken) {
      return reply.status(401).send({ code: "missing_refresh_token" });
    }

    let payload: TokenPayload;
    try {
      payload = await app.jwt.verify<TokenPayload>(refreshToken, {
        secret: env.JWT_REFRESH_SECRET
      });
    } catch {
      return reply.status(401).send({ code: "invalid_refresh_token" });
    }

    if (payload.type !== "refresh") {
      return reply.status(401).send({ code: "invalid_refresh_type" });
    }

    if (!refreshStore.hasValid(refreshToken, payload.sub)) {
      return reply.status(401).send({ code: "refresh_token_revoked" });
    }

    const nextRefreshToken = await reply.jwtSign(
      { ...payload, type: "refresh" },
      { secret: env.JWT_REFRESH_SECRET, expiresIn: env.REFRESH_TOKEN_TTL }
    );
    const rotated = refreshStore.rotate(refreshToken, nextRefreshToken, payload.sub, ttlToMs(env.REFRESH_TOKEN_TTL));
    if (!rotated) {
      return reply.status(401).send({ code: "refresh_rotation_failed" });
    }

    const accessPayload: TokenPayload = {
      sub: payload.sub,
      email: payload.email,
      name: payload.name,
      type: "access"
    };
    const nextAccessToken = await reply.jwtSign(accessPayload, {
      expiresIn: env.ACCESS_TOKEN_TTL
    });
    reply.setCookie("refresh_token", nextRefreshToken, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: env.NODE_ENV === "production"
    });

    return { accessToken: nextAccessToken };
  });

  app.post("/api/v1/auth/logout", async (request, reply) => {
    const refreshToken = request.cookies.refresh_token;
    if (refreshToken) {
      refreshStore.revoke(refreshToken);
    }
    reply.clearCookie("refresh_token", {
      path: "/"
    });
    return reply.status(204).send();
  });

  app.get("/api/v1/me", async (request, reply) => {
    try {
      const payload = await request.jwtVerify<TokenPayload>();
      if (payload.type !== "access") {
        return reply.status(401).send({ code: "invalid_access_type" });
      }
      return {
        user: {
          id: payload.sub,
          email: payload.email,
          name: payload.name
        }
      };
    } catch {
      return reply.status(401).send({ code: "unauthorized" });
    }
  });

  app.post("/api/v1/generation/jobs", async (request, reply) => {
    let payload;
    try {
      await request.jwtVerify<TokenPayload>();
      payload = generationRequestSchema.parse(request.body);
    } catch {
      return reply.status(401).send({ code: "unauthorized_or_invalid_payload" });
    }

    const job = await generationQueue.add("generate-deck", payload, {
      attempts: 3,
      removeOnComplete: 100,
      backoff: {
        type: "exponential",
        delay: 1000
      }
    });

    return reply.status(202).send({
      jobId: job.id,
      status: "queued"
    });
  });

  app.get("/api/v1/generation/jobs/:jobId", async (request, reply) => {
    const { jobId } = request.params as { jobId: string };
    try {
      await request.jwtVerify<TokenPayload>();
    } catch {
      return reply.status(401).send({ code: "unauthorized" });
    }

    const job = await generationQueue.getJob(jobId);
    if (!job) {
      return reply.status(404).send({ code: "job_not_found" });
    }

    const state = await job.getState();
    return {
      jobId: job.id,
      state,
      result: state === "completed" ? job.returnvalue : undefined,
      failureReason: state === "failed" ? job.failedReason : undefined
    };
  });

  app.addHook("onClose", async () => {
    await generationQueue.close();
    if (redisConnection) {
      await redisConnection.quit();
    }
  });

  return app;
}
