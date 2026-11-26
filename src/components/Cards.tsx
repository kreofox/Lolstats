import type { ChampionStat, DuoPartner, Match, Rank } from '../types/lol';
import {
  gamesText, lossesText, nextRank, summarize, tierLetter, tierTitle, winrate, winsText,
} from '../format';

const resultOf = (m: Match) => (m.remake ? 'remake' : m.win ? 'win' : 'loss');

export function ChampIcon({ src, label }: { src: string; label: string }) {
  return (
    <div className="champ-icon">
      <span>{label.slice(0, 2)}</span>
      {src && (
        <img src={src} alt="" onError={(e) => (e.currentTarget.style.display = 'none')} />
      )}
    </div>
  );
}

export function RankIcon({ tier, division }: { tier: string; division?: string }) {
  const key = tier.toUpperCase();
  const mark = division?.[0] ?? tierLetter({ tier, rank: division ?? '', queueType: '', lp: 0, wins: 0, losses: 0 });

  return (
    <div className="rank-icon" role="img" aria-label={`${tier} rank`}>
      <span>{mark}</span>
      <img
        src={`./ranks/${key.toLowerCase()}.svg`}
        alt=""
        onError={(event) => (event.currentTarget.style.display = 'none')}
      />
    </div>
  );
}

const RING_R = 40;
const RING_LEN = 2 * Math.PI * RING_R;

function WinRing({ wins, losses }: { wins: number; losses: number }) {
  const total = wins + losses;
  const share = total === 0 ? 0 : wins / total;
  const wr = winrate(wins, losses);
  return (
    <div className="donut">
      <svg
        width="96"
        height="96"
        viewBox="0 0 96 96"
        role="img"
        aria-label={`Win rate ${wr}%: ${winsText(wins)}, ${lossesText(losses)}`}
      >
        <circle className="donut-loss" cx="48" cy="48" r={RING_R} />
        <circle
          className="donut-win"
          cx="48"
          cy="48"
          r={RING_R}
          strokeDasharray={`${RING_LEN * share} ${RING_LEN}`}
        />
      </svg>
      <div className="donut-center">
        <b>{wr}%</b>
        <span>{gamesText(total)}</span>
      </div>
    </div>
  );
}

export function RankCard({ title, rank }: { title: string; rank?: Rank }) {
  if (!rank) {
    return (
      <section className="card compact">
        <h4>{title}</h4>
        <span className="muted">Unranked</span>
      </section>
    );
  }

  const next = nextRank(rank);
  const progress = Math.min(100, Math.max(0, rank.lp));
  return (
    <section className="card">
      <h4>{title}</h4>
      <div className="rank-row">
        <RankIcon tier={rank.tier} division={rank.rank} />
        <div>
          <div className="rank-name">{tierTitle(rank)}</div>
          <div className="muted">{rank.lp} LP</div>
        </div>
      </div>
      {next && (
        <div className="rank-progress">
          <div className="bar"><i style={{ width: `${progress}%` }} /></div>
          <span className="muted">
            {rank.lp >= 100 ? 'Promotion series' : `${100 - rank.lp} LP to ${next}`}
          </span>
        </div>
      )}
      <div className="rank-split">
        <WinRing wins={rank.wins} losses={rank.losses} />
        <div className="rank-wl">
          <span className="wl-win">{winsText(rank.wins)}</span>
          <span className="wl-loss">{lossesText(rank.losses)}</span>
        </div>
      </div>
    </section>
  );
}

export function ChampionsCard({ stats }: { stats: ChampionStat[] }) {
  return (
    <section className="card">
      <h4>Favorite champions</h4>
      {stats.length === 0 && <p className="muted">No data</p>}
      {stats.map((c) => (
        <div className="champ-row" key={c.name}>
          <ChampIcon src={c.icon} label={c.name} />
          <div className="grow">
            <div className="champ-line">
              <b>{c.name}</b>
              {c.mastery ? (
                <span className="mastery-chip" title={`Mastery level ${c.mastery}`}>
                  M{c.mastery}
                </span>
              ) : null}
            </div>
            <div className="muted">{gamesText(c.games)}</div>
          </div>
          <div className="champ-wr">
            <b className="wr">{c.winrate}%</b>
            <div className="mini-bar" aria-hidden="true"><i style={{ width: `${c.winrate}%` }} /></div>
          </div>
        </div>
      ))}
    </section>
  );
}

// Shown only when there is something to show
export function DuoCard({ partners, matchCount }: { partners: DuoPartner[]; matchCount: number }) {
  return (
    <section className="card">
      <h4>Duo partners</h4>
      <p className="muted duo-subtitle">Players with more than 15 games together · {matchCount} matches loaded</p>
      {partners.length === 0 ? (
        <p className="muted duo-empty">No qualifying duo partners found in the loaded matches yet. Load more matches to check.</p>
      ) : (
        partners.map((partner) => (
          <div className="duo-row" key={partner.puuid}>
            <span className="duo-avatar" aria-hidden="true">
              {partner.name.slice(0, 1).toUpperCase() || '?'}
            </span>
            <div className="grow">
              <b>{partner.name}</b>
              {partner.tag && <div className="muted">#{partner.tag}</div>}
            </div>
            <span className="duo-games">{gamesText(partner.games)}</span>
          </div>
        ))
      )}
    </section>
  );
}

export function SummaryCard({ matches }: { matches: Match[] }) {
  const s = summarize(matches);
  const form = matches.slice(0, 20);
  return (
    <section className="card">
      <h4>Last {matches.length} matches</h4>
      <div className="summary-grid">
        <div>
          <div className="big">{s.winrate}%</div>
          <div className="muted">{winsText(s.wins)} · {lossesText(s.losses)}</div>
        </div>
        <div>
          <div
            className="form-dots"
            role="img"
            aria-label={`Results, newest first: ${form.map(resultOf).join(', ')}`}
          >
            {form.map((m) => (
              <span key={m.id} className={'form-dot ' + resultOf(m)} />
            ))}
          </div>
          <div className="muted">Newest first</div>
        </div>
        <div>
          <div className="big avg">{s.k} / {s.d} / {s.a}</div>
          <div className="muted">Average kills / deaths / assists</div>
        </div>
        <div>
          <div className="big gold">{s.ratio}</div>
          <div className="muted">KDA</div>
        </div>
      </div>
    </section>
  );
}