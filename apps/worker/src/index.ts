import { Worker } from "bullmq";
import IORedis from "ioredis";
import { QUEUES, generationRequestSchema } from "@presentationrobot/shared";
import { workerEnv } from "./config.js";
import { generateDeck } from "./generation.js";

const connection = new IORedis({
  host: workerEnv.REDIS_HOST,
  port: workerEnv.REDIS_PORT,
  maxRetriesPerRequest: null
});

const generationWorker = new Worker(
  QUEUES.GENERATION,
  async (job) => {
    const payload = generationRequestSchema.parse(job.data);
    console.log("[worker] processing generation job", {
      id: job.id,
      topic: payload.topic,
      slideCount: payload.slideCount
    });
    const generatedDeck = await generateDeck(payload);
    return generatedDeck;
  },
  { connection }
);

generationWorker.on("completed", (job, result) => {
  console.log("[worker] completed", { id: job.id, deckTitle: result?.deckTitle });
});

generationWorker.on("failed", (job, error) => {
  console.error("[worker] failed", { id: job?.id, error: error.message });
});

console.log("[worker] listening queue", { queue: QUEUES.GENERATION });
