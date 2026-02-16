import PptxGenJS from "pptxgenjs";
import type { GeneratedDeck } from "@presentationrobot/shared";

export async function renderDeckToPptxBuffer(deck: GeneratedDeck): Promise<Buffer> {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  pptx.author = "Presentation Robot";
  pptx.subject = deck.summary;
  pptx.title = deck.deckTitle;

  for (const slideData of deck.slides) {
    const slide = pptx.addSlide();
    slide.addText(slideData.title, {
      x: 0.6,
      y: 0.5,
      w: 12,
      h: 0.8,
      bold: true,
      fontSize: 28,
      color: "1F2937"
    });
    slide.addText(slideData.bullets.map((bullet) => ({ text: bullet, options: { bullet: { indent: 14 } } })), {
      x: 0.8,
      y: 1.5,
      w: 11.4,
      h: 4.6,
      fontSize: 18,
      color: "334155",
      breakLine: true
    });
    slide.addText(`Notes: ${slideData.speakerNotes}`, {
      x: 0.8,
      y: 6.2,
      w: 11.4,
      h: 0.9,
      fontSize: 12,
      color: "64748B"
    });
  }

  const buffer = (await pptx.write({
    outputType: "nodebuffer"
  })) as Buffer;
  return buffer;
}
