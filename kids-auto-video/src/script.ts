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
  const wpm = lang === "sk" ? 110 : 120;
  return Math.max(1.4, (words / wpm) * 60 + 0.35);
}

function skScript(topic: string): string[] {
  const t = topic.trim();
  const lower = t.toLowerCase();

  if (/písmeno|abeced|letter|buchstabe/i.test(lower)) {
    const letter = (t.match(/[A-Za-zÁÄČĎÉÍĹĽŇÓÔŔŠŤÚÝŽáäčďéíĺľňóôŕšťúýž]/)?.[0] ?? "A").toUpperCase();
    return [
      `Ahoj deti! Dnes sa učíme písmeno ${letter}.`,
      topic,
      `${letter} je super písmeno. Skúsme ho povedať nahlas: ${letter}!`,
      `Výborne! Zapamätaj si písmeno ${letter}.`,
      `Ďakujeme za sledovanie. Ahoj!`,
    ];
  }

  if (/číslo|počít|zahl|zählen|number/i.test(lower)) {
    return [
      `Ahoj deti! Poďme spolu počítať.`,
      topic,
      `Jedna, dva, tri — ide to výborne!`,
      `Štyri, päť — si šikovný počtár.`,
      `Ďakujeme. Uvidíme sa pri ďalších číslach!`,
    ];
  }

  if (/mačk|psík|krava|zajac|vták|zviera|katze|hund|kuh|tier/i.test(lower)) {
    return [
      `Ahoj deti! Pozrieme sa na zvieratká.`,
      topic,
      `Zvieratká sú naši kamaráti. Správajú sa milo a jemne.`,
      `Skús napodobniť zvuk zvieratka. Je to zábava!`,
      `Ďakujeme za sledovanie. Ahoj kamaráti!`,
    ];
  }

  return [
    `Ahoj deti! Dnes máme krátku rozprávku.`,
    topic,
    `Bolo raz jedno slniečko, ktoré milovalo hrať sa s obláčikmi.`,
    `Všetci kamaráti sa usmievali a pomáhali si.`,
    `Koniec príbehu. Ďakujeme a pekný deň!`,
  ];
}

function deScript(topic: string): string[] {
  const t = topic.trim();
  const lower = t.toLowerCase();

  if (/buchstabe|alphabet|písmeno/i.test(lower)) {
    const letter = (t.match(/[A-Za-zÄÖÜäöüß]/)?.[0] ?? "A").toUpperCase();
    return [
      `Hallo Kinder! Heute lernen wir den Buchstaben ${letter}.`,
      topic,
      `${letter} ist ein toller Buchstabe. Sag laut: ${letter}!`,
      `Super! Merke dir den Buchstaben ${letter}.`,
      `Danke fürs Zuschauen. Tschüss!`,
    ];
  }

  if (/zahl|zählen|číslo|počít/i.test(lower)) {
    return [
      `Hallo Kinder! Lass uns zusammen zählen.`,
      topic,
      `Eins, zwei, drei — das klappt super!`,
      `Vier, fünf — du bist ein toller Zähler.`,
      `Danke! Bis bald bei den Zahlen!`,
    ];
  }

  if (/katze|hund|kuh|hase|vogel|tier|mačk|psík/i.test(lower)) {
    return [
      `Hallo Kinder! Heute schauen wir Tiere an.`,
      topic,
      `Tiere sind unsere Freunde. Sie sind sanft und lieb.`,
      `Mach den Tierlaut nach. Das macht Spaß!`,
      `Danke fürs Zuschauen. Tschüss Freunde!`,
    ];
  }

  return [
    `Hallo Kinder! Heute gibt es ein kurzes Märchen.`,
    topic,
    `Es war einmal eine Sonne, die gerne mit Wolken spielte.`,
    `Alle Freunde lächelten und halfen einander.`,
    `Ende der Geschichte. Danke und einen schönen Tag!`,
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
