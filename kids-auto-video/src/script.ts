import type { Lang } from "./presets.js";

export interface ScriptLine {
  text: string;
  /** Approximate spoken duration hint in seconds */
  seconds: number;
  /**
   * Story beat for 3D robot drama + viral Shorts pacing.
   * hook → setup → conflict → resolve → outro
   */
  beat?: "hook" | "setup" | "conflict" | "resolve" | "outro" | "reveal" | "play" | "repeat";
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
}

function estimateSeconds(text: string, lang: Lang): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const wpm = lang === "sk" ? 125 : 130;
  return Math.max(1.15, (words / wpm) * 60 + 0.3);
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
  // Prefer an explicit name after "Robot …" (e.g. "Robot Beep …" → Beep)
  const named = t.match(
    /robo(?:t)?\s+([A-Za-zÁÄČĎÉÍĹĽŇÓÔŔŠŤÚÝŽÄÖÜäöüß][\wÁÄČĎÉÍĹĽŇÓÔŔŠŤÚÝŽäöüß-]{1,16})/i,
  );
  if (named?.[1] && !/^robo/i.test(named[1])) return named[1];
  if (/beep|bíp|bip/i.test(t)) return "Beep";
  return "Beep";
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
} {
  const lang: Lang = "sk";
  const hero = heroFromTopic(topic);
  const title = topic.trim() || `${hero} zachraňuje deň`;

  if (/písmeno|abeced|letter|buchstabe/i.test(topic)) {
    const letter =
      (
        topic.match(
          /[A-Za-zÁÄČĎÉÍĹĽŇÓÔŔŠŤÚÝŽáäčďéíĺľňóôŕšťúýž]/,
        )?.[0] ?? "A"
      ).toUpperCase();
    return {
      title,
      heroName: hero,
      hookText: `POZOR!`,
      lines: [
        line(`Robot ${hero} hľadá písmeno ${letter}!`, lang, "hook"),
        line(`${hero} veselo skúma svet.`, lang, "setup"),
        line(`Och nie! Písmeno ${letter} zmizlo v tme!`, lang, "conflict"),
        line(`Spoločne kričíme ${letter}! ${letter}! A je späť!`, lang, "resolve"),
        line(`${hero} vyhral! Ešte raz!`, lang, "outro"),
      ],
    };
  }

  if (/číslo|počít|zahl|zählen|number/i.test(topic)) {
    return {
      title,
      heroName: hero,
      hookText: `POZOR!`,
      lines: [
        line(`Robot ${hero} musí počítať do päť!`, lang, "hook"),
        line(`${hero} nastavuje turbo počítadlo.`, lang, "setup"),
        line(`Batéria klesá! Čísla miznú!`, lang, "conflict"),
        line(`Jedna! Dva! Tri! Štyri! Päť! Záchrana!`, lang, "resolve"),
        line(`${hero} žiari! Počítame znova!`, lang, "outro"),
      ],
    };
  }

  // Default + animal topics become robot rescue adventures (no “who is it?”)
  return {
    title,
    heroName: hero,
    hookText: `POZOR!`,
    lines: [
      line(`Robot ${hero} je v nebezpečenstve!`, lang, "hook"),
      line(`${hero} cestuje vesmírnou dráhou.`, lang, "setup"),
      line(`Náhle! Temný kameň blokuje cestu!`, lang, "conflict"),
      line(`Spoločne kričíme BEEP! ${hero} prelomí kameň!`, lang, "resolve"),
      line(`Výhra! ${hero} tancuje! Ešte raz!`, lang, "outro"),
    ],
  };
}

function deRobotStory(topic: string): {
  hookText: string;
  heroName: string;
  lines: ScriptLine[];
  title: string;
} {
  const lang: Lang = "de";
  const hero = heroFromTopic(topic);
  const title = topic.trim() || `${hero} rettet den Tag`;

  if (/buchstabe|alphabet|písmeno/i.test(topic)) {
    const letter =
      (topic.match(/[A-Za-zÄÖÜäöüß]/)?.[0] ?? "A").toUpperCase();
    return {
      title,
      heroName: hero,
      hookText: `ACHTUNG!`,
      lines: [
        line(`Robot ${hero} sucht den Buchstaben ${letter}!`, lang, "hook"),
        line(`${hero} erkundet fröhlich die Welt.`, lang, "setup"),
        line(`Oh nein! Buchstabe ${letter} ist weg!`, lang, "conflict"),
        line(`Zusammen rufen wir ${letter}! ${letter}! Er ist zurück!`, lang, "resolve"),
        line(`${hero} hat gewonnen! Nochmal!`, lang, "outro"),
      ],
    };
  }

  if (/zahl|zählen|číslo|počít/i.test(topic)) {
    return {
      title,
      heroName: hero,
      hookText: `ACHTUNG!`,
      lines: [
        line(`Robot ${hero} muss bis fünf zählen!`, lang, "hook"),
        line(`${hero} startet den Turbo-Zähler.`, lang, "setup"),
        line(`Akku leer! Die Zahlen verschwinden!`, lang, "conflict"),
        line(`Eins! Zwei! Drei! Vier! Fünf! Gerettet!`, lang, "resolve"),
        line(`${hero} leuchtet! Noch einmal zählen!`, lang, "outro"),
      ],
    };
  }

  return {
    title,
    heroName: hero,
    hookText: `ACHTUNG!`,
    lines: [
      line(`Robot ${hero} ist in Gefahr!`, lang, "hook"),
      line(`${hero} fliegt auf der Weltraumbahn.`, lang, "setup"),
      line(`Plötzlich! Ein dunkler Stein blockiert den Weg!`, lang, "conflict"),
      line(`Zusammen rufen wir BEEP! ${hero} sprengt den Stein!`, lang, "resolve"),
      line(`Sieg! ${hero} tanzt! Nochmal!`, lang, "outro"),
    ],
  };
}

export function buildScript(topic: string, lang: Lang): VideoScript {
  const built = lang === "de" ? deRobotStory(topic) : skRobotStory(topic);
  return {
    title: built.title,
    lang,
    lines: built.lines,
    fullText: built.lines.map((l) => l.text).join(" "),
    hookText: built.hookText,
    heroName: built.heroName,
  };
}
