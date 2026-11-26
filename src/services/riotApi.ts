import type {
  ItemInfo, MasteryMap, Match, Platform, Profile, RawMatch, RuneInfo, SpellInfo,
} from '../types/lol';
import { rankLabel } from '../format';

interface DDItem {
  name: string;
  description: string;
  plaintext: string;
  stats: Record<string, number>;
  gold?: { total: number };
}

interface DD {
  version: string;
  names: Record<string, string>; // id -> display name
  byKey: Record<number, string>; // numeric key -> id
  items: Record<number, DDItem>;
  spells: Record<number, SpellInfo>;
  runes: Record<number, RuneInfo>;
}

const normalizeRuneName = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '');
const runeIconAliases: Record<string, string> = {
  legendhaste: 'legendhasterune',
};
const runeAssetUrls = import.meta.glob<string>('../assets/Runes_Assets/*.png', {
  eager: true,
  import: 'default',
  query: '?url',
});
const localRuneIcons: Record<string, { url: string; priority: number }> = {};

for (const [path, url] of Object.entries(runeAssetUrls)) {
  const filename = path.slice(path.lastIndexOf('/') + 1).replace(/(?:\.png)+$/i, '');
  const key = normalizeRuneName(filename);
  const priority = (filename.includes(' ') ? 2 : 0) + (path.toLowerCase().endsWith('.png.png') ? 0 : 1);
  if (!localRuneIcons[key] || priority > localRuneIcons[key].priority) {
    localRuneIcons[key] = { url, priority };
  }
}

const localRuneIcon = (name: string) => {
  const key = normalizeRuneName(name);
  return localRuneIcons[runeIconAliases[key] ?? key]?.url;
};

let cache: DD | null = null;

const ITEM_STAT_LABELS: Record<string, { label: string; percent?: boolean }> = {
  FlatHPPoolMod: { label: 'Health' },
  PercentHPPoolMod: { label: 'Health', percent: true },
  FlatMPPoolMod: { label: 'Mana' },
  PercentMPPoolMod: { label: 'Mana', percent: true },
  FlatArmorMod: { label: 'Armor' },
  PercentArmorMod: { label: 'Armor', percent: true },
  FlatPhysicalDamageMod: { label: 'Attack Damage' },
  PercentPhysicalDamageMod: { label: 'Attack Damage', percent: true },
  FlatMagicDamageMod: { label: 'Ability Power' },
  PercentMagicDamageMod: { label: 'Ability Power', percent: true },
  FlatMovementSpeedMod: { label: 'Move Speed' },
  PercentMovementSpeedMod: { label: 'Move Speed', percent: true },
  FlatAttackSpeedMod: { label: 'Attack Speed', percent: true },
  PercentAttackSpeedMod: { label: 'Attack Speed', percent: true },
  FlatCritChanceMod: { label: 'Critical Strike Chance', percent: true },
  PercentCritChanceMod: { label: 'Critical Strike Chance', percent: true },
  FlatSpellBlockMod: { label: 'Magic Resist' },
  PercentSpellBlockMod: { label: 'Magic Resist', percent: true },
  FlatCooldownMod: { label: 'Cooldown Reduction', percent: true },
  FlatHPRegenMod: { label: 'Health Regen' },
  PercentHPRegenMod: { label: 'Health Regen', percent: true },
  FlatMPRegenMod: { label: 'Mana Regen' },
  PercentMPRegenMod: { label: 'Mana Regen', percent: true },
  PercentLifeStealMod: { label: 'Life Steal', percent: true },
  FlatLifeStealMod: { label: 'Life Steal', percent: true },
  FlatTenacityMod: { label: 'Tenacity', percent: true },
  PercentTenacityMod: { label: 'Tenacity', percent: true },
  FlatGoldPer10Mod: { label: 'Gold per 10 seconds' },
};

const STAT_SHARDS: Record<number, RuneInfo> = {
  5001: {
    name: 'Health Scaling',
    icon: 'https://ddragon.leagueoflegends.com/cdn/img/perk-images/StatMods/StatModsHealthScalingIcon.png',
    description: '+10-180 Health (based on level)',
  },
  5002: {
    name: 'Armor',
    icon: 'https://ddragon.leagueoflegends.com/cdn/img/perk-images/StatMods/StatModsArmorIcon.png',
    description: '+6 Armor',
  },
  5003: {
    name: 'Magic Resist',
    icon: 'https://ddragon.leagueoflegends.com/cdn/img/perk-images/StatMods/StatModsMagicResIcon.png',
    description: '+8 Magic Resist',
  },
  5005: {
    name: 'Attack Speed',
    icon: 'https://ddragon.leagueoflegends.com/cdn/img/perk-images/StatMods/StatModsAttackSpeedIcon.png',
    description: '+10% Attack Speed',
  },
  5007: {
    name: 'Ability Haste',
    icon: 'https://ddragon.leagueoflegends.com/cdn/img/perk-images/StatMods/StatModsCDRScalingIcon.png',
    description: '+8 Ability Haste',
  },
  5008: {
    name: 'Adaptive Force',
    icon: 'https://ddragon.leagueoflegends.com/cdn/img/perk-images/StatMods/StatModsAdaptiveForceIcon.png',
    description: '+9 Adaptive Force',
  },
};

function itemDescription(html: string) {
  const withBreaks = html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:mainText|stats|passive|active|rules|rarityGem|rarityMythic|rarityGeneric|ornnBonus)\s*>/gi, '\n');
  const text = new DOMParser().parseFromString(withBreaks, 'text/html').body.textContent ?? '';
  return text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

function itemStats(stats: Record<string, number> = {}) {
  return Object.entries(stats).flatMap(([key, value]) => {
    const format = ITEM_STAT_LABELS[key];
    if (!format || !value) return [];
    const amount = format.percent ? `${Math.round(value * 100)}%` : value.toLocaleString();
    return [{ label: format.label, value: `${value > 0 ? '+' : ''}${amount}` }];
  });
}

async function loadDD(): Promise<DD> {
  if (cache) return cache;
  try {
    const versions: string[] = await (
      await fetch('https://ddragon.leagueoflegends.com/api/versions.json')
    ).json();
    const version = versions[0];
    const base = `https://ddragon.leagueoflegends.com/cdn/${version}/img`;
    const [json, itemResponse, spellResponse, runeResponse] = await Promise.all([
      fetch(`https://ddragon.leagueoflegends.com/cdn/${version}/data/en_US/champion.json`)
        .then((response) => response.json()),
      fetch(`https://ddragon.leagueoflegends.com/cdn/${version}/data/en_US/item.json`),
      fetch(`https://ddragon.leagueoflegends.com/cdn/${version}/data/en_US/summoner.json`),
      fetch(`https://ddragon.leagueoflegends.com/cdn/${version}/data/en_US/runesReforged.json`),
    ]);
    const names: Record<string, string> = {};
    const byKey: Record<number, string> = {};
    for (const c of Object.values<{ key: string; id: string; name: string }>(json.data)) {
      names[c.id] = c.name;
      byKey[Number(c.key)] = c.id;
    }
    let items: Record<number, DDItem> = {};
    if (itemResponse.ok) {
      const itemJson = await itemResponse.json();
      items = Object.fromEntries(
        Object.entries<DDItem>(itemJson.data).map(([id, item]) => [
          Number(id),
          { ...item, description: itemDescription(item.description) },
        ]),
      );
    } else {
      console.error(`[riotApi] item data request failed: HTTP ${itemResponse.status}`);
    }
    let spells: Record<number, SpellInfo> = {};
    if (spellResponse.ok) {
      const spellJson = await spellResponse.json();
      spells = Object.fromEntries(
        Object.values<{ key: string; name: string; image: { full: string } }>(spellJson.data).map((spell) => [
          Number(spell.key),
          {
            name: spell.name,
            icon: `https://ddragon.leagueoflegends.com/cdn/${version}/img/spell/${spell.image.full}`,
          },
        ]),
      );
    } else {
      console.error(`[riotApi] summoner spell data request failed: HTTP ${spellResponse.status}`);
    }
    let runes: Record<number, RuneInfo> = {};
    if (runeResponse.ok) {
      const runeJson: {
        id: number;
        name: string;
        icon: string;
        slots: {
          runes: { id: number; name: string; icon: string; longDesc?: string; shortDesc?: string }[];
        }[];
      }[] = await runeResponse.json();
      const runeEntries: [number, RuneInfo][] = [];
      for (const style of runeJson) {
        runeEntries.push([style.id, {
          name: style.name,
          icon: localRuneIcon(style.name) ?? `${base}/${style.icon}`,
          description: '',
        }]);
        for (const slot of style.slots) {
          for (const rune of slot.runes) {
            runeEntries.push([rune.id, {
              name: rune.name,
              icon: localRuneIcon(rune.name) ?? `${base}/${rune.icon}`,
              description: itemDescription(rune.longDesc ?? rune.shortDesc ?? ''),
            }]);
          }
        }
      }
      runes = Object.fromEntries(runeEntries);
    } else {
      console.error(`[riotApi] rune data request failed: HTTP ${runeResponse.status}`);
    }
    cache = { version, names, byKey, items, spells, runes };
    return cache;
  } catch {
    return { version: '14.1.1', names: {}, byKey: {}, items: {}, spells: {}, runes: {} };
  }
}

function mapMatches(raw: RawMatch[] | undefined, dd: DD): Match[] {
  if (!Array.isArray(raw)) {
    console.warn('[riotApi] matches is not an array:', raw);
    return [];
  }
  const base = `https://ddragon.leagueoflegends.com/cdn/${dd.version}/img`;
  const champIcon = (id: string) => `${base}/champion/${id}.png`;
  const itemIcon = (id: number) => (id ? `${base}/item/${id}.png` : null);
  const itemInfo = (id: number): ItemInfo | null => {
    if (!id) return null;
    const item = dd.items[id];
    return {
      id,
      icon: itemIcon(id) ?? '',
      name: item?.name ?? `Item ${id}`,
      description: item?.description ?? '',
      plaintext: item?.plaintext ?? '',
      stats: itemStats(item?.stats),
      totalPrice: item?.gold?.total ?? null,
    };
  };

  return raw.map((m) => ({
    ...m,
    championName: dd.names[m.championName] ?? m.championName,
    icon: champIcon(m.championName),
    players: (m.players ?? []).map((p) => ({
      puuid: p.puuid,
      name: p.name,
      tag: p.tag,
      teamId: p.teamId,
      championName: dd.names[p.championName] ?? p.championName,
      icon: champIcon(p.championName),
      level: p.champLevel,
      spells: [dd.spells[p.spell1Id] ?? null, dd.spells[p.spell2Id] ?? null],
      runes: p.runes
        ? {
            primaryStyle: dd.runes[p.runes.primaryStyleId] ?? null,
            primaryPerks: p.runes.primaryPerkIds.map((id) => dd.runes[id] ?? null),
            secondaryStyle: p.runes.secondaryStyleId
              ? dd.runes[p.runes.secondaryStyleId] ?? null
              : null,
            secondaryPerks: p.runes.secondaryPerkIds.map((id) => dd.runes[id] ?? null),
            statShards: p.runes.statPerks?.flatMap((id) => STAT_SHARDS[id] ? [STAT_SHARDS[id]] : []) ?? [],
          }
        : null,
      kills: p.kills,
      deaths: p.deaths,
      assists: p.assists,
      cs: p.cs,
      gold: p.gold,
      kp: p.kp,
      vision: p.vision,
      items: (p.items ?? []).map(itemInfo),
    })),
    teams: (m.teams ?? []).map((t) => ({
      ...t,
      bans: (t.bans ?? []).map((k) => (dd.byKey[k] ? champIcon(dd.byKey[k]) : '')),
    })),
  }));
}

export async function fetchProfile(riotId: string, platform: Platform): Promise<Profile> {
  const res = await window.riot.getProfile(riotId, platform);
  if (!res.ok || !res.data) throw new Error(res.error ?? 'UNKNOWN');
  const raw = res.data;
  const dd = await loadDD();

  if (!raw.account || !raw.summoner) {
    console.error('[riotApi] account/summoner missing in response:', raw);
    throw new Error('UNKNOWN');
  }

  const mastery: MasteryMap = {};
  if (Array.isArray(raw.mastery)) {
    for (const c of raw.mastery) mastery[c.championId] = { level: c.level, points: c.points };
  } else {
    console.warn('[riotApi] mastery is not an array:', raw.mastery);
  }

  return {
    puuid: raw.account.puuid,
    platform,
    name: raw.account.gameName,
    tag: raw.account.tagLine,
    level: raw.summoner.level,
    iconUrl: `https://ddragon.leagueoflegends.com/cdn/${dd.version}/img/profileicon/${raw.summoner.profileIconId}.png`,
    ranks: raw.ranks,
    mastery,
    matches: mapMatches(raw.matches, dd),
  };
}

export async function fetchMoreMatches(p: Profile, count: number): Promise<Match[]> {
  const res = await window.riot.getMatches(p.puuid, p.platform, p.matches.length, count);
  if (!res.ok || !res.data) throw new Error(res.error ?? 'UNKNOWN');
  return mapMatches(res.data, await loadDD());
}

// puuid -> "Silver III" / "Unranked". Players whose lookup failed are left out.
export async function fetchRanks(
  platform: Platform,
  puuids: string[]
): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  const res = await window.riot.getRanks(platform, puuids);
  if (!res.ok || !res.data) return out;
  for (const [id, r] of Object.entries(res.data)) {
    out[id] = r ? rankLabel(r.tier, r.rank) : 'Unranked';
  }
  return out;
}

export function errorText(code: string): string {
  switch (code) {
    case 'BAD_KEY': return 'Riot rejected the API key (403): it is invalid, expired, or the app has no access to this API (APIS tab on the developer portal).';
    case 'NOT_FOUND': return 'Player not found. Check the Riot ID and region.';
    case 'RATE_LIMIT': return 'Too many requests. Please wait a minute.';
    case 'BAD_RIOT_ID': return 'Enter a Riot ID in the format Name#TAG.';
    case 'BAD_REGION': return 'Unknown region.';
    default: return `Error: ${code}`;
  }
}
