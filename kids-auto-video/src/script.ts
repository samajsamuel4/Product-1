import type { Lang } from "./presets.js";

export interface ScriptLine {
  text: string;
  /** Approximate spoken duration hint in seconds */
  seconds: number;
}

export interface VideoScript {
  title: string;
  lang: Lang;
  lines: ScriptLine[];
  fullText: string;
}

function estimateSeconds(text: string, lang: Lang): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  // Slightly slower pacing for calmer kids narration
  const wpm = lang === "sk" ? 100 : 108;
  return Math.max(1.6, (words / wpm) * 60 + 0.45);
}

/** Gentle, kindness-first kids scripts — no scare, no pressure. */
function skScript(topic: string): string[] {
  const t = topic.trim();
  const lower = t.toLowerCase();

  if (/písmeno|abeced|letter|buchstabe/i.test(lower)) {
    const letter =
      (
        t.match(
          /[A-Za-zÁÄČĎÉÍĹĽŇÓÔŔŠŤÚÝŽáäčďéíĺľňóôŕšťúýž]/,
        )?.[0] ?? "A"
      ).toUpperCase();
    return [
      `Ahoj, milé deti. Dnes sa spolu pozrieme na písmeno ${letter}.`,
      topic,
      `Písmeno ${letter} je priateľské. Môžeme ho povedať potichu aj nahlas: ${letter}.`,
      `Ak ti to dnes nevyjde hneď, nič sa nedeje. Učíme sa spolu.`,
      `Ďakujeme, že ste s nami. Majte pekný a pokojný deň.`,
    ];
  }

  if (/číslo|počít|zahl|zählen|number/i.test(lower)) {
    return [
      `Ahoj, milé deti. Poďme si jemne počítať.`,
      topic,
      `Jedna, dva, tri — ide to pekne a pokojne.`,
      `Štyri, päť — čísla sú naši kamaráti.`,
      `Ďakujeme. Uvidíme sa pri ďalšom počítaní.`,
    ];
  }

  if (
    /mač|maci|ps[ií]k|pes|krava|zajac|vtá|zviera|katze|hund|kuh|tier|medve|bär/i.test(
      lower,
    )
  ) {
    return [
      `Ahoj, milé deti. Dnes stretneme milé zvieratko.`,
      topic,
      `Zvieratká sú naši kamaráti. Sú jemné, láskavé a radi majú ticho.`,
      `Môžeme potichu napodobniť ich zvuk. Len pre radosť.`,
      `Ďakujeme za spoločný čas. Majte sa krásne.`,
    ];
  }

  return [
    `Ahoj, milé deti. Dnes máme jemnú rozprávku.`,
    topic,
    `Bolo raz jedno slniečko, ktoré objímalo obláčiky teplom.`,
    `Kamaráti si pomáhali, usmievali sa a dávali si dobré slová.`,
    `Koniec príbehu. Ďakujeme a prajeme pekný, pokojný deň.`,
  ];
}

function deScript(topic: string): string[] {
  const t = topic.trim();
  const lower = t.toLowerCase();

  if (/buchstabe|alphabet|písmeno/i.test(lower)) {
    const letter =
      (t.match(/[A-Za-zÄÖÜäöüß]/)?.[0] ?? "A").toUpperCase();
    return [
      `Hallo, liebe Kinder. Heute schauen wir den Buchstaben ${letter} an.`,
      topic,
      `Der Buchstabe ${letter} ist freundlich. Wir sagen ihn leise und laut: ${letter}.`,
      `Wenn es heute nicht sofort klappt, ist das okay. Wir lernen zusammen.`,
      `Danke, dass ihr da wart. Habt einen schönen, ruhigen Tag.`,
    ];
  }

  if (/zahl|zählen|číslo|počít/i.test(lower)) {
    return [
      `Hallo, liebe Kinder. Lass uns ganz sanft zählen.`,
      topic,
      `Eins, zwei, drei — ganz ruhig und freundlich.`,
      `Vier, fünf — Zahlen sind unsere Freunde.`,
      `Danke. Bis bald beim nächsten Zählen.`,
    ];
  }

  if (
    /katze|hund|kuh|hase|vogel|tier|mač|ps[ií]k|pes|medve|bär/i.test(lower)
  ) {
    return [
      `Hallo, liebe Kinder. Heute treffen wir ein liebes Tier.`,
      topic,
      `Tiere sind unsere Freunde. Sie sind sanft und brauchen Ruhe.`,
      `Wir können den Laut leise nachmachen — nur zum Spaß.`,
      `Danke für eure Zeit. Passt gut auf euch auf.`,
    ];
  }

  return [
    `Hallo, liebe Kinder. Heute gibt es ein sanftes Märchen.`,
    topic,
    `Es war einmal eine Sonne, die die Wolken warm umarmte.`,
    `Die Freunde halfen einander und sagten nette Worte.`,
    `Ende der Geschichte. Danke und einen schönen, ruhigen Tag.`,
  ];
}

export function buildScript(topic: string, lang: Lang): VideoScript {
  const raw = lang === "de" ? deScript(topic) : skScript(topic);
  const lines: ScriptLine[] = raw.map((text) => ({
    text,
    seconds: estimateSeconds(text, lang),
  }));
  return {
    title: topic.trim(),
    lang,
    lines,
    fullText: lines.map((l) => l.text).join(" "),
  };
}
