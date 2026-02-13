import OpenAI from "openai";
import { generatedDeckSchema, type GenerationRequest, type GeneratedDeck } from "@presentationrobot/shared";
import { workerEnv } from "./config.js";

const outlineResponseSchema = {
  type: "object",
  additionalProperties: false,
  required: ["deckTitle", "summary", "slideTitles"],
  properties: {
    deckTitle: { type: "string" },
    summary: { type: "string" },
    slideTitles: {
      type: "array",
      minItems: 3,
      maxItems: 30,
      items: { type: "string" }
    }
  }
} as const;

const deckResponseSchema = {
  type: "object",
  additionalProperties: false,
  required: ["deckTitle", "summary", "slides"],
  properties: {
    deckTitle: { type: "string" },
    summary: { type: "string" },
    slides: {
      type: "array",
      minItems: 3,
      maxItems: 30,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "bullets", "speakerNotes", "visualHint"],
        properties: {
          title: { type: "string" },
          bullets: {
            type: "array",
            minItems: 2,
            maxItems: 6,
            items: { type: "string" }
          },
          speakerNotes: { type: "string" },
          visualHint: { type: "string" }
        }
      }
    }
  }
} as const;

function getTextOutput(response: any): string {
  if (typeof response?.output_text === "string" && response.output_text.length > 0) {
    return response.output_text;
  }
  const content = response?.output?.[0]?.content;
  if (Array.isArray(content)) {
    const textNode = content.find((item: any) => item?.type === "output_text");
    if (textNode?.text) {
      return textNode.text as string;
    }
  }
  throw new Error("Model did not return output text");
}

function createFallbackDeck(payload: GenerationRequest): GeneratedDeck {
  const slides = Array.from({ length: payload.slideCount }).map((_, index) => ({
    title: `${index + 1}. ${payload.topic}`,
    bullets: [
      `${payload.audience} icin ana mesaj`,
      `${payload.tone} tonda anlatim`,
      `Uygulanabilir adim ${index + 1}`
    ],
    speakerNotes: `${payload.topic} konusunda ${payload.audience} icin net ve kisa bir anlatim kullan.`,
    visualHint: "simple chart with key metrics"
  }));

  return {
    deckTitle: payload.topic,
    summary: `${payload.audience} icin ${payload.tone} tonda olusturulan sunum taslagi.`,
    slides
  };
}

export async function generateDeck(payload: GenerationRequest): Promise<GeneratedDeck> {
  if (!workerEnv.OPENAI_API_KEY) {
    console.warn("[worker] OPENAI_API_KEY missing, using deterministic fallback deck");
    return createFallbackDeck(payload);
  }

  const client = new OpenAI({
    apiKey: workerEnv.OPENAI_API_KEY
  });

  const outlineResponse = await client.responses.create({
    model: workerEnv.OPENAI_MODEL_OUTLINE,
    input: [
      {
        role: "system",
        content:
          "You are a presentation planner. Return strict JSON only. Keep output concise and business-friendly."
      },
      {
        role: "user",
        content: `Create an outline for a presentation.
topic: ${payload.topic}
audience: ${payload.audience}
tone: ${payload.tone}
language: ${payload.language}
slide_count: ${payload.slideCount}`
      }
    ],
    text: {
      format: {
        type: "json_schema",
        name: "deck_outline",
        strict: true,
        schema: outlineResponseSchema
      }
    }
  });

  const outlineText = getTextOutput(outlineResponse);
  const outline = JSON.parse(outlineText) as {
    deckTitle: string;
    summary: string;
    slideTitles: string[];
  };

  const deckResponse = await client.responses.create({
    model: workerEnv.OPENAI_MODEL_SLIDES,
    input: [
      {
        role: "system",
        content:
          "You are a presentation writer. Return strict JSON only. Each slide must have 2-6 bullets, short notes, and a visual hint."
      },
      {
        role: "user",
        content: `Create full deck JSON using this outline.
deck_title: ${outline.deckTitle}
summary: ${outline.summary}
slide_titles: ${outline.slideTitles.join(" | ")}
language: ${payload.language}
tone: ${payload.tone}
audience: ${payload.audience}`
      }
    ],
    text: {
      format: {
        type: "json_schema",
        name: "deck_content",
        strict: true,
        schema: deckResponseSchema
      }
    }
  });

  const deckText = getTextOutput(deckResponse);
  const deckJson = JSON.parse(deckText);
  return generatedDeckSchema.parse(deckJson);
}
