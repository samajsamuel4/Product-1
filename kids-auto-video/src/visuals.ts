/** Viral kids Shorts palettes — candy bright, never muddy/creepy. */

export type TopicKind = "abeceda" | "cisla" | "zvierata" | "rozpravka";

export interface VisualTheme {
  kind: TopicKind;
  bgColor: string;
  accentColor: string;
  panelColor: string;
  badge: string;
  heroGlyph: string;
  illustration: "cat" | "dog" | "bear" | "letter" | "number" | "star";
  /** Hard-cut background colors per beat (hex without #) */
  beatColors: string[];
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

/** Saturated “YouTube Kids / Bebefinn” candy colors */
const CANDY = {
  hotPink: "FF2D95",
  lemon: "FFE566",
  sky: "4CC9F0",
  lime: "7CFC00",
  orange: "FF9F1C",
  purple: "B388FF",
  coral: "FF6B6B",
  mint: "00F5D4",
};

const THEMES: Record<
  TopicKind,
  {
    bg: string[];
    accent: string[];
    badge: string;
    glyphs: string[];
    beats: string[];
  }
> = {
  abeceda: {
    bg: [CANDY.hotPink, CANDY.sky, CANDY.lemon],
    accent: [CANDY.lemon, CANDY.lime],
    badge: "ABC",
    glyphs: ["A", "B", "C"],
    beats: [CANDY.hotPink, CANDY.sky, CANDY.lemon, CANDY.lime, CANDY.purple],
  },
  cisla: {
    bg: [CANDY.orange, CANDY.lemon, CANDY.sky],
    accent: [CANDY.sky, CANDY.mint],
    badge: "123",
    glyphs: ["1", "2", "3"],
    beats: [CANDY.orange, CANDY.lemon, CANDY.sky, CANDY.coral, CANDY.mint],
  },
  zvierata: {
    bg: [CANDY.mint, CANDY.hotPink, CANDY.sky],
    accent: [CANDY.hotPink, CANDY.lemon],
    badge: "ZOO",
    glyphs: ["MNAU", "HAF", "HOP"],
    beats: [CANDY.mint, CANDY.hotPink, CANDY.sky, CANDY.lemon, CANDY.coral],
  },
  rozpravka: {
    bg: [CANDY.purple, CANDY.coral, CANDY.sky],
    accent: [CANDY.lemon, CANDY.mint],
    badge: "WOW",
    glyphs: ["WOW", "YAY", "FUN"],
    beats: [CANDY.purple, CANDY.coral, CANDY.sky, CANDY.lemon, CANDY.hotPink],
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
      heroGlyph = "BRUM";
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
    panelColor: "FFFFFF",
    badge: pack.badge,
    heroGlyph,
    illustration,
    beatColors: pack.beats,
  };
}

export interface SceneBeat {
  start: number;
  end: number;
  label: string;
  color: string;
  beat?: string;
}

export function buildSceneBeats(
  scriptLines: { text: string; seconds: number; beat?: string }[],
  audioDuration: number,
  beatColors: string[],
): SceneBeat[] {
  const natural = scriptLines.reduce((a, l) => a + l.seconds, 0) || 1;
  const scale = audioDuration / natural;
  let t = 0;
  return scriptLines.map((l, i) => {
    const start = t;
    const end = Math.min(audioDuration, t + l.seconds * scale);
    t = end;
    const words = l.text.trim().split(/\s+/);
    const label = words.slice(0, 4).join(" ");
    return {
      start,
      end: Math.max(end, start + 0.35),
      label,
      color: beatColors[i % beatColors.length]!,
      beat: l.beat,
    };
  });
}
