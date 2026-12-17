/** Built-in kids topic presets (SK-friendly, DE/SK). */

export type Lang = "sk" | "de";

export type PresetId = "abeceda" | "cisla" | "zvierata" | "rozpravka";

export interface Preset {
  id: PresetId;
  labelSk: string;
  labelDe: string;
  topics: Record<Lang, string[]>;
}

export const PRESETS: Record<PresetId, Preset> = {
  abeceda: {
    id: "abeceda",
    labelSk: "Abeceda",
    labelDe: "Alphabet",
    topics: {
      sk: [
        "Písmeno A ako auto",
        "Písmeno B ako balón",
        "Písmeno C ako cukrík",
        "Písmeno D ako domček",
        "Písmeno E ako ešte",
      ],
      de: [
        "Buchstabe A wie Apfel",
        "Buchstabe B wie Ball",
        "Buchstabe C wie Auto",
        "Buchstabe D wie Drachen",
        "Buchstabe E wie Eis",
      ],
    },
  },
  cisla: {
    id: "cisla",
    labelSk: "Čísla",
    labelDe: "Zahlen",
    topics: {
      sk: [
        "Počítame od 1 do 5",
        "Počítame od 1 do 10",
        "Číslo 3 ako tri jablká",
        "Číslo 7 ako sedem hviezdičiek",
      ],
      de: [
        "Zählen von 1 bis 5",
        "Zählen von 1 bis 10",
        "Zahl 3 wie drei Äpfel",
        "Zahl 7 wie sieben Sterne",
      ],
    },
  },
  zvierata: {
    id: "zvierata",
    labelSk: "Zvieratá",
    labelDe: "Tiere",
    topics: {
      sk: [
        "Mačička mňau",
        "Psík haf haf",
        "Kravička na lúke",
        "Zajačik v tráve",
        "Vtáčik spieva",
      ],
      de: [
        "Die Katze miaut",
        "Der Hund macht Wau",
        "Die Kuh auf der Wiese",
        "Das Häschen im Gras",
        "Der Vogel singt",
      ],
    },
  },
  rozpravka: {
    id: "rozpravka",
    labelSk: "Rozprávka",
    labelDe: "Märchen",
    topics: {
      sk: [
        "Malý medvedík hľadá med",
        "Slniečko a obláčik",
        "Veselá húska ide na výlet",
        "Hviezdička nad dedinkou",
      ],
      de: [
        "Der kleine Bär sucht Honig",
        "Sonne und Wölkchen",
        "Die fröhliche Gans geht wandern",
        "Sternchen über dem Dorf",
      ],
    },
  },
};

export function listPresetTopics(id: PresetId, lang: Lang): string[] {
  return PRESETS[id].topics[lang];
}

export function allPresetTopics(lang: Lang): string[] {
  return (Object.keys(PRESETS) as PresetId[]).flatMap((id) =>
    listPresetTopics(id, lang),
  );
}
