/** Cheerful topic visuals for vertical kids shorts (no external assets). */

export type TopicKind = "abeceda" | "cisla" | "zvierata" | "rozpravka";

export interface VisualTheme {
  kind: TopicKind;
  bgColor: string;
  badge: string;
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

const THEMES: Record<TopicKind, { bg: string[]; badge: string }> = {
  abeceda: { bg: ["5B8CFF", "7AA2FF", "4C6FFF"], badge: "ABC" },
  cisla: { bg: ["F7B801", "FFC857", "E09F3E"], badge: "123" },
  zvierata: { bg: ["4ECDC4", "2EC4B6", "3DDC97"], badge: "ZOO" },
  rozpravka: { bg: ["FF6B9D", "FF8C42", "FF85A1"], badge: "★" },
};

export function themeForTopic(topic: string): VisualTheme {
  const kind = classifyTopic(topic);
  const pack = THEMES[kind];
  let h = 0;
  for (let i = 0; i < topic.length; i++) h = (h * 31 + topic.charCodeAt(i)) | 0;
  const bgColor = pack.bg[Math.abs(h) % pack.bg.length]!;
  return { kind, bgColor, badge: pack.badge };
}
