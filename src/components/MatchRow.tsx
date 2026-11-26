import { useEffect, useId, useRef, useState } from 'react';
import type { SyntheticEvent } from 'react';
import { createPortal } from 'react-dom';
import type { ItemInfo, Match, Platform, Player, RuneInfo, RunePage, Team } from '../types/lol';
import { fetchRanks } from '../services/riotApi';
import { csPerMin, formatDuration, formatGold, kdaRatio, queueName, timeAgo } from '../format';
import { ChampIcon } from './Cards';

const teamName = (id: number) =>
  id === 100 ? 'Blue team' : id === 200 ? 'Red team' : `Team ${id}`;

const hideBroken = (e: SyntheticEvent<HTMLImageElement>) => {
  e.currentTarget.style.display = 'none';
};

function ItemSlot({ item, trinket }: { item: ItemInfo | null; trinket: boolean }) {
  const anchor = useRef<HTMLSpanElement>(null);
  const tooltipId = useId();
  const [bounds, setBounds] = useState<DOMRect | null>(null);
  const isOpen = bounds !== null && item !== null;

  useEffect(() => {
    if (!isOpen) return;
    const updatePosition = () => {
      if (anchor.current) setBounds(anchor.current.getBoundingClientRect());
    };
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [isOpen]);

  const showTooltip = () => {
    if (anchor.current && item) setBounds(anchor.current.getBoundingClientRect());
  };
  const tooltip = isOpen && item && bounds
    ? createPortal(
      <div
        id={tooltipId}
        className="item-tooltip"
        role="tooltip"
        style={{
          left: Math.max(10, Math.min(window.innerWidth - 10, bounds.left + bounds.width / 2)),
          top: bounds.top > 260 ? bounds.top - 8 : bounds.bottom + 8,
          transform: bounds.top > 260 ? 'translate(-50%, -100%)' : 'translateX(-50%)',
        }}
      >
        <div className="item-tooltip-head">
          <img src={item.icon} alt="" onError={hideBroken} />
          <div>
            <strong>{item.name}</strong>
            {item.totalPrice !== null && <span>{formatGold(item.totalPrice)} gold</span>}
          </div>
        </div>
        {item.stats.length > 0 && (
          <div className="item-tooltip-stats">
            {item.stats.map((stat, index) => (
              <span key={`${stat.label}-${index}`}><b>{stat.value}</b> {stat.label}</span>
            ))}
          </div>
        )}
        {item.plaintext && <p className="item-tooltip-summary">{item.plaintext}</p>}
        {item.description && <p className="item-tooltip-description">{item.description}</p>}
      </div>,
      document.body,
    )
    : null;

  return (
    <>
      <span
        ref={anchor}
        className={'item' + (trinket ? ' trinket' : '')}
        tabIndex={item ? 0 : undefined}
        aria-label={item?.name}
        aria-describedby={isOpen ? tooltipId : undefined}
        onMouseEnter={showTooltip}
        onMouseLeave={(event) => {
          if (!event.currentTarget.matches(':focus-visible')) setBounds(null);
        }}
        onFocus={(event) => {
          if (event.currentTarget.matches(':focus-visible')) showTooltip();
        }}
        onBlur={() => setBounds(null)}
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
      >
        {item && <img src={item.icon} alt="" onError={hideBroken} />}
      </span>
      {tooltip}
    </>
  );
}

function Items({ items }: { items: (ItemInfo | null)[] }) {
  return (
    <div className="items">
      {items.map((item, i) => (
        <ItemSlot key={i} item={item} trinket={i === 6} />
      ))}
    </div>
  );
}

function RunePageBranch({
  label, style, perks, highlightFirst = false,
}: {
  label: string;
  style: RuneInfo | null;
  perks: (RuneInfo | null)[];
  highlightFirst?: boolean;
}) {
  return (
    <div className="rune-page-branch">
      <div className="rune-page-heading">
        {style && <img src={style.icon} alt="" onError={hideBroken} />}
        <strong>{label}{style ? ` · ${style.name}` : ''}</strong>
      </div>
      {perks.map((rune, index) => rune && (
        <div
          className={'rune-page-entry' + (highlightFirst && index === 0 ? ' keystone' : '')}
          key={`${rune.name}-${index}`}
        >
          <img src={rune.icon} alt="" onError={hideBroken} />
          <div>
            <strong>{rune.name}</strong>
            {rune.description && <p>{rune.description}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}

function RuneIcon({
  rune, large = false, keystone = false, portraitTrigger = false, runePage,
}: {
  rune: RuneInfo;
  large?: boolean;
  keystone?: boolean;
  portraitTrigger?: boolean;
  runePage?: RunePage;
}) {
  const anchor = useRef<HTMLSpanElement>(null);
  const tooltipId = useId();
  const [bounds, setBounds] = useState<DOMRect | null>(null);
  const isOpen = bounds !== null;

  useEffect(() => {
    if (!isOpen) return;
    const updatePosition = () => {
      if (anchor.current) setBounds(anchor.current.getBoundingClientRect());
    };
    const closeTooltip = () => setBounds(null);
    window.addEventListener('scroll', closeTooltip, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      window.removeEventListener('scroll', closeTooltip, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [isOpen]);

  const showTooltip = () => {
    if (anchor.current) setBounds(anchor.current.getBoundingClientRect());
  };
  const pageWidth = Math.min(640, window.innerWidth - 20);
  const pageAbove = bounds !== null && bounds.top > window.innerHeight / 2;
  const tooltip = isOpen && bounds
    ? createPortal(
      <div
        id={tooltipId}
        className={'item-tooltip rune-tooltip' + (runePage ? ' rune-page-tooltip' : '')}
        role="tooltip"
        style={{
          left: runePage
            ? Math.max(10, Math.min(window.innerWidth - pageWidth - 10, bounds.left + bounds.width / 2 - pageWidth / 2))
            : Math.max(10, Math.min(window.innerWidth - 10, bounds.left + bounds.width / 2)),
          top: runePage
            ? pageAbove ? bounds.top - 8 : bounds.bottom + 8
            : bounds.top > 260 ? bounds.top - 8 : bounds.bottom + 8,
          transform: runePage
            ? pageAbove ? 'translateY(-100%)' : undefined
            : bounds.top > 260 ? 'translate(-50%, -100%)' : 'translateX(-50%)',
        }}
      >
        {runePage ? (
          <div className="rune-page-content">
            <RunePageBranch
              label="Primary"
              style={runePage.primaryStyle}
              perks={runePage.primaryPerks}
              highlightFirst
            />
            <div className="rune-page-secondary">
              <RunePageBranch
                label="Secondary"
                style={runePage.secondaryStyle}
                perks={runePage.secondaryPerks}
              />
              {(runePage.statShards?.length ?? 0) > 0 && (
                <div className="rune-page-shards">
                  <RunePageBranch
                    label="Stat shards"
                    style={null}
                    perks={runePage.statShards ?? []}
                  />
                </div>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="item-tooltip-head">
              <img src={rune.icon} alt="" onError={hideBroken} />
              <strong>{rune.name}</strong>
            </div>
            {rune.description && <p className="item-tooltip-description">{rune.description}</p>}
          </>
        )}
      </div>,
      document.body,
    )
    : null;

  return (
    <>
      <span
        ref={anchor}
        className={
          'rune-slot'
          + (large ? ' rune-style' : '')
          + (keystone ? ' rune-keystone' : '')
          + (portraitTrigger ? ' portrait-rune-trigger' : '')
        }
        tabIndex={0}
        aria-label={portraitTrigger ? 'Champion portrait: show rune page' : rune.name}
        title=""
        aria-describedby={isOpen ? tooltipId : undefined}
        onMouseEnter={showTooltip}
        onMouseLeave={(event) => {
          if (!event.currentTarget.matches(':focus-visible')) setBounds(null);
        }}
        onFocus={(event) => {
          if (event.currentTarget.matches(':focus-visible')) showTooltip();
        }}
        onBlur={() => setBounds(null)}
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          event.stopPropagation();
          if (event.key === 'Enter' || event.key === ' ') event.preventDefault();
        }}
      >
        <img src={rune.icon} alt="" onError={hideBroken} />
      </span>
      {tooltip}
    </>
  );
}

function PlayerRow({
  p, me, rank, onSelect,
}: { p: Player; me: boolean; rank?: string; onSelect: (p: Player) => void }) {
  const runePage = p.runes;
  const runeTrigger = runePage?.primaryPerks[0] ?? runePage?.primaryStyle;
  const selectPlayer = () => onSelect(p);

  return (
    <div
      className={'prow' + (me ? ' me' : '')}
      role="button"
      tabIndex={0}
      title={`View ${p.name}${p.tag ? `#${p.tag}` : ''}'s profile`}
      onClick={selectPlayer}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectPlayer();
        }
      }}
    >
      <div className="player-portrait">
        <div className="plv">
          <ChampIcon src={p.icon} label={p.championName} />
          <i>{p.level}</i>
        </div>
        <div className="player-spells" aria-label="Summoner spells">
          {p.spells.map((spell, index) => spell && (
            <img key={index} src={spell.icon} alt={spell.name} title={spell.name} onError={hideBroken} />
          ))}
        </div>
        {runePage && runeTrigger && (
          <RuneIcon rune={runeTrigger} large keystone portraitTrigger runePage={runePage} />
        )}
      </div>
      <div className="pname">
        <b title={`${p.name}#${p.tag}`}>
          {p.name}
          {p.tag && <span className="muted">#{p.tag}</span>}
        </b>
        <div className="muted">{rank ?? ''}</div>
      </div>
      <div className="pstat kda">
        <b>{p.kills}/{p.deaths}/{p.assists}</b>
        <div className="muted">{kdaRatio(p.kills, p.deaths, p.assists)} KDA</div>
      </div>
      <div className="pstat extra pstat-cs">
        <b>{p.cs} CS</b>
        <div className="muted">{formatGold(p.gold)} gold</div>
      </div>
      <div className="pstat extra pstat-kp">
        <b>{p.kp}% KP</b>
        <div className="muted">Vision {p.vision}</div>
      </div>
      <Items items={p.items} />
    </div>
  );
}

function TeamBlock({
  team, players, puuid, ranks, remake, onPlayerSelect,
}: {
  team: Team;
  players: Player[];
  puuid: string;
  ranks: Record<string, string>;
  remake: boolean;
  onPlayerSelect: (p: Player) => void;
}) {
  const o = team.objectives;
  const hasObjectives = Object.values(o).some((v) => v > 0);
  const status = remake ? 'remake' : team.win ? 'win' : 'loss';
  const label = remake ? 'Remake' : team.win ? 'Victory' : 'Defeat';
  return (
    <div className="team" data-team-id={team.teamId}>
      <div className="team-head">
        <span className={'res ' + status}>{label}</span>
        <b>{team.kills} / {team.deaths} / {team.assists}</b>
        <span className="muted">{teamName(team.teamId)}</span>
        {hasObjectives && (
          <span className="muted objs">
            Towers {o.tower} · Inhibitors {o.inhibitor} · Barons {o.baron} · Dragons {o.dragon} · Heralds {o.herald}
          </span>
        )}
      </div>
      {players.map((p) => (
        <PlayerRow
          key={p.puuid}
          p={p}
          me={p.puuid === puuid}
          rank={ranks[p.puuid]}
          onSelect={onPlayerSelect}
        />
      ))}
      {team.bans.length > 0 && (
        <div className="bans">
          <span className="muted">Bans</span>
          {team.bans.map((src, i) => (
            <span key={i} className="ban">
              {src && <img src={src} alt="" onError={hideBroken} />}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function MatchRow({
  m, platform, puuid, onPlayerSelect,
}: { m: Match; platform: Platform; puuid: string; onPlayerSelect: (p: Player) => void }) {
  const [open, setOpen] = useState(false);
  const [ranks, setRanks] = useState<Record<string, string> | null>(null);

  function toggle() {
    const next = !open;
    setOpen(next);
    // Player ranks are fetched once, the first time the match is expanded
    if (next && ranks === null) {
      setRanks({});
      fetchRanks(platform, m.players.map((p) => p.puuid)).then(setRanks).catch(() => {});
    }
  }

  const status = m.remake ? 'remake' : m.win ? 'win' : 'loss';
  const label = m.remake ? 'Remake' : m.win ? 'Victory' : 'Defeat';
  const matchPlayer = m.players.find((p) => p.puuid === puuid);
  const runePage = matchPlayer?.runes;
  const runeTrigger = runePage?.primaryPerks[0] ?? runePage?.primaryStyle;
  const ratio = kdaRatio(m.kills, m.deaths, m.assists);

  return (
    <div className={'match-wrap' + (open ? ' open' : '')}>
      <div
        className="match"
        data-result={status}
        role="button"
        tabIndex={0}
        onClick={toggle}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggle();
          }
        }}
      >
        <div className="m-result">
          <span className={'badge ' + status}>{label}</span>
          <span className="m-meta">{formatDuration(m.durationSec)} · {timeAgo(m.timestamp)}</span>
        </div>
        {matchPlayer ? (
          <div className="match-portrait" aria-label={`${m.championName}, summoner spells and runes`}>
            <ChampIcon src={m.icon} label={m.championName} />
            <span className="match-level">{matchPlayer.level}</span>
            <div className="match-portrait-spells" aria-hidden="true">
              {matchPlayer.spells.map((spell, index) => spell && (
                <img key={index} src={spell.icon} alt="" onError={hideBroken} />
              ))}
            </div>
            {runePage && runeTrigger && (
              <RuneIcon rune={runeTrigger} large keystone portraitTrigger runePage={runePage} />
            )}
          </div>
        ) : (
          <ChampIcon src={m.icon} label={m.championName} />
        )}
        <div className="grow">
          <b>{m.championName}</b>
          <div className="muted">{queueName(m.queueId)}</div>
        </div>
        <div className="col col-kda">
          <b>{m.kills}/{m.deaths}/{m.assists}</b>
          <div className={'muted' + (parseFloat(ratio) >= 5 ? ' ratio-high' : '')}>{ratio} KDA</div>
        </div>
        <div className="col col-cs">
          <b>{m.cs} CS</b>
          <div className="muted">{csPerMin(m.cs, m.durationSec)} CS/min</div>
        </div>
        <div className="col col-kp">
          <b>{m.kp}%</b>
          <div className="muted">Kills P.</div>
        </div>
        {matchPlayer && <Items items={matchPlayer.items} />}
        <span className="chev" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </span>
      </div>

      {open && (
        <div className="details">
          <div className="d-head muted">
            {queueName(m.queueId)} · {formatDuration(m.durationSec)}
          </div>
          <div className="teams-grid">
            {m.teams.map((t) => (
              <TeamBlock
                key={t.teamId}
                team={t}
                players={m.players.filter((p) => p.teamId === t.teamId)}
                puuid={puuid}
                ranks={ranks ?? {}}
                remake={m.remake}
                onPlayerSelect={onPlayerSelect}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}