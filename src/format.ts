import type { ChampionStat, DuoPartner, MasteryMap, Match, Rank } from './types/lol';

const TIERS: Record<string, string> = {
  IRON: 'Iron', BRONZE: 'Bronze', SILVER: 'Silver', GOLD: 'Gold',
  PLATINUM: 'Platinum', EMERALD: 'Emerald', DIAMOND: 'Diamond',
  MASTER: 'Master', GRANDMASTER: 'Grandmaster', CHALLENGER: 'Challenger',
};
const APEX = ['MASTER', 'GRANDMASTER', 'CHALLENGER'];
const TIER_ORDER = [
  'IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND', 'MASTER',
];
const DIVISIONS = ['IV', 'III', 'II', 'I'];

const QUEUES: Record<number, string> = {
  420: 'Ranked, Solo/Duo', 440: 'Ranked, Flex', 400: 'Normal, Draft',
  430: 'Normal, Blind', 450: 'ARAM', 490: 'Quickplay', 1700: 'Arena',
};

export const queueName = (id: number) => QUEUES[id] ?? 'Other mode';

export const tierLetter = (r: Rank) => (TIERS[r.tier] ?? r.tier)[0];

export const tierTitle = (r: Rank) =>
  `${TIERS[r.tier] ?? r.tier}${APEX.includes(r.tier) ? '' : ' ' + r.rank}`;

export const rankLabel = (tier: string, division: string) =>
  `${TIERS[tier] ?? tier}${APEX.includes(tier) ? '' : ' ' + division}`;

// Name of the next division, e.g. "Silver III" -> "Silver II". null for Master and above.
export function nextRank(r: Rank): string | null {
  if (APEX.includes(r.tier)) return null;
  const division = DIVISIONS.indexOf(r.rank);
  const tier = TIER_ORDER.indexOf(r.tier);
  if (division < 0 || tier < 0) return null;
  if (division < DIVISIONS.length - 1) return `${TIERS[r.tier]} ${DIVISIONS[division + 1]}`;
  const next = TIER_ORDER[tier + 1];
  if (!next) return null;
  return APEX.includes(next) ? TIERS[next] : `${TIERS[next]} IV`;
}

export const formatGold = (g: number) => `${(g / 1000).toFixed(1)}k`;

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
export const winsText = (n: number) => count(n, 'win', 'wins');
export const lossesText = (n: number) => count(n, 'loss', 'losses');
export const gamesText = (n: number) => count(n, 'game', 'games');

export const winrate = (w: number, l: number) =>
  w + l === 0 ? 0 : Math.round((w / (w + l)) * 100);

export const kdaRatio = (k: number, d: number, a: number) =>
  ((k + a) / Math.max(1, d)).toFixed(1);

export const csPerMin = (cs: number, durationSec: number) =>
  durationSec > 0 ? (cs / (durationSec / 60)).toFixed(1) : '0.0';

export function formatDuration(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function timeAgo(ts: number) {
  const min = Math.floor((Date.now() - ts) / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? 'Yesterday' : `${d} days ago`;
}

// Remakes are ignored in all statistics
export function summarize(all: Match[]) {
  const matches = all.filter((m) => !m.remake);
  const n = Math.max(1, matches.length);
  const wins = matches.filter((m) => m.win).length;
  const sum = (f: (m: Match) => number) => matches.reduce((a, m) => a + f(m), 0);
  const k = sum((m) => m.kills) / n;
  const d = sum((m) => m.deaths) / n;
  const a = sum((m) => m.assists) / n;
  return {
    games: matches.length,
    wins,
    losses: matches.length - wins,
    winrate: winrate(wins, matches.length - wins),
    k: k.toFixed(1),
    d: d.toFixed(1),
    a: a.toFixed(1),
    ratio: kdaRatio(k, d, a),
  };
}

export function championStats(matches: Match[], mastery: MasteryMap): ChampionStat[] {
  const map = new Map<number, { name: string; icon: string; games: number; wins: number }>();
  for (const m of matches) {
    if (m.remake) continue;
    const s = map.get(m.championId) ?? { name: m.championName, icon: m.icon, games: 0, wins: 0 };
    s.games += 1;
    if (m.win) s.wins += 1;
    map.set(m.championId, s);
  }
  return [...map.entries()]
    .map(([id, s]) => ({
      name: s.name,
      icon: s.icon,
      games: s.games,
      winrate: Math.round((s.wins / s.games) * 100),
      mastery: mastery[id]?.level,
    }))
    .sort((a, b) => b.games - a.games || b.winrate - a.winrate)
    .slice(0, 3);
}

export function duoPartners(matches: Match[], puuid: string): DuoPartner[] {
  const partners = new Map<string, DuoPartner>();
  for (const match of matches) {
    if (match.remake) continue;
    const self = match.players.find((player) => player.puuid === puuid);
    if (!self) continue;

    for (const player of match.players) {
      if (!player.puuid || player.puuid === puuid || player.teamId !== self.teamId) continue;
      const partner = partners.get(player.puuid) ?? {
        puuid: player.puuid,
        name: player.name || 'Unknown player',
        tag: player.tag,
        games: 0,
      };
      partner.games += 1;
      partners.set(player.puuid, partner);
    }
  }
  return [...partners.values()]
    .filter((partner) => partner.games > 15)
    .sort((a, b) => b.games - a.games || a.name.localeCompare(b.name));
}