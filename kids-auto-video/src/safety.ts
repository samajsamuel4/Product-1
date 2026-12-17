/** Block scary / violent / adult themes. Kids content only. */

const BLOCKED = [
  /\b(gta|grand\s*theft|rockstar|violence|violent|kill|murder|blood|gore|horror|scary|terror|weapon|gun|war|drug|sex|nude|porn)\b/i,
  /\b(smrť|smrt|vražd|zabíj|zabit|krv|desiv|strašid|zbraň|pištoľ|vojna|drogy)\b/i,
  /\b(tod|mord|gewalt|blut|horror|waffe|krieg|droge)\b/i,
];

export function assertSafeTopic(topic: string): void {
  const t = topic.trim();
  if (!t) {
    throw new Error("Topic is empty.");
  }
  for (const re of BLOCKED) {
    if (re.test(t)) {
      throw new Error(
        `Topic rejected by kids safety filter (blocked theme): "${t}"`,
      );
    }
  }
}

export function isSafeTopic(topic: string): boolean {
  try {
    assertSafeTopic(topic);
    return true;
  } catch {
    return false;
  }
}
