const { RIOT_API_KEY } = require('./config.cjs');

// platform (region chips) -> [platform host, regional host]
const PLATFORMS = {
  EUW: ['euw1', 'europe'],
  EUNE: ['eun1', 'europe'],
  TR: ['tr1', 'europe'],
  RU: ['ru', 'europe'],
  NA: ['na1', 'americas'],
  BR: ['br1', 'americas'],
  KR: ['kr', 'asia'],
  JP: ['jp1', 'asia'],
};

// Games shorter than this are remakes (not counted in stats)
const REMAKE_MAX_SEC = 240;

async function call(host, pathname) {
  const res = await fetch(`https://${host}.api.riotgames.com${pathname}`, {
    headers: { 'X-Riot-Token': RIOT_API_KEY },
  });
  if (res.status === 404) throw new Error('NOT_FOUND');
  if (res.status === 401 || res.status === 403) throw new Error('BAD_KEY');
  if (res.status === 429) throw new Error('RATE_LIMIT');
  if (!res.ok) throw new Error(`HTTP_${res.status}`);
  return res.json();
}

function pair(platform) {
  const p = PLATFORMS[platform];
  if (!p) throw new Error('BAD_REGION');
  return p;
}

const csOf = (p) => (p.totalMinionsKilled || 0) + (p.neutralMinionsKilled || 0);

function buildMatch(id, m, puuid) {
  const info = m.info;
  const parts = info.participants;
  const me = parts.find((p) => p.puuid === puuid);
  if (!me) return null;

  const teamSum = (teamId, key) =>
    parts.filter((p) => p.teamId === teamId).reduce((a, p) => a + (p[key] || 0), 0);

  // kill participation, %
  const kpOf = (p) => {
    const teamKills = teamSum(p.teamId, 'kills');
    return teamKills > 0 ? Math.round(((p.kills + p.assists) / teamKills) * 100) : 0;
  };

  const durationSec = info.gameDuration;

  return {
    id,
    win: me.win,
    remake: durationSec < REMAKE_MAX_SEC,
    championId: me.championId,
    championName: me.championName, // Data Dragon id; the UI maps it to a display name
    kills: me.kills,
    deaths: me.deaths,
    assists: me.assists,
    cs: csOf(me),
    kp: kpOf(me),
    durationSec,
    queueId: info.queueId,
    timestamp: info.gameEndTimestamp || info.gameCreation,
    players: parts.map((p) => ({
      puuid: p.puuid,
      name: p.riotIdGameName || p.summonerName || '',
      tag: p.riotIdTagline || '',
      championId: p.championId,
      championName: p.championName,
      champLevel: p.champLevel,
      teamId: p.teamId,
      spell1Id: p.summoner1Id,
      spell2Id: p.summoner2Id,
      runes: (() => {
        const primary = p.perks?.styles?.find((style) => style.description === 'primaryStyle');
        const secondary = p.perks?.styles?.find((style) => style.description === 'subStyle');
        return primary && secondary
          ? {
              primaryStyleId: primary.style,
              primaryPerkIds: primary.selections.map((selection) => selection.perk),
              secondaryStyleId: secondary.style,
              secondaryPerkIds: secondary.selections.map((selection) => selection.perk),
              statPerks: p.perks.statPerks
                ? [p.perks.statPerks.offense, p.perks.statPerks.flex, p.perks.statPerks.defense]
                : [],
            }
          : null;
      })(),
      kills: p.kills,
      deaths: p.deaths,
      assists: p.assists,
      cs: csOf(p),
      gold: p.goldEarned,
      kp: kpOf(p),
      vision: p.visionScore,
      items: [p.item0, p.item1, p.item2, p.item3, p.item4, p.item5, p.item6],
    })),
    teams: (info.teams || []).map((t) => ({
      teamId: t.teamId,
      win: t.win,
      kills: teamSum(t.teamId, 'kills'),
      deaths: teamSum(t.teamId, 'deaths'),
      assists: teamSum(t.teamId, 'assists'),
      objectives: {
        tower: t.objectives?.tower?.kills ?? 0,
        inhibitor: t.objectives?.inhibitor?.kills ?? 0,
        baron: t.objectives?.baron?.kills ?? 0,
        dragon: t.objectives?.dragon?.kills ?? 0,
        herald: t.objectives?.riftHerald?.kills ?? 0,
      },
      bans: (t.bans || []).map((b) => b.championId),
    })),
  };
}

async function fetchMatches(region, puuid, start, count) {
  const ids = await call(
    region,
    `/lol/match/v5/matches/by-puuid/${puuid}/ids?start=${start}&count=${count}`
  );
  const list = await Promise.all(
    ids.map(async (id) => buildMatch(id, await call(region, `/lol/match/v5/matches/${id}`), puuid))
  );
  return list.filter(Boolean);
}

async function getProfile(riotId, platform) {
  const [plat, region] = pair(platform);

  const [gameName, tagLine] = String(riotId).split('#');
  if (!gameName || !tagLine) throw new Error('BAD_RIOT_ID');

  const account = await call(
    region,
    `/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName.trim())}/${encodeURIComponent(tagLine.trim())}`
  );
  const puuid = account.puuid;

  const [summoner, ranks, mastery, matches] = await Promise.all([
    call(plat, `/lol/summoner/v4/summoners/by-puuid/${puuid}`),
    call(plat, `/lol/league/v4/entries/by-puuid/${puuid}`),
    // mastery is optional: if it fails, the profile still loads
    call(plat, `/lol/champion-mastery/v4/champion-masteries/by-puuid/${puuid}`)
      .then((list) =>
        list.map((c) => ({
          championId: c.championId,
          level: c.championLevel,
          points: c.championPoints,
        }))
      )
      .catch((e) => {
        console.error('[riot] mastery failed:', e.message);
        return [];
      }),
    fetchMatches(region, puuid, 0, 10),
  ]);

  return {
    account: { gameName: account.gameName, tagLine: account.tagLine, puuid },
    summoner: { profileIconId: summoner.profileIconId, level: summoner.summonerLevel },
    ranks: ranks.map((r) => ({
      queueType: r.queueType, // RANKED_SOLO_5x5 / RANKED_FLEX_SR
      tier: r.tier,
      rank: r.rank,
      lp: r.leaguePoints,
      wins: r.wins,
      losses: r.losses,
    })),
    mastery,
    matches,
  };
}

async function getMatches(puuid, platform, start, count) {
  const [, region] = pair(platform);
  if (!/^[\w-]+$/.test(String(puuid))) throw new Error('BAD_RIOT_ID');
  const s = Math.max(0, Number(start) | 0);
  const c = Math.min(20, Math.max(1, Number(count) | 0));
  return fetchMatches(region, puuid, s, c);
}

// puuid -> { tier, rank } (Solo/Duo) or null if unranked. Failed lookups are left out.
async function getRanks(platform, puuids) {
  const [plat] = pair(platform);
  const list = Array.isArray(puuids) ? puuids.slice(0, 10) : [];
  const out = {};
  await Promise.all(
    list.map(async (id) => {
      if (!/^[\w-]+$/.test(String(id))) return;
      try {
        const entries = await call(plat, `/lol/league/v4/entries/by-puuid/${id}`);
        const solo = entries.find((e) => e.queueType === 'RANKED_SOLO_5x5');
        out[id] = solo ? { tier: solo.tier, rank: solo.rank } : null;
      } catch {
        /* left out */
      }
    })
  );
  return out;
}

module.exports = { getProfile, getMatches, getRanks, PLATFORMS };
