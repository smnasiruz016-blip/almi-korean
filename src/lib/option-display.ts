// RR-480 round 2 · How an answer option is shown, in one place (practice runner, mock runner, review, gate).
//
//  - a picture option ("[그림] …") with its drawing: ONLY the drawing is shown, as in the real test; its words
//    become the image's alt text (screen readers), never visible text. No picture option is "described in words".
//  - a graph option ("[그래프] …") with its chart: the chart AND its words (the words carry the data).
//  - any other option: its words.

export const SCENE_PREFIX = "[그림]";

export type OptionDisplay = { image: string | null; alt: string; text: string | null; scene: boolean };

export function optionDisplay(o: { text: string; image?: string }): OptionDisplay {
  const scene = o.text.startsWith(SCENE_PREFIX);
  if (scene && o.image) return { image: o.image, alt: o.text.slice(SCENE_PREFIX.length).trim(), text: null, scene: true };
  return { image: o.image ?? null, alt: o.text, text: o.text, scene };
}
