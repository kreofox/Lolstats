import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Footer, Logo, SearchForm } from '../components/Parts';
import { ChampionsCard, DuoCard, RankCard, SummaryCard } from '../components/Cards';
import { MatchRow } from '../components/MatchRow';
import { championStats, duoPartners, tierTitle, timeAgo } from '../format';
import type { Profile } from '../types/lol';
import './results-page.css';

// Banner art of the most played champion (Data Dragon)
const SPLASH_URL = 'https://ddragon.leagueoflegends.com/cdn/img/champion/centered';

function CopyIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V6a2 2 0 0 1 2-2h9" />
    </svg>
  );
}

function RefreshIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12a9 9 0 1 1-3-6.7" />
      <path d="M21 4v5h-5" />
    </svg>
  );
}

export default function ProfilePage(props: {
  profile: Profile;
  onSearch: (id: string) => void;
  onRefresh: () => void;
  onBack: () => void;
  onLoadMore: () => void;
  loading: boolean;
  moreLoading: boolean;
  hasMore: boolean;
  error: string;
}) {
  const { profile: p } = props;
  const solo = p.ranks.find((r) => r.queueType === 'RANKED_SOLO_5x5');
  const flex = p.ranks.find((r) => r.queueType === 'RANKED_FLEX_SR');
  const favorites = championStats(p.matches, p.mastery);
  const top = favorites[0];

  const [loadedAt, setLoadedAt] = useState(() => Date.now());
  const [, setTick] = useState(0);
  const [copied, setCopied] = useState(false);
  const wasLoading = useRef(false);

  // "Updated ..." restarts when a search or a refresh finishes without an error
  useEffect(() => {
    if (wasLoading.current && !props.loading && !props.error) setLoadedAt(Date.now());
    wasLoading.current = props.loading;
  }, [props.loading, props.error]);

  // Re-render every 30 s so the "Updated ..." text stays current
  useEffect(() => {
    const id = window.setInterval(() => setTick((n) => n + 1), 30000);
    return () => window.clearInterval(id);
  }, []);

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(`${p.name}#${p.tag}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  const splashStyle = top
    ? ({ '--splash': `url(${SPLASH_URL}/${top.name}_0.jpg)` } as CSSProperties)
    : undefined;

  return (
    <div className="page results">
      <header className="topbar">
        <button className="link logo-btn" onClick={props.onBack}><Logo /></button>
        <SearchForm
          key={p.name + p.tag}
          initial=""
          loading={props.loading}
          onSubmit={props.onSearch}
        />
      </header>

      <main className="profile">
        {props.error && <p className="error">{props.error}</p>}

        <section className="card player" style={splashStyle}>
          <div className="avatar-wrap">
            <div className="avatar">
              {p.iconUrl ? <img src={p.iconUrl} alt="" /> : <span>{p.name[0]}</span>}
            </div>
            <span className="level-badge">Lv {p.level}</span>
          </div>
          <div className="grow player-info">
            <div className="player-name">
              <h2>{p.name} <span className="muted">#{p.tag}</span></h2>
              <button
                type="button"
                className="icon-btn"
                onClick={copyId}
                aria-label={copied ? 'Riot ID copied' : 'Copy Riot ID'}
                title={copied ? 'Copied' : 'Copy Riot ID'}
              >
                <CopyIcon />
              </button>
              {copied && <span className="muted">Copied</span>}
            </div>
            <div className="tags">
              <span className="tag">{p.platform}</span>
              {solo && <span className="tag">{tierTitle(solo)} · {solo.lp} LP</span>}
            </div>
          </div>
          <div className="player-actions">
            <button
              type="button"
              className="btn-ghost"
              onClick={props.onRefresh}
              disabled={props.loading}
            >
              <RefreshIcon />
              {props.loading ? 'Refreshing…' : 'Refresh'}
            </button>
            <span className="muted">Updated {timeAgo(loadedAt)}</span>
          </div>
        </section>

        <div className="columns">
          <aside>
            <RankCard title="Ranked Solo/Duo" rank={solo} />
            <RankCard title="Ranked Flex" rank={flex} />
            <ChampionsCard stats={favorites} />
            <DuoCard partners={duoPartners(p.matches, p.puuid)} matchCount={p.matches.length} />
          </aside>
          <div>
            <SummaryCard matches={p.matches} />
            {p.matches.map((m) => (
              <MatchRow
                key={m.id}
                m={m}
                platform={p.platform}
                puuid={p.puuid}
                onPlayerSelect={(player) => props.onSearch(
                  player.tag ? `${player.name}#${player.tag}` : player.name,
                )}
              />
            ))}
            {props.hasMore && (
              <div className="more">
                <button className="btn-ghost" onClick={props.onLoadMore} disabled={props.moreLoading}>
                  {props.moreLoading ? 'Loading…' : 'Load 5 more matches'}
                </button>
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}