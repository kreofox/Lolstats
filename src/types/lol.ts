export type Platform = 'EUW' | 'EUNE' | 'NA' | 'KR' | 'TR' | 'RU' | 'BR' | 'JP';
// Regions shown as chips (as in the mockup)
export const PLATFORMS: Platform[] = ['EUW', 'EUNE', 'NA', 'KR', 'TR'];

export interface Rank {
  queueType: string;
  tier: string;
  rank: string;
  lp: number;
  wins: number;
  losses: number;
}

export interface Objectives {
  tower: number;
  inhibitor: number;
  baron: number;
  dragon: number;
  herald: number;
}

// Response from the main process (electron/riot.cjs)
export interface RawPlayer {
  puuid: string;
  name: string;
  tag: string;
  championId: number;
  championName: string; // Data Dragon id, e.g. "MonkeyKing"
  champLevel: number;
  teamId: number;
  spell1Id: number;
  spell2Id: number;
  runes: {
    primaryStyleId: number;
    primaryPerkIds: number[];
    secondaryStyleId: number;
    secondaryPerkIds: number[];
    statPerks?: number[];
  } | null;
  kills: number;
  deaths: number;
  assists: number;
  cs: number;
  gold: number;
  kp: number; // kill participation, %
  vision: number;
  items: number[]; // 6 items + trinket, 0 = empty slot
}

export interface ItemStat {
  label: string;
  value: string;
}

export interface ItemInfo {
  id: number;
  icon: string;
  name: string;
  description: string;
  plaintext: string;
  stats: ItemStat[];
  totalPrice: number | null;
}

export interface SpellInfo {
  name: string;
  icon: string;
}

export interface RuneInfo {
  name: string;
  icon: string;
  description: string;
}

export interface RunePage {
  primaryStyle: RuneInfo | null;
  primaryPerks: (RuneInfo | null)[];
  secondaryStyle: RuneInfo | null;
  secondaryPerks: (RuneInfo | null)[];
  statShards?: RuneInfo[];
}

export interface RawTeam {
  teamId: number;
  win: boolean;
  kills: number;
  deaths: number;
  assists: number;
  objectives: Objectives;
  bans: number[]; // champion ids
}

export interface RawMatch {
  id: string;
  win: boolean;
  remake: boolean; // game shorter than ~4 min: not counted in stats
  championId: number;
  championName: string;
  kills: number;
  deaths: number;
  assists: number;
  cs: number;
  kp: number; // kill participation of the searched player, %
  durationSec: number;
  queueId: number;
  timestamp: number;
  players: RawPlayer[];
  teams: RawTeam[];
}

export interface RawProfile {
  account: { gameName: string; tagLine: string; puuid: string };
  summoner: { profileIconId: number; level: number };
  ranks: Rank[];
  mastery: { championId: number; level: number; points: number }[];
  matches: RawMatch[];
}

// What the UI works with (names and image URLs resolved)
export interface Player {
  puuid: string;
  name: string;
  tag: string;
  teamId: number;
  championName: string;
  icon: string;
  level: number;
  spells: [SpellInfo | null, SpellInfo | null];
  runes: RunePage | null;
  kills: number;
  deaths: number;
  assists: number;
  cs: number;
  gold: number;
  kp: number;
  vision: number;
  items: (ItemInfo | null)[];
}

export interface Team {
  teamId: number;
  win: boolean;
  kills: number;
  deaths: number;
  assists: number;
  objectives: Objectives;
  bans: string[]; // champion icon URLs ('' if unknown)
}

export interface Match extends Omit<RawMatch, 'players' | 'teams'> {
  icon: string;
  players: Player[];
  teams: Team[];
}

export type MasteryMap = Record<number, { level: number; points: number }>;

export interface ChampionStat {
  name: string;
  icon: string;
  games: number;
  winrate: number;
  mastery?: number; // champion mastery level
}

export interface DuoPartner {
  puuid: string;
  name: string;
  tag: string;
  games: number;
}

export interface Profile {
  puuid: string;
  platform: Platform;
  name: string;
  tag: string;
  level: number;
  iconUrl: string;
  ranks: Rank[];
  mastery: MasteryMap;
  matches: Match[];
}
