# AI Prompts and Generation Pipeline

## 1) Pipeline Overview

Amaç: LLM'den deterministic, validatable ve render edilebilir cikti almak.

Pipeline:

1. Brief normalization
2. Outline generation
3. Slide content generation
4. QA and constraint pass
5. Template mapping
6. Export rendering

## 2) Output Contract (JSON First)

Tum model ciktilari strict schema'ya uymali. Ornek:

```json
{
  "deck_title": "string",
  "audience": "string",
  "language": "tr",
  "slides": [
    {
      "type": "title|content|quote|chart|closing",
      "title": "string",
      "bullets": ["string"],
      "speaker_notes": "string",
      "visual_hint": "string"
    }
  ]
}
```

Zorunlu kurallar:

- Her slide en az 2 en fazla 6 bullet
- Bullet uzunlugu max 140 karakter
- Notlar max 600 karakter

## 3) Prompt Layers

- **System prompt**: rol, stil, kisitlar
- **Developer prompt**: schema ve policy
- **User prompt**: brief

Instruction hierarchy bozulmamali, kullanici promptu sistem/developer kurallarini override etmemeli.

## 4) Example Prompt Skeleton

```text
You are a presentation generation engine.
Return ONLY valid JSON according to the provided schema.
Do not include markdown, comments, or extra keys.
Goal: produce a clear, concise, executive-level deck.
```

## 5) Validation and Repair

- Step 1: schema validate
- Step 2: business rules validate
- Step 3: auto-repair prompt (tek sefer)
- Step 4: failover model (opsiyonel)

## 6) Cost and Latency Control

- Token budget per deck
- Long brief icin otomatik summarization
- Model tiering:
  - outline -> hizli/ucuz model
  - final polish -> daha kaliteli model

## 7) Safety

- Prompt injection filtering
- Forbidden content checks
- PII masking (opsiyonel)
- Hallucination risk azaltmak icin "claim confidence" alanlari (v2)
