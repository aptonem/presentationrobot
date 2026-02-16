import { Pool } from "pg";

export type PersistedExport = {
  id: string;
  generationJobId: string;
  userId: string;
  status: "queued" | "running" | "completed" | "failed";
  fileName: string | null;
  contentType: string | null;
  fileData: Buffer | null;
  failureReason: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ExportRepository = {
  init: () => Promise<void>;
  createQueuedExport: (input: { id: string; generationJobId: string; userId: string }) => Promise<void>;
  getByIdForUser: (id: string, userId: string) => Promise<PersistedExport | null>;
};

export class PostgresExportRepository implements ExportRepository {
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
    `);
    await this.pool.query(`
      CREATE INDEX IF NOT EXISTS idx_exports_user_id_created_at
      ON exports (user_id, created_at DESC);
    `);
  }

  async createQueuedExport(input: { id: string; generationJobId: string; userId: string }): Promise<void> {
    await this.init();
    await this.pool.query(
      `
        INSERT INTO exports (
          id, generation_job_id, user_id, status
        ) VALUES ($1, $2, $3, 'queued')
        ON CONFLICT (id) DO UPDATE SET
          generation_job_id = EXCLUDED.generation_job_id,
          user_id = EXCLUDED.user_id,
          status = 'queued',
          file_name = NULL,
          content_type = NULL,
          file_data = NULL,
          failure_reason = NULL,
          updated_at = now()
      `,
      [input.id, input.generationJobId, input.userId]
    );
  }

  async getByIdForUser(id: string, userId: string): Promise<PersistedExport | null> {
    await this.init();
    const result = await this.pool.query(
      `
        SELECT
          id,
          generation_job_id,
          user_id,
          status,
          file_name,
          content_type,
          file_data,
          failure_reason,
          created_at,
          updated_at
        FROM exports
        WHERE id = $1 AND user_id = $2
        LIMIT 1
      `,
      [id, userId]
    );
    if (result.rows.length === 0) {
      return null;
    }
    const row = result.rows[0];
    return {
      id: row.id as string,
      generationJobId: row.generation_job_id as string,
      userId: row.user_id as string,
      status: row.status as PersistedExport["status"],
      fileName: (row.file_name as string | null) ?? null,
      contentType: (row.content_type as string | null) ?? null,
      fileData: (row.file_data as Buffer | null) ?? null,
      failureReason: (row.failure_reason as string | null) ?? null,
      createdAt: new Date(row.created_at as string).toISOString(),
      updatedAt: new Date(row.updated_at as string).toISOString()
    };
  }
}
