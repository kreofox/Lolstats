import { useState } from 'react';
import SearchPage from './pages/SearchPage';
import ProfilePage from './pages/ProfilePage';
import { errorText, fetchMoreMatches, fetchProfile } from './services/riotApi';
import type { Platform, Profile } from './types/lol';

const MORE = 5;

export default function App() {
  const [platform, setPlatform] = useState<Platform>('EUW');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(false);
  const [moreLoading, setMoreLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState('');

  // Resolves to true when the profile was loaded, false on any error.
  async function search(id: string, p: Platform = platform): Promise<boolean> {
    setError('');
    setLoading(true);
    try {
      const loadedProfile = await fetchProfile(id, p);
      setProfile(loadedProfile);
      setHasMore(true);
      return true;
    } catch (e) {
      setError(errorText((e as Error).message));
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function loadMore() {
    if (!profile) return;
    setMoreLoading(true);
    setError('');
    try {
      const more = await fetchMoreMatches(profile, MORE);
      setProfile({ ...profile, matches: [...profile.matches, ...more] });
      if (more.length < MORE) setHasMore(false);
    } catch (e) {
      setError(errorText((e as Error).message));
    } finally {
      setMoreLoading(false);
    }
  }

  return profile ? (
    <ProfilePage
      profile={profile}
      onSearch={(id) => search(id)}
      onRefresh={() => search(`${profile.name}#${profile.tag}`, profile.platform)}
      onBack={() => {
        setProfile(null);
        setError('');
      }}
      onLoadMore={loadMore}
      loading={loading}
      moreLoading={moreLoading}
      hasMore={hasMore}
      error={error}
    />
  ) : (
    <SearchPage
      platform={platform}
      onPlatform={setPlatform}
      onSearch={(id, p) => search(id, p)}
      loading={loading}
      error={error}
    />
  );
}
