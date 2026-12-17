import type { Lang } from "./presets.js";

export interface ScriptLine {
  text: string;
  /** Approximate spoken duration hint in seconds */
  seconds: number;
  /** Visual beat role for viral Shorts pacing */
  beat?: "hook" | "reveal" | "play" | "repeat" | "outro";
}

export interface VideoScript {
  title: string;
  lang: Lang;
  lines: ScriptLine[];
  fullText: string;
  /** Huge on-screen hook for first ~1s */
  hookText: string;
}

function estimateSeconds(text: string, lang: Lang): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  // Punchier Shorts pacing (still clear for kids)
  const wpm = lang === "sk" ? 125 : 130;
  return Math.max(1.1, (words / wpm) * 60 + 0.25);
}

function line(
  text: string,
  lang: Lang,
  beat: ScriptLine["beat"],
): ScriptLine {
  return { text, seconds: estimateSeconds(text, lang), beat };
}

/** Viral kids Shorts scripts: hook → reveal → play → repeat → loop-friendly outro. */
function skScript(topic: string): { hookText: string; lines: ScriptLine[] } {
  const t = topic.trim();
  const lower = t.toLowerCase();
  const lang: Lang = "sk";

  if (/písmeno|abeced|letter|buchstabe/i.test(lower)) {
    const letter =
      (
        t.match(
          /[A-Za-zÁÄČĎÉÍĹĽŇÓÔŔŠŤÚÝŽáäčďéíĺľňóôŕšťúýž]/,
        )?.[0] ?? "A"
      ).toUpperCase();
    return {
      hookText: `${letter}!`,
      lines: [
        line(`Hádaš aké písmeno?`, lang, "hook"),
        line(`Áno! Písmeno ${letter}!`, lang, "reveal"),
        line(`${letter} ako ${t}!`, lang, "play"),
        line(`Povedz so mnou: ${letter}! ${letter}! ${letter}!`, lang, "repeat"),
        line(`Výborne! Ešte raz!`, lang, "outro"),
      ],
    };
  }

  if (/číslo|počít|zahl|zählen|number/i.test(lower)) {
    return {
      hookText: `1 2 3!`,
      lines: [
        line(`Vieš počítať so mnou?`, lang, "hook"),
        line(t, lang, "reveal"),
        line(`Jedna! Dva! Tri!`, lang, "play"),
        line(`Štyri! Päť! Super!`, lang, "repeat"),
        line(`Počítame znova!`, lang, "outro"),
      ],
    };
  }

  if (
    /mač|maci|ps[ií]k|pes|krava|zajac|vtá|zviera|katze|hund|kuh|tier|medve|bär/i.test(
      lower,
    )
  ) {
    const sound = /mač|katze/i.test(lower)
      ? "MŇAU"
      : /ps|hund|pes/i.test(lower)
        ? "HAF"
        : /medve|bär/i.test(lower)
          ? "BRUM"
          : "HOP";
    return {
      hookText: `${sound}!`,
      lines: [
        line(`Kto to je?`, lang, "hook"),
        line(`Je to… ${t}!`, lang, "reveal"),
        line(`${sound}! ${sound}!`, lang, "play"),
        line(`Zopakuj: ${sound}!`, lang, "repeat"),
        line(`A znova!`, lang, "outro"),
      ],
    };
  }

  return {
    hookText: `POZRI!`,
    lines: [
      line(`Pozri čo sa stane!`, lang, "hook"),
      line(t, lang, "reveal"),
      line(`Slniečko hrá s obláčikom. Hop!`, lang, "play"),
      line(`Kamaráti tancujú. Juchú!`, lang, "repeat"),
      line(`Ešte raz od začiatku!`, lang, "outro"),
    ],
  };
}

function deScript(topic: string): { hookText: string; lines: ScriptLine[] } {
  const t = topic.trim();
  const lower = t.toLowerCase();
  const lang: Lang = "de";

  if (/buchstabe|alphabet|písmeno/i.test(lower)) {
    const letter =
      (t.match(/[A-Za-zÄÖÜäöüß]/)?.[0] ?? "A").toUpperCase();
    return {
      hookText: `${letter}!`,
      lines: [
        line(`Welcher Buchstabe ist das?`, lang, "hook"),
        line(`Ja! Buchstabe ${letter}!`, lang, "reveal"),
        line(`${letter} wie ${t}!`, lang, "play"),
        line(`Sag mit: ${letter}! ${letter}! ${letter}!`, lang, "repeat"),
        line(`Toll! Nochmal!`, lang, "outro"),
      ],
    };
  }

  if (/zahl|zählen|číslo|počít/i.test(lower)) {
    return {
      hookText: `1 2 3!`,
      lines: [
        line(`Kannst du mitzählen?`, lang, "hook"),
        line(t, lang, "reveal"),
        line(`Eins! Zwei! Drei!`, lang, "play"),
        line(`Vier! Fünf! Super!`, lang, "repeat"),
        line(`Noch einmal zählen!`, lang, "outro"),
      ],
    };
  }

  if (
    /katze|hund|kuh|hase|vogel|tier|mač|ps[ií]k|pes|medve|bär/i.test(lower)
  ) {
    const sound = /katze|mač/i.test(lower)
      ? "MIAU"
      : /hund|ps|pes/i.test(lower)
        ? "WAU"
        : "HOP";
    return {
      hookText: `${sound}!`,
      lines: [
        line(`Wer ist das?`, lang, "hook"),
        line(`Das ist… ${t}!`, lang, "reveal"),
        line(`${sound}! ${sound}!`, lang, "play"),
        line(`Mach mit: ${sound}!`, lang, "repeat"),
        line(`Und nochmal!`, lang, "outro"),
      ],
    };
  }

  return {
    hookText: `SCHAU!`,
    lines: [
      line(`Schau was passiert!`, lang, "hook"),
      line(t, lang, "reveal"),
      line(`Die Sonne spielt mit der Wolke. Hopp!`, lang, "play"),
      line(`Freunde tanzen. Juhu!`, lang, "repeat"),
      line(`Noch einmal von vorn!`, lang, "outro"),
    ],
  };
}

export function buildScript(topic: string, lang: Lang): VideoScript {
  const built = lang === "de" ? deScript(topic) : skScript(topic);
  return {
    title: topic.trim(),
    lang,
    lines: built.lines,
    fullText: built.lines.map((l) => l.text).join(" "),
    hookText: built.hookText,
  };
}
