/** CapCut-like kids themes: bright safe palettes + hero glyphs. */

export type TopicKind = "abeceda" | "cisla" | "zvierata" | "rozpravka";

export interface VisualTheme {
  kind: TopicKind;
  /** Hex without # — base wash */
  bgColor: string;
  /** Hex without # — accent wash */
  accentColor: string;
  /** Hex without # — soft panel */
  panelColor: string;
  badge: string;
  /** Large glyph shown in illustration slot */
  heroGlyph: string;
  /** Bundled sticker under assets/illustrations */
  illustration: "cat" | "dog" | "bear" | "letter" | "number" | "star";
}

export function classifyTopic(topic: string): TopicKind {
  const t = topic.toLowerCase();
  if (/písmeno|abeced|buchstabe|alphabet|letter/.test(t)) return "abeceda";
  if (/číslo|počít|zahl|zählen|number|count/.test(t)) return "cisla";
  if (
    /mač|maci|ps[ií]k|pes|krava|zajac|vtá[kc]|zviera|katze|hund|kuh|hase|vogel|tier|medve[dď]|bär|hús|hus|kura|koza/.test(
      t,
    )
  )
    return "zvierata";
  return "rozpravka";
}

const THEMES: Record<
  TopicKind,
  { bg: string[]; accent: string[]; panel: string; badge: string; glyphs: string[] }
> = {
  abeceda: {
    bg: ["4F8CFF", "5B9BFF", "3D7EFF"],
    accent: ["FFE566", "FFD23F", "FFF1A8"],
    panel: "FFFFFF",
    badge: "ABC",
    glyphs: ["A", "B", "C", "D", "E"],
  },
  cisla: {
    bg: ["FF9F1C", "FFB347", "F4A261"],
    accent: ["2EC4B6", "80ED99", "B8F2E6"],
    panel: "FFFFFF",
    badge: "123",
    glyphs: ["1", "2", "3", "4", "5"],
  },
  zvierata: {
    bg: ["2EC4B6", "3DDC97", "06D6A0"],
    accent: ["FF6B9D", "FF8FAB", "FFC2D1"],
    panel: "FFFFFF",
    badge: "ZOO",
    // Drawtext-safe heroes (emoji fonts break in ffmpeg)
    glyphs: ["MNAU", "HAF", "MU", "HOP", "CIP"],
  },
  rozpravka: {
    bg: ["FF6B9D", "FF8C42", "FF85A1"],
    accent: ["7BDFF2", "A0E7E5", "BDE0FE"],
    panel: "FFFFFF",
    badge: "*",
    glyphs: ["*", "SUN", "CLOUD", "STAR", "MOON"],
  },
};

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function letterFromTopic(topic: string): string | null {
  const m = topic.match(
    /(?:písmeno|buchstabe|letter)\s*([A-Za-zÁÄČĎÉÍĹĽŇÓÔŔŠŤÚÝŽáäčďéíĺľňóôŕšťúýž])/i,
  );
  return m?.[1]?.toUpperCase() ?? null;
}

function numberFromTopic(topic: string): string | null {
  const m = topic.match(/\b([1-9]|10)\b/);
  return m?.[1] ?? null;
}

export function themeForTopic(topic: string): VisualTheme {
  const kind = classifyTopic(topic);
  const pack = THEMES[kind];
  const h = hash(topic);
  const bgColor = pack.bg[h % pack.bg.length]!;
  const accentColor = pack.accent[h % pack.accent.length]!;

  let heroGlyph = pack.glyphs[h % pack.glyphs.length]!;
  let illustration: VisualTheme["illustration"] =
    kind === "abeceda"
      ? "letter"
      : kind === "cisla"
        ? "number"
        : kind === "zvierata"
          ? "cat"
          : "star";

  if (kind === "abeceda") heroGlyph = letterFromTopic(topic) ?? heroGlyph;
  if (kind === "cisla") heroGlyph = numberFromTopic(topic) ?? heroGlyph;
  if (kind === "zvierata") {
    const t = topic.toLowerCase();
    if (/mač|katze/.test(t)) {
      heroGlyph = "MNAU";
      illustration = "cat";
    } else if (/medve|bär/.test(t)) {
      heroGlyph = "MEDO";
      illustration = "bear";
    } else if (/ps|hund|pes/.test(t)) {
      heroGlyph = "HAF";
      illustration = "dog";
    } else if (/krava|kuh/.test(t)) heroGlyph = "MU";
    else if (/zaj|hase/.test(t)) heroGlyph = "HOP";
    else if (/vtá|vogel/.test(t)) heroGlyph = "CIP";
  }

  return {
    kind,
    bgColor,
    accentColor,
    panelColor: pack.panel,
    badge: pack.badge,
    heroGlyph,
    illustration,
  };
}

/** Scene beats for transitions — one soft cut every ~script line. */
export interface SceneBeat {
  start: number;
  end: number;
  label: string;
}

export function buildSceneBeats(
  scriptLines: { text: string; seconds: number }[],
  audioDuration: number,
): SceneBeat[] {
  const natural = scriptLines.reduce((a, l) => a + l.seconds, 0) || 1;
  const scale = audioDuration / natural;
  let t = 0;
  return scriptLines.map((l) => {
    const start = t;
    const end = Math.min(audioDuration, t + l.seconds * scale);
    t = end;
    const words = l.text.trim().split(/\s+/);
    const label = words.slice(0, 3).join(" ");
    return { start, end: Math.max(end, start + 0.4), label };
  });
}
