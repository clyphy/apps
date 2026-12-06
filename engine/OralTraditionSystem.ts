import type { CascadeMatch, ModifierEvent, TricksterSymbolId } from './TricksterGameEngine';

export type LanguageTradition = 'Lakota' | 'Ojibwemowin' | 'Cree';

export type StoryTriggerId =
  | 'coyote_match'
  | 'nanabozho_match'
  | 'rugaroo_match'
  | 'feather_match'
  | 'cedar_match'
  | 'stone_match'
  | 'cascade_streak'
  | 'coyote_shuffle'
  | 'nanabozho_transform';

export interface OralTraditionEntry {
  id: StoryTriggerId;
  symbolId?: TricksterSymbolId;
  language: LanguageTradition;
  term: string;
  phonetic: string;
  meaning: string;
  title: string;
  storyFragment: string;
  culturalNote: string;
}

export const ORAL_TRADITION_CODEX: OralTraditionEntry[] = [
  {
    id: 'coyote_match',
    symbolId: 'coyote',
    language: 'Lakota',
    term: 'Šungmánitu',
    phonetic: 'shoon-g-MAH-nee-too',
    meaning: 'Coyote / Wild Wanderer',
    title: 'The Teacher of Mistakes',
    storyFragment:
      'Coyote walks into every camp uninvited, turning certainty upside down so listeners notice what they overlooked.',
    culturalNote:
      'In Plains oral storytelling, Coyote’s missteps model humility and adaptability rather than malice.',
  },
  {
    id: 'nanabozho_match',
    symbolId: 'nanabozho',
    language: 'Ojibwemowin',
    term: 'Nanabozho',
    phonetic: 'NAH-nah-boh-zhoh',
    meaning: 'First Spirit Teacher & Shapeshifter',
    title: 'Keeper of the Renewal Path',
    storyFragment:
      'Nanabozho remade the flooded world with the help of Muskrat and Turtle, showing that small persistent acts restore balance.',
    culturalNote:
      'Anishinaabe winter stories of Nanabozho are traditionally shared when snow rests on the ground.',
  },
  {
    id: 'rugaroo_match',
    symbolId: 'rugaroo',
    language: 'Cree',
    term: 'Wîhtikôw / Rugaroo',
    phonetic: 'WEE-tee-koh / ROO-gah-roo',
    meaning: 'Winter Guardian of Restraint',
    title: 'The Lesson Against Excess',
    storyFragment:
      'Metis and Cree elders tell of the Rugaroo roaming deep pine trails to remind travelers to share resources when winter grows harsh.',
    culturalNote:
      'Stories of winter spirits teach community generosity and caution against greed.',
  },
  {
    id: 'feather_match',
    symbolId: 'feather',
    language: 'Ojibwemowin',
    term: 'Migizi-miigwan',
    phonetic: 'mih-GIH-zih MEE-gwahn',
    meaning: 'Eagle Feather',
    title: 'Carrying Truth Upward',
    storyFragment:
      'Migizi flies closest to the sun, carrying prayers and reminding the bearer to speak with honesty and clarity.',
    culturalNote:
      'An eagle feather is treated with care as an emblem of earned trust and gratitude.',
  },
  {
    id: 'cedar_match',
    symbolId: 'cedar',
    language: 'Ojibwemowin',
    term: 'Giizhik',
    phonetic: 'GEE-zhik',
    meaning: 'White Cedar',
    title: 'The Evergreen Protector',
    storyFragment:
      'While winter strips the birch and maple, Giizhik keeps its green boughs to shelter small creatures and offer soothing tea.',
    culturalNote:
      'Cedar is one of the four sacred medicines, associated with protection and purification.',
  },
  {
    id: 'stone_match',
    symbolId: 'stone',
    language: 'Lakota',
    term: 'Íŋyaŋ',
    phonetic: 'EEN-yahn',
    meaning: 'Grandfather Stone',
    title: 'Memory Older Than Rivers',
    storyFragment:
      'Íŋyaŋ was present before the mountains rose; holding a smooth stone reminds a traveler to breathe and endure.',
    culturalNote:
      'Stones are honored as elder witnesses carrying the patient memory of the land.',
  },
  {
    id: 'cascade_streak',
    language: 'Cree',
    term: 'Tâpiskôc',
    phonetic: 'TAH-pis-kohtch',
    meaning: 'Connected in Flow',
    title: 'One Ripple Moves the Next',
    storyFragment:
      'When spring thaw reaches the creek, each melting drift releases the next—teaching that patient momentum compounds.',
    culturalNote:
      'Earned by chaining a 2x or higher avalanche cascade on a single spin.',
  },
  {
    id: 'coyote_shuffle',
    language: 'Lakota',
    term: 'Wóškate',
    phonetic: 'WOH-shkah-teh',
    meaning: 'Playful Turning',
    title: 'Coyote’s Second Look',
    storyFragment:
      'When a path looks closed, Coyote kicks dust across the trail and reveals another way around the ridge.',
    culturalNote:
      'Triggered when Coyote reshuffles a non-winning board for a second chance.',
  },
  {
    id: 'nanabozho_transform',
    language: 'Ojibwemowin',
    term: 'Aanjigone',
    phonetic: 'AHN-jih-goh-neh',
    meaning: 'Transformation of Form',
    title: 'Stone Turns Wild',
    storyFragment:
      'Nanabozho taps ordinary river stones and awakens the trickster spark within them, turning stillness into motion.',
    culturalNote:
      'Triggered when 2+ Nanabozho symbols transform Grandfather Stones into Coyote Wilds.',
  },
];

export const ORAL_TRADITION_STORAGE_KEY = 'mountain-fortune-trickster-codex';

export interface CodexPersistenceState {
  unlockedIds: StoryTriggerId[];
  encounters: Record<string, number>;
  narrativeSteps: number;
}

const DEFAULT_CODEX_STATE: CodexPersistenceState = {
  unlockedIds: [],
  encounters: {},
  narrativeSteps: 0,
};

export class OralTraditionSystem {
  private state: CodexPersistenceState;

  constructor() {
    this.state = this.loadState();
  }

  private loadState(): CodexPersistenceState {
    try {
      const raw = localStorage.getItem(ORAL_TRADITION_STORAGE_KEY);
      if (!raw) return { ...DEFAULT_CODEX_STATE };
      const parsed = JSON.parse(raw) as Partial<CodexPersistenceState>;
      return {
        unlockedIds: Array.isArray(parsed.unlockedIds) ? (parsed.unlockedIds as StoryTriggerId[]) : [],
        encounters: parsed.encounters && typeof parsed.encounters === 'object' ? parsed.encounters : {},
        narrativeSteps: typeof parsed.narrativeSteps === 'number' ? parsed.narrativeSteps : 0,
      };
    } catch {
      return { ...DEFAULT_CODEX_STATE };
    }
  }

  private saveState(): void {
    try {
      localStorage.setItem(ORAL_TRADITION_STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Ignore storage failures
    }
  }

  getAllEntries(): OralTraditionEntry[] {
    return ORAL_TRADITION_CODEX;
  }

  getState(): CodexPersistenceState {
    return {
      unlockedIds: [...this.state.unlockedIds],
      encounters: { ...this.state.encounters },
      narrativeSteps: this.state.narrativeSteps,
    };
  }

  getProgressPercentage(): number {
    return Math.round((this.state.unlockedIds.length / ORAL_TRADITION_CODEX.length) * 100);
  }

  recordEvent(triggerId: StoryTriggerId): { entry: OralTraditionEntry; isNewlyUnlocked: boolean } | null {
    const entry = ORAL_TRADITION_CODEX.find((item) => item.id === triggerId);
    if (!entry) return null;

    const isNewlyUnlocked = !this.state.unlockedIds.includes(triggerId);
    if (isNewlyUnlocked) {
      this.state.unlockedIds = [...this.state.unlockedIds, triggerId];
    }
    this.state.encounters = {
      ...this.state.encounters,
      [triggerId]: (this.state.encounters[triggerId] || 0) + 1,
    };
    this.state.narrativeSteps += 1;
    this.saveState();

    return { entry, isNewlyUnlocked };
  }

  resolveTriggerFromMatches(
    matches: CascadeMatch[],
    cascadeMultiplier: number,
    modifierEvent: ModifierEvent | null
  ): { entry: OralTraditionEntry; isNewlyUnlocked: boolean } | null {
    if (modifierEvent) {
      return this.recordEvent(modifierEvent.type);
    }

    if (cascadeMultiplier >= 2 && matches.length > 0) {
      const cascadeRes = this.recordEvent('cascade_streak');
      // If cascade_streak is already unlocked, prioritize unlocking any newly matched symbol story
      if (cascadeRes && !cascadeRes.isNewlyUnlocked) {
        for (const match of matches) {
          const symbolTrigger = `${match.symbol.id}_match` as StoryTriggerId;
          if (!this.state.unlockedIds.includes(symbolTrigger)) {
            return this.recordEvent(symbolTrigger);
          }
        }
      }
      if (cascadeRes) return cascadeRes;
    }

    if (matches.length > 0) {
      // Prefer trickster symbols or newly unlocked entries
      const sorted = [...matches].sort((a, b) => b.symbol.payout - a.symbol.payout);
      for (const match of sorted) {
        const triggerId = `${match.symbol.id}_match` as StoryTriggerId;
        if (!this.state.unlockedIds.includes(triggerId)) {
          return this.recordEvent(triggerId);
        }
      }
      const primaryTrigger = `${sorted[0].symbol.id}_match` as StoryTriggerId;
      return this.recordEvent(primaryTrigger);
    }

    return null;
  }
}
