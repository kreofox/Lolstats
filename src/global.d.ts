interface RiotResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

interface Window {
  riot: {
    getProfile(
      riotId: string,
      platform: string
    ): Promise<RiotResult<import('./types/lol').RawProfile>>;
    getMatches(
      puuid: string,
      platform: string,
      start: number,
      count: number
    ): Promise<RiotResult<import('./types/lol').RawMatch[]>>;
    getRanks(
      platform: string,
      puuids: string[]
    ): Promise<RiotResult<Record<string, { tier: string; rank: string } | null>>>;
  };
}
