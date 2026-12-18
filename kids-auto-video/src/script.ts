import type { Lang } from "./presets.js";

export interface ScriptLine {
  text: string;
  /** Approximate spoken duration hint in seconds */
  seconds: number;
  /**
   * Story beat for 3D robot drama + viral Shorts pacing.
   * hook → setup → conflict → resolve → outro
   */
  beat?:
    | "hook"
    | "setup"
    | "conflict"
    | "resolve"
    | "outro"
    | "reveal"
    | "play"
    | "repeat";
}

export interface VideoScript {
  title: string;
  lang: Lang;
  lines: ScriptLine[];
  fullText: string;
  /** Huge on-screen hook for first ~1s */
  hookText: string;
  /** Friendly robot name used in narration */
  heroName: string;
  /** Optional 3D letter prop (alphabet episodes) */
  letter?: string;
}

function estimateSeconds(text: string, lang: Lang): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  // Tighter Shorts pacing — punchy, still clear for kids
  const wpm = lang === "sk" ? 138 : 142;
  return Math.max(0.95, (words / wpm) * 60 + 0.18);
}

function line(
  text: string,
  lang: Lang,
  beat: ScriptLine["beat"],
): ScriptLine {
  return { text, seconds: estimateSeconds(text, lang), beat };
}

function heroFromTopic(topic: string): string {
  const t = topic.trim();
  const named = t.match(
    /robo(?:t)?\s+([A-Za-zÁÄČĎÉÍĹĽŇÓÔŔŠŤÚÝŽÄÖÜäöüß][\wÁÄČĎÉÍĹĽŇÓÔŔŠŤÚÝŽäöüß-]{1,16})/i,
  );
  if (named?.[1] && !/^robo/i.test(named[1])) return named[1];
  if (/beep|bíp|bip/i.test(t)) return "Beep";
  if (/zip|zíp/i.test(t)) return "Zip";
  return "Beep";
}

/** Prefer explicit "Buchstabe A" / "písmeno B", else trailing single letter. */
export function letterFromTopic(topic: string): string | undefined {
  const labeled = topic.match(
    /(?:písmeno|buchstabe|letter|abeced\w*)\s*([A-Za-zÄÖÜäöüßÁÄČĎÉÍĹĽŇÓÔŔŠŤÚÝŽáäčďéíĺľňóôŕšťúýž])/i,
  );
  if (labeled?.[1]) return labeled[1].toUpperCase();
  const trailing = topic.trim().match(
    /\b([A-Za-zÄÖÜÁÄČĎÉÍĹĽŇÓÔŔŠŤÚÝŽ])\s*$/u,
  );
  if (trailing?.[1]) return trailing[1].toUpperCase();
  return undefined;
}

/**
 * Friendly robot adventure: setup → conflict → resolve.
 * First second still hits a viral hook word.
 */
function skRobotStory(topic: string): {
  hookText: string;
  heroName: string;
  lines: ScriptLine[];
  title: string;
  letter?: string;
} {
  const lang: Lang = "sk";
  const hero = heroFromTopic(topic);
  const title = topic.trim() || `${hero} zachraňuje deň`;
  const lower = topic.toLowerCase();

  if (/písmeno|abeced|letter|buchstabe/i.test(topic)) {
    const letter = letterFromTopic(topic) ?? "A";
    return {
      title,
      heroName: hero,
      hookText: `${letter}!`,
      letter,
      lines: [
        line(`Hľadáme ${letter}!`, lang, "hook"),
        line(`${hero} svieti. Kde je ${letter}?`, lang, "setup"),
        line(`${letter} zmizlo! Pomôž!`, lang, "conflict"),
        line(`Tu je ${letter}! BEEP!`, lang, "resolve"),
        line(`Áno! Ešte raz!`, lang, "outro"),
      ],
    };
  }

  if (/číslo|počít|zahl|zählen|number/i.test(topic)) {
    return {
      title,
      heroName: hero,
      hookText: `POZOR!`,
      lines: [
        line(`${hero} počíta do päť!`, lang, "hook"),
        line(`Turbo počítadlo beží.`, lang, "setup"),
        line(`Batéria mizne! Rýchlo!`, lang, "conflict"),
        line(`Jedna! Dva! Tri! Štyri! Päť!`, lang, "resolve"),
        line(`Záchrana! Ešte raz!`, lang, "outro"),
      ],
    };
  }

  // Episode: lost star
  if (/hviezd|stern|star/i.test(lower)) {
    return {
      title,
      heroName: hero,
      hookText: `POZOR!`,
      lines: [
        line(`${hero} stratil hviezdu!`, lang, "hook"),
        line(`Hľadá ju vo vesmíre.`, lang, "setup"),
        line(`Temný kameň ju kryje!`, lang, "conflict"),
        line(`BEEP! Kameň puká! Hviezda žiari!`, lang, "resolve"),
        line(`Tancujeme! Ešte raz!`, lang, "outro"),
      ],
    };
  }

  // Episode: light-path race (check before generic path/bridge)
  // Match stem forms: dráha/dráhe/dráhu, sveteln*
  if (/dráh|sveteln|lichtbahn|race|závod|turbo|rýchl/i.test(lower)) {
    return {
      title,
      heroName: hero,
      hookText: `ŠTART!`,
      lines: [
        line(`Štart! ${hero} turbo!`, lang, "hook"),
        line(`Svetelná dráha žiari.`, lang, "setup"),
        line(`Zákruta! Príliš rýchlo!`, lang, "conflict"),
        line(`BEEP! ${hero} drží kurz!`, lang, "resolve"),
        line(`Cieľ! Ešte raz!`, lang, "outro"),
      ],
    };
  }

  // Episode: bridge / path
  if (/most|cest|bridge|weg|bahn/i.test(lower)) {
    return {
      title,
      heroName: hero,
      hookText: `POZOR!`,
      lines: [
        line(`${hero} potrebuje most!`, lang, "hook"),
        line(`Stavia svetelnú dráhu.`, lang, "setup"),
        line(`Most padá! Drž sa!`, lang, "conflict"),
        line(`Spoločne! BEEP! Most drží!`, lang, "resolve"),
        line(`Prešli sme! Ešte raz!`, lang, "outro"),
      ],
    };
  }

  // Episode: dark stone / blocker
  if (/kameň|kamen|stein|stone|block/i.test(lower)) {
    return {
      title,
      heroName: hero,
      hookText: `POZOR!`,
      lines: [
        line(`Temný kameň! ${hero}!`, lang, "hook"),
        line(`${hero} letí k žiare.`, lang, "setup"),
        line(`Kameň rastie! Cesta mizne!`, lang, "conflict"),
        line(`BUM! ${hero} ho rozbije!`, lang, "resolve"),
        line(`Voľná dráha! Ešte raz!`, lang, "outro"),
      ],
    };
  }

  // Default rescue adventure
  return {
    title,
    heroName: hero,
    hookText: `POZOR!`,
    lines: [
      line(`${hero} je v nebezpečenstve!`, lang, "hook"),
      line(`Letí po svetelnej dráhe.`, lang, "setup"),
      line(`Kameň blokuje cestu!`, lang, "conflict"),
      line(`BEEP! ${hero} ho prelomí!`, lang, "resolve"),
      line(`Výhra! Ešte raz!`, lang, "outro"),
    ],
  };
}

function deRobotStory(topic: string): {
  hookText: string;
  heroName: string;
  lines: ScriptLine[];
  title: string;
  letter?: string;
} {
  const lang: Lang = "de";
  const hero = heroFromTopic(topic);
  const title = topic.trim() || `${hero} rettet den Tag`;
  const lower = topic.toLowerCase();

  if (/buchstabe|alphabet|písmeno/i.test(topic)) {
    const letter = letterFromTopic(topic) ?? "A";
    return {
      title,
      heroName: hero,
      hookText: `${letter}!`,
      letter,
      lines: [
        line(`Wir suchen ${letter}!`, lang, "hook"),
        line(`${hero} leuchtet. Wo ist ${letter}?`, lang, "setup"),
        line(`${letter} ist weg! Hilf!`, lang, "conflict"),
        line(`Da ist ${letter}! BEEP!`, lang, "resolve"),
        line(`Ja! Nochmal!`, lang, "outro"),
      ],
    };
  }

  if (/zahl|zählen|číslo|počít/i.test(topic)) {
    return {
      title,
      heroName: hero,
      hookText: `ACHTUNG!`,
      lines: [
        line(`${hero} zählt bis fünf!`, lang, "hook"),
        line(`Turbo-Zähler läuft.`, lang, "setup"),
        line(`Akku leer! Schnell!`, lang, "conflict"),
        line(`Eins! Zwei! Drei! Vier! Fünf!`, lang, "resolve"),
        line(`Gerettet! Nochmal!`, lang, "outro"),
      ],
    };
  }

  if (/stern|hviezd|star/i.test(lower)) {
    return {
      title,
      heroName: hero,
      hookText: `ACHTUNG!`,
      lines: [
        line(`${hero} verlor den Stern!`, lang, "hook"),
        line(`Er sucht im Weltall.`, lang, "setup"),
        line(`Ein dunkler Stein deckt ihn!`, lang, "conflict"),
        line(`BEEP! Stein bricht! Stern leuchtet!`, lang, "resolve"),
        line(`Tanzen! Nochmal!`, lang, "outro"),
      ],
    };
  }

  // Episode: light-path race (before generic path/bridge)
  if (/lichtbahn|dráha|race|rennen|turbo|schnell/i.test(lower)) {
    return {
      title,
      heroName: hero,
      hookText: `START!`,
      lines: [
        line(`Start! ${hero} Turbo!`, lang, "hook"),
        line(`Die Lichtbahn leuchtet.`, lang, "setup"),
        line(`Kurve! Zu schnell!`, lang, "conflict"),
        line(`BEEP! ${hero} hält Kurs!`, lang, "resolve"),
        line(`Ziel! Nochmal!`, lang, "outro"),
      ],
    };
  }

  if (/brücke|weg|most|cest|bridge|bahn/i.test(lower)) {
    return {
      title,
      heroName: hero,
      hookText: `ACHTUNG!`,
      lines: [
        line(`${hero} braucht eine Brücke!`, lang, "hook"),
        line(`Er baut eine Lichtbahn.`, lang, "setup"),
        line(`Die Brücke fällt! Halt fest!`, lang, "conflict"),
        line(`Zusammen! BEEP! Brücke hält!`, lang, "resolve"),
        line(`Geschafft! Nochmal!`, lang, "outro"),
      ],
    };
  }

  // Episode: dark stone / blocker
  if (/stein|stone|kameň|kamen|block/i.test(lower)) {
    return {
      title,
      heroName: hero,
      hookText: `ACHTUNG!`,
      lines: [
        line(`Dunkler Stein! ${hero}!`, lang, "hook"),
        line(`${hero} fliegt zum Licht.`, lang, "setup"),
        line(`Der Stein wächst! Weg weg!`, lang, "conflict"),
        line(`BUM! ${hero} sprengt ihn!`, lang, "resolve"),
        line(`Frei! Nochmal!`, lang, "outro"),
      ],
    };
  }

  return {
    title,
    heroName: hero,
    hookText: `ACHTUNG!`,
    lines: [
      line(`${hero} ist in Gefahr!`, lang, "hook"),
      line(`Er fliegt auf der Lichtbahn.`, lang, "setup"),
      line(`Ein Stein blockiert den Weg!`, lang, "conflict"),
      line(`BEEP! ${hero} sprengt ihn!`, lang, "resolve"),
      line(`Sieg! Nochmal!`, lang, "outro"),
    ],
  };
}

export function buildScript(topic: string, lang: Lang): VideoScript {
  const built = lang === "de" ? deRobotStory(topic) : skRobotStory(topic);
  // Period joins give Edge TTS natural beat pauses (clearer kids pacing)
  return {
    title: built.title,
    lang,
    lines: built.lines,
    fullText: built.lines.map((l) => l.text.replace(/[.!?]+$/, "")).join(". ") + ".",
    hookText: built.hookText,
    heroName: built.heroName,
    letter: built.letter,
  };
}
