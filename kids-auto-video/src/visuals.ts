/** Robot-adventure palettes — dramatic but kid-safe, never creepy void. */

export type TopicKind = "abeceda" | "cisla" | "robot" | "rozpravka";

export interface VisualTheme {
  kind: TopicKind;
  bgColor: string;
  accentColor: string;
  panelColor: string;
  badge: string;
  heroGlyph: string;
  /** Legacy sticker name kept for types; renderer uses 3D robot plate */
  illustration: "robot";
  beatColors: string[];
}

export function classifyTopic(topic: string): TopicKind {
  const t = topic.toLowerCase();
  if (/písmeno|abeced|buchstabe|alphabet|letter/.test(t)) return "abeceda";
  if (/číslo|počít|zahl|zählen|number|count/.test(t)) return "cisla";
  if (/robo|beep|bíp|bip|droid|android/.test(t)) return "robot";
  return "rozpravka";
}

const DRAMA = {
  alert: "FF3D6E",
  sky: "3AA0FF",
  storm: "2A1848",
  victory: "FF9F1C",
  party: "FF2D95",
  lemon: "FFE566",
  mint: "7CFFB2",
  cyan: "66F0FF",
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
    bg: [DRAMA.sky, DRAMA.alert, DRAMA.victory],
    accent: [DRAMA.lemon, DRAMA.cyan],
    badge: "ABC",
    glyphs: ["A", "B", "C"],
    beats: [DRAMA.alert, DRAMA.sky, DRAMA.storm, DRAMA.victory, DRAMA.party],
  },
  cisla: {
    bg: [DRAMA.victory, DRAMA.sky, DRAMA.mint],
    accent: [DRAMA.cyan, DRAMA.lemon],
    badge: "123",
    glyphs: ["1", "2", "3"],
    beats: [DRAMA.alert, DRAMA.sky, DRAMA.storm, DRAMA.victory, DRAMA.mint],
  },
  robot: {
    bg: [DRAMA.sky, DRAMA.storm, DRAMA.party],
    accent: [DRAMA.cyan, DRAMA.lemon],
    badge: "BEEP",
    glyphs: ["BEEP", "GO!", "WIN"],
    beats: [DRAMA.alert, DRAMA.sky, DRAMA.storm, DRAMA.victory, DRAMA.party],
  },
  rozpravka: {
    bg: [DRAMA.party, DRAMA.sky, DRAMA.victory],
    accent: [DRAMA.lemon, DRAMA.mint],
    badge: "GO!",
    glyphs: ["GO!", "WOW", "WIN"],
    beats: [DRAMA.alert, DRAMA.sky, DRAMA.storm, DRAMA.victory, DRAMA.party],
  },
};

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function themeForTopic(topic: string): VisualTheme {
  const kind = classifyTopic(topic);
  const pack = THEMES[kind];
  const h = hash(topic);
  return {
    kind,
    bgColor: pack.bg[h % pack.bg.length]!,
    accentColor: pack.accent[h % pack.accent.length]!,
    panelColor: "FFFFFF",
    badge: pack.badge,
    heroGlyph: pack.glyphs[h % pack.glyphs.length]!,
    illustration: "robot",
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
