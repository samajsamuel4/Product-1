/** Built-in kids topic presets (SK-friendly, DE/SK) — robot drama episodes. */

export type Lang = "sk" | "de";

export type PresetId = "robot" | "abeceda" | "cisla" | "rozpravka";

export interface Preset {
  id: PresetId;
  labelSk: string;
  labelDe: string;
  topics: Record<Lang, string[]>;
}

export const PRESETS: Record<PresetId, Preset> = {
  robot: {
    id: "robot",
    labelSk: "Robot dobrodružstvá",
    labelDe: "Robot-Abenteuer",
    topics: {
      sk: [
        "Robot Beep zachraňuje deň",
        "Robot Beep a stratená hviezda",
        "Robot Beep stavia most",
        "Robot Zip a temný kameň",
        "Robot Beep na svetelnej dráhe",
      ],
      de: [
        "Robot Beep rettet den Tag",
        "Robot Beep und der verlorene Stern",
        "Robot Beep baut eine Brücke",
        "Robot Zip und der dunkle Stein",
        "Robot Beep auf der Lichtbahn",
      ],
    },
  },
  abeceda: {
    id: "abeceda",
    labelSk: "Abeceda",
    labelDe: "Alphabet",
    topics: {
      sk: [
        "Robot Beep hľadá písmeno A",
        "Robot Beep hľadá písmeno B",
        "Robot Zip hľadá písmeno C",
        "Robot Beep hľadá písmeno D",
      ],
      de: [
        "Robot Beep sucht Buchstabe A",
        "Robot Beep sucht Buchstabe B",
        "Robot Zip sucht Buchstabe C",
        "Robot Beep sucht Buchstabe D",
      ],
    },
  },
  cisla: {
    id: "cisla",
    labelSk: "Čísla",
    labelDe: "Zahlen",
    topics: {
      sk: [
        "Robot Beep počíta od 1 do 5",
        "Robot Zip počíta do desať",
        "Robot Beep a číslo 3",
      ],
      de: [
        "Robot Beep zählt von 1 bis 5",
        "Robot Zip zählt bis zehn",
        "Robot Beep und Zahl 3",
      ],
    },
  },
  rozpravka: {
    id: "rozpravka",
    labelSk: "Rozprávka",
    labelDe: "Märchen",
    topics: {
      sk: [
        "Robot Beep a stratená hviezda",
        "Robot Beep stavia most",
        "Robot Zip na svetelnej dráhe",
      ],
      de: [
        "Robot Beep und der verlorene Stern",
        "Robot Beep baut eine Brücke",
        "Robot Zip auf der Lichtbahn",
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
