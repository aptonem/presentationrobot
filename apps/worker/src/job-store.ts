import { Pool } from "pg";
import type { GeneratedDeck } from "@presentationrobot/shared";

export class GenerationJobStore {
  private initPromise: Promise<void> | null = null;

  constructor(private readonly pool: Pool) {}

  async init(): Promise<void> {
    if (this.initPromise) {
      return this.initPromise;
    }
    this.initPromise = this.pool
      .query(`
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
    `)
      .then(() => undefined);
    return this.initPromise;
  }

  async markRunning(queueJobId: string): Promise<void> {
    await this.init();
    await this.pool.query(
      `
        UPDATE generation_jobs
        SET status = 'running', updated_at = now()
        WHERE queue_job_id = $1
      `,
      [queueJobId]
    );
  }

  async markCompleted(queueJobId: string, resultPayload: GeneratedDeck): Promise<void> {
    await this.init();
    await this.pool.query(
      `
        UPDATE generation_jobs
        SET status = 'completed', result_payload = $2::jsonb, failure_reason = NULL, updated_at = now()
        WHERE queue_job_id = $1
      `,
      [queueJobId, JSON.stringify(resultPayload)]
    );
  }

  async markFailed(queueJobId: string, reason: string): Promise<void> {
    await this.init();
    await this.pool.query(
      `
        UPDATE generation_jobs
        SET status = 'failed', failure_reason = $2, updated_at = now()
        WHERE queue_job_id = $1
      `,
      [queueJobId, reason.slice(0, 2000)]
    );
  }
}
