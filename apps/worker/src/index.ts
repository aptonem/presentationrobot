import { Worker } from "bullmq";
import IORedis from "ioredis";
import { Pool } from "pg";
import { QUEUES, generationRequestSchema } from "@presentationrobot/shared";
import { z } from "zod";
import { workerEnv } from "./config.js";
import { generateDeck } from "./generation.js";
import { GenerationJobStore } from "./job-store.js";
import { ExportStore } from "./export-store.js";
import { renderDeckToPptxBuffer } from "./pptx.js";

const connection = new IORedis({
  host: workerEnv.REDIS_HOST,
  port: workerEnv.REDIS_PORT,
  maxRetriesPerRequest: null
});
const pool = new Pool({
  host: workerEnv.PGHOST,
  port: workerEnv.PGPORT,
  user: workerEnv.PGUSER,
  password: workerEnv.PGPASSWORD,
  database: workerEnv.PGDATABASE
});
const jobStore = new GenerationJobStore(pool);
const exportStore = new ExportStore(pool);

void jobStore.init();
void exportStore.init();

const generationWorker = new Worker(
  QUEUES.GENERATION,
  async (job) => {
    const queueJobId = String(job.id);
    await jobStore.markRunning(queueJobId);
    const payload = generationRequestSchema.parse(job.data);
    console.log("[worker] processing generation job", {
      id: job.id,
      topic: payload.topic,
      slideCount: payload.slideCount
    });
    try {
      const generatedDeck = await generateDeck(payload);
      await jobStore.markCompleted(queueJobId, generatedDeck);
      return generatedDeck;
    } catch (error) {
      const message = error instanceof Error ? error.message : "unknown worker error";
      await jobStore.markFailed(queueJobId, message);
      throw error;
    }
  },
  { connection }
);

const exportJobSchema = z.object({
  exportId: z.string().uuid(),
  generationJobId: z.string(),
  userId: z.string()
});

const exportWorker = new Worker(
  QUEUES.EXPORT,
  async (job) => {
    const payload = exportJobSchema.parse(job.data);
    await exportStore.markRunning(payload.exportId);
    try {
      const deck = await exportStore.getCompletedGenerationResult(payload.generationJobId, payload.userId);
      if (!deck) {
        throw new Error("Completed generation result not found");
      }
      const pptxBuffer = await renderDeckToPptxBuffer(deck);
      await exportStore.markCompleted(payload.exportId, `${payload.exportId}.pptx`, pptxBuffer);
      return { exportId: payload.exportId };
    } catch (error) {
      const message = error instanceof Error ? error.message : "unknown export error";
      await exportStore.markFailed(payload.exportId, message);
      throw error;
    }
  },
  { connection }
);

generationWorker.on("completed", (job, result) => {
  console.log("[worker] completed", { id: job.id, deckTitle: result?.deckTitle });
});

generationWorker.on("failed", (job, error) => {
  console.error("[worker] failed", { id: job?.id, error: error.message });
});

exportWorker.on("completed", (job) => {
  console.log("[worker] export completed", { id: job.id });
});

exportWorker.on("failed", (job, error) => {
  console.error("[worker] export failed", { id: job?.id, error: error.message });
});

console.log("[worker] listening queues", { queues: [QUEUES.GENERATION, QUEUES.EXPORT] });

const shutdownSignals = ["SIGINT", "SIGTERM"] as const;
for (const signal of shutdownSignals) {
  process.on(signal, () => {
    void (async () => {
      await generationWorker.close();
      await exportWorker.close();
      await connection.quit();
      await pool.end();
      process.exit(0);
    })();
  });
}
