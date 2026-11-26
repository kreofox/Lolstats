import { useState } from 'react';
import type { FormEvent } from 'react';
import { PLATFORMS } from '../types/lol';
import type { Platform } from '../types/lol';

export function Logo() {
  return (
    <div className="logo">
      <span className="logo-mark">
        <img src="./Glossy%20Analytics%20Chart%20Icon.png" alt="" />
      </span>
      <span>LoL Stats</span>
    </div>
  );
}

export function Footer() {
  return <p className="footer">LoL Stats is not supported or endorsed by Riot Games.</p>;
}

export function RegionChips({
  value,
  onChange,
}: {
  value: Platform;
  onChange: (p: Platform) => void;
}) {
  return (
    <div className="chips">
      <span className="muted">Region</span>
      {PLATFORMS.map((p) => (
        <button
          key={p}
          type="button"
          className={'chip' + (p === value ? ' active' : '')}
          onClick={() => onChange(p)}
        >
          {p}
        </button>
      ))}
    </div>
  );
}

export function SearchForm({
  initial,
  loading,
  onSubmit,
  big,
}: {
  initial: string;
  loading: boolean;
  onSubmit: (id: string) => void;
  big?: boolean;
}) {
  const [v, setV] = useState(initial);
  function submit(e: FormEvent) {
    e.preventDefault();
    if (v.trim()) onSubmit(v.trim());
  }
  return (
    <form className={'search' + (big ? ' big' : '')} onSubmit={submit}>
      <input
        value={v}
        onChange={(e) => setV(e.target.value)}
        placeholder="Name#TAG"
        spellCheck={false}
      />
      <button className="btn-gold" disabled={loading}>
        {loading ? 'Searching…' : 'Search'}
      </button>
    </form>
  );
}
