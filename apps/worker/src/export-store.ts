import { Pool } from "pg";
import { generatedDeckSchema, type GeneratedDeck } from "@presentationrobot/shared";

export class ExportStore {
  private initPromise: Promise<void> | null = null;

  constructor(private readonly pool: Pool) {}

  async init(): Promise<void> {
    if (this.initPromise) {
      return this.initPromise;
    }
    this.initPromise = this.pool
      .query(`
      CREATE TABLE IF NOT EXISTS exports (
        id text PRIMARY KEY,
        generation_job_id text NOT NULL,
        user_id text NOT NULL,
        status text NOT NULL,
        file_name text,
        content_type text,
        file_data bytea,
        failure_reason text,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      );
    `)
      .then(() => undefined);
    return this.initPromise;
  }

  async getCompletedGenerationResult(generationJobId: string, userId: string): Promise<GeneratedDeck | null> {
    await this.init();
    const result = await this.pool.query(
      `
        SELECT result_payload
        FROM generation_jobs
        WHERE queue_job_id = $1 AND user_id = $2 AND status = 'completed'
        LIMIT 1
      `,
      [generationJobId, userId]
    );
    if (result.rows.length === 0) {
      return null;
    }
    const payload = result.rows[0]?.result_payload;
    if (!payload) {
      return null;
    }
    return generatedDeckSchema.parse(payload);
  }

  async markRunning(exportId: string): Promise<void> {
    await this.init();
    await this.pool.query(
      `
        UPDATE exports
        SET status = 'running', updated_at = now()
        WHERE id = $1
      `,
      [exportId]
    );
  }

  async markCompleted(exportId: string, fileName: string, fileData: Buffer): Promise<void> {
    await this.init();
    await this.pool.query(
      `
        UPDATE exports
        SET
          status = 'completed',
          file_name = $2,
          content_type = 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
          file_data = $3,
          failure_reason = NULL,
          updated_at = now()
        WHERE id = $1
      `,
      [exportId, fileName, fileData]
    );
  }

  async markFailed(exportId: string, reason: string): Promise<void> {
    await this.init();
    await this.pool.query(
      `
        UPDATE exports
        SET status = 'failed', failure_reason = $2, updated_at = now()
        WHERE id = $1
      `,
      [exportId, reason.slice(0, 2000)]
    );
  }
}
