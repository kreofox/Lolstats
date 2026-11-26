import { useState } from 'react';
import { Footer, Logo, RegionChips, SearchForm } from '../components/Parts';
import type { Platform } from '../types/lol';
import '../search-page.css';

type Recent = { id: string; platform: Platform };

const RECENT_KEY = 'lolstats.recent';
const RECENT_MAX = 4;

function loadRecent(): Recent[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const list: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) return [];
    return list
      .filter(
        (r): r is Recent =>
          !!r && typeof r.id === 'string' && typeof r.platform === 'string',
      )
      .slice(0, RECENT_MAX);
  } catch {
    return [];
  }
}

function storeRecent(list: Recent[]) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch {
    /* storage unavailable: recent searches just won't persist */
  }
}

export default function SearchPage(props: {
  platform: Platform;
  onPlatform: (p: Platform) => void;
  // Resolves to false when the search failed (player not found, API error, ...).
  onSearch: (id: string, platform?: Platform) => Promise<boolean> | void;
  loading: boolean;
  error: string;
}) {
  const { platform, onPlatform, onSearch, loading, error } = props;
  const [recent, setRecent] = useState<Recent[]>(loadRecent);

  // Only successful searches are remembered, so typos do not end up in the list.
  const remember = (id: string, p: Platform) => {
    const next = [
      { id, platform: p },
      ...loadRecent().filter(
        (r) => !(r.id.toLowerCase() === id.toLowerCase() && r.platform === p),
      ),
    ].slice(0, RECENT_MAX);
    storeRecent(next);
    setRecent(next);
  };

  const run = async (id: string, p: Platform) => {
    const ok = await onSearch(id, p);
    const clean = id.trim();
    if (ok !== false && clean.includes('#')) remember(clean, p);
  };

  const openRecent = (r: Recent) => {
    onPlatform(r.platform);
    void run(r.id, r.platform);
  };

  return (
    <div className="page start">
      <header className="topbar">
        <Logo />
        <span className="muted right">Data: Riot Games API</span>
      </header>

      <main className="hero">
        <h1>League of Legends player stats</h1>
        <p className="sub">
          Enter a Riot ID to see rank, match history and favorite champions.
        </p>
        <SearchForm
          initial=""
          loading={loading}
          onSubmit={(id) => void run(id, platform)}
          big
        />
        <RegionChips value={platform} onChange={onPlatform} />
        {error && <p className="error">{error}</p>}
        <p className="hint">
          Your Riot ID is shown next to your name in the game client, e.g. Name#TAG.
        </p>

        {recent.length > 0 && (
          <section className="recent">
            <h2>Recent searches</h2>
            <div className="recent-list">
              {recent.map((r) => {
                const [name, tag] = r.id.split('#');
                return (
                  <button
                    key={`${r.platform}:${r.id}`}
                    type="button"
                    className="recent-chip"
                    onClick={() => openRecent(r)}
                  >
                    <span className="recent-avatar" aria-hidden="true">
                      {name.charAt(0).toUpperCase()}
                    </span>
                    <span>
                      {name}
                      <span className="recent-tag">#{tag}</span>
                    </span>
                    <span className="recent-region">{r.platform}</span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        <section className="features">
          <div className="feature">
            <b>Rank</b>
            <span>Solo/Duo and Flex, LP and win rate.</span>
          </div>
          <div className="feature">
            <b>Match history</b>
            <span>KDA, CS and kill participation for recent games.</span>
          </div>
          <div className="feature">
            <b>Favorite champions</b>
            <span>Most played, mastery and win rate.</span>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
