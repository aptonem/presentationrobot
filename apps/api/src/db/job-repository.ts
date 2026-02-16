import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import type { GenerationRequest, GeneratedDeck } from "@presentationrobot/shared";

export type PersistedGenerationJob = {
  id: string;
  queueJobId: string;
  userId: string;
  status: "queued" | "running" | "completed" | "failed";
  requestPayload: GenerationRequest;
  resultPayload: GeneratedDeck | null;
  failureReason: string | null;
  createdAt: string;
  updatedAt: string;
};

export type JobRepository = {
  init: () => Promise<void>;
  createQueuedJob: (input: { queueJobId: string; userId: string; requestPayload: GenerationRequest }) => Promise<void>;
  getByQueueJobIdForUser: (queueJobId: string, userId: string) => Promise<PersistedGenerationJob | null>;
};

export class PostgresJobRepository implements JobRepository {
  private initPromise: Promise<void> | null = null;

  constructor(private readonly pool: Pool) {}

  async init(): Promise<void> {
    if (this.initPromise) {
      return this.initPromise;
    }
    this.initPromise = this.runInit();
    return this.initPromise;
  }

  private async runInit(): Promise<void> {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS generation_jobs (
        id text PRIMARY KEY,
        queue_job_id text UNIQUE NOT NULL,
        user_id text NOT NULL,
        status text NOT NULL,
        request_payload jsonb NOT NULL,
        result_payload jsonb,
        failure_reason text,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      );
    `);
    await this.pool.query(`
      CREATE INDEX IF NOT EXISTS idx_generation_jobs_user_id_created_at
      ON generation_jobs (user_id, created_at DESC);
    `);
  }

  async createQueuedJob(input: { queueJobId: string; userId: string; requestPayload: GenerationRequest }): Promise<void> {
    await this.init();
    await this.pool.query(
      `
        INSERT INTO generation_jobs (
          id, queue_job_id, user_id, status, request_payload
        ) VALUES ($1, $2, $3, 'queued', $4::jsonb)
        ON CONFLICT (queue_job_id) DO UPDATE SET
          user_id = EXCLUDED.user_id,
          status = 'queued',
          request_payload = EXCLUDED.request_payload,
          result_payload = NULL,
          failure_reason = NULL,
          updated_at = now()
      `,
      [randomUUID(), input.queueJobId, input.userId, JSON.stringify(input.requestPayload)]
    );
  }

  async getByQueueJobIdForUser(queueJobId: string, userId: string): Promise<PersistedGenerationJob | null> {
    await this.init();
    const result = await this.pool.query(
      `
        SELECT
          id,
          queue_job_id,
          user_id,
          status,
          request_payload,
          result_payload,
          failure_reason,
          created_at,
          updated_at
        FROM generation_jobs
        WHERE queue_job_id = $1 AND user_id = $2
        LIMIT 1
      `,
      [queueJobId, userId]
    );
    if (result.rows.length === 0) {
      return null;
    }
    const row = result.rows[0];
    return {
      id: row.id as string,
      queueJobId: row.queue_job_id as string,
      userId: row.user_id as string,
      status: row.status as PersistedGenerationJob["status"],
      requestPayload: row.request_payload as GenerationRequest,
      resultPayload: (row.result_payload as GeneratedDeck | null) ?? null,
      failureReason: (row.failure_reason as string | null) ?? null,
      createdAt: new Date(row.created_at as string).toISOString(),
      updatedAt: new Date(row.updated_at as string).toISOString()
    };
  }
}
