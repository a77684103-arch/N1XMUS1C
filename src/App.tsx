import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Menu,
  Search,
} from 'lucide-react';
import { audioEngine, DEFAULT_EQ_BANDS } from './audio/AudioEngine';
import { spotifyPlayback } from './audio/SpotifyWebPlayback';
import { CollectionView } from './components/CollectionView';
import { FullscreenPlayer } from './components/FullscreenPlayer';
import { HomeView } from './components/HomeView';
import { MobileBottomNav } from './components/MobileBottomNav';
import { PlayerBar } from './components/PlayerBar';
import { PlaylistImportModal } from './components/PlaylistImportModal';
import { PlaylistView } from './components/PlaylistView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RightDrawer } from './components/RightDrawer';
import { SearchView } from './components/SearchView';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import { SpotifySetupModal } from './components/SpotifySetupModal';
import { COVERS, INITIAL_PLAYLISTS, INITIAL_TRACKS } from './data/catalog';
import {
  ActiveView,
  EqualizerBand,
  MoodId,
  Playlist,
  RepeatMode,
  RightDrawerTab,
  SpotifyUserProfile,
  Track,
} from './types/music';

const STORAGE_LIKES = 'volna_liked_ids_v1';
const STORAGE_PLAYLISTS = 'volna_custom_playlists_v1';
const STORAGE_EQ = 'volna_eq_bands_v1';
const STORAGE_CACHED_TRACKS = 'volna_saved_tracks_v1';

export default function App() {
  // Catalog & user data
  const [tracks, setTracks] = useState<Track[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_CACHED_TRACKS);
      if (raw) {
        const saved = JSON.parse(raw) as Track[];
        const map = new Map<string, Track>();
        for (const t of INITIAL_TRACKS) map.set(t.id, t);
        for (const t of saved) {
          if (!t.isLocal) map.set(t.id, t);
        }
        return [...map.values()];
      }
    } catch {
      // ignore
    }
    return INITIAL_TRACKS;
  });
  const [chartTracks, setChartTracks] = useState<Track[]>([]);
  const [remotePlaylists, setRemotePlaylists] = useState<Playlist[]>([]);
  const [spotifyPlaylists, setSpotifyPlaylists] = useState<Playlist[]>([]);
  const [chartsLoading, setChartsLoading] = useState(true);
  const [loadingPlaylistId, setLoadingPlaylistId] = useState<string | null>(null);

  // Spotify OAuth state
  const [spotifySessionToken, setSpotifySessionToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem('n1xmus1c_spotify_token_v1');
    } catch {
      return null;
    }
  });
  const [spotifyUser, setSpotifyUser] = useState<SpotifyUserProfile | null>(() => {
    try {
      const raw = localStorage.getItem('n1xmus1c_spotify_user_v1');
      return raw ? (JSON.parse(raw) as SpotifyUserProfile) : null;
    } catch {
      return null;
    }
  });
  const [spotifySdkReady, setSpotifySdkReady] = useState(false);
  const [spotifySetupUri, setSpotifySetupUri] = useState<string | null>(null);

  useEffect(() => {
    try {
      if (spotifySessionToken) {
        localStorage.setItem('n1xmus1c_spotify_token_v1', spotifySessionToken);
      } else {
        localStorage.removeItem('n1xmus1c_spotify_token_v1');
      }
      if (spotifyUser) {
        localStorage.setItem('n1xmus1c_spotify_user_v1', JSON.stringify(spotifyUser));
      } else {
        localStorage.removeItem('n1xmus1c_spotify_user_v1');
      }
    } catch {
      // ignore
    }
  }, [spotifySessionToken, spotifyUser]);

  const [authGateOpen, setAuthGateOpen] = useState(false);
  const pendingPlaybackRef = useRef<(() => void) | null>(null);
  const playRequestIdRef = useRef(0);

  const [customPlaylists, setCustomPlaylists] = useState<Playlist[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PLAYLISTS);
      return raw ? (JSON.parse(raw) as Playlist[]) : [];
    } catch {
      return [];
    }
  });
  const [likedIds, setLikedIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_LIKES);
      if (raw) return new Set(JSON.parse(raw) as string[]);
    } catch {
      // ignore
    }
    return new Set(['tr-01', 'tr-03', 'tr-08']);
  });
  const [eqBands, setEqBands] = useState<EqualizerBand[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_EQ);
      if (raw) return JSON.parse(raw) as EqualizerBand[];
    } catch {
      // ignore
    }
    return DEFAULT_EQ_BANDS;
  });

  // Navigation state with history
  const [history, setHistory] = useState<ActiveView[]>([{ type: 'home' }]);
  const [historyIdx, setHistoryIdx] = useState(0);
  const activeView = history[historyIdx];
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Playback state
  const [currentTrack, setCurrentTrack] = useState<Track | null>(INITIAL_TRACKS[0]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [usingSpotifySdk, setUsingSpotifySdk] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(INITIAL_TRACKS[0].duration);
  const [volume, setVolume] = useState(0.78);
  const [isMuted, setIsMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');
  const [queue, setQueue] = useState<Track[]>(INITIAL_TRACKS.slice(1, 7));

  // My Wave state
  const [isWaveActive, setIsWaveActive] = useState(false);
  const [waveMood, setWaveMood] = useState<MoodId>('all');

  // Panels & overlays
  const [drawerOpen, setDrawerOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [drawerTab, setDrawerTab] = useState<RightDrawerTab>('playing');
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const allPlaylists = useMemo(
    () => [
      ...spotifyPlaylists,
      ...customPlaylists,
      ...remotePlaylists,
      ...INITIAL_PLAYLISTS,
    ],
    [spotifyPlaylists, customPlaylists, remotePlaylists]
  );

  const registerTracks = useCallback((incoming: Track[]) => {
    if (incoming.length === 0) return;
    setTracks((prev) => {
      const map = new Map(prev.map((t) => [t.id, t]));
      let changed = false;
      for (const item of incoming) {
        if (!map.has(item.id)) {
          map.set(item.id, item);
          changed = true;
        }
      }
      return changed ? [...map.values()] : prev;
    });
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  const loadSpotifyLibrary = useCallback(
    async (token: string, user: SpotifyUserProfile) => {
      try {
        const res = await fetch('/api/spotify/playlists', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = (await res.json()) as {
            playlists?: Playlist[];
            likedTracks?: Track[];
          };
          if (data.playlists) setSpotifyPlaylists(data.playlists);
          if (data.likedTracks && data.likedTracks.length > 0) {
            registerTracks(data.likedTracks);
            setLikedIds((prev) => {
              const next = new Set(prev);
              for (const t of data.likedTracks!) next.add(t.id);
              return next;
            });
          }
        }
      } catch {
        // ignore
      }

      if (user.product === 'premium') {
        const devId = await spotifyPlayback.init(
          token,
          (sec, dur, paused) => {
            setCurrentTime(sec);
            if (dur > 0) setDuration(dur);
            setIsPlaying(!paused);
          },
          () => {
            // handled by track progression
          }
        );
        setSpotifySdkReady(Boolean(devId));
      }
    },
    [registerTracks]
  );

  // Handle mobile redirect fallback & popup postMessage
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const otCode = params.get('spotify_code');
    const authErr = params.get('spotify_error');

    if (otCode || authErr) {
      window.history.replaceState({}, '', '/');
    }

    if (authErr) {
      if (authErr === 'profile_forbidden') {
        showToast('Spotify вернул 403: добавьте ваш email в Users and Access в Spotify Dashboard');
      } else if (authErr === 'profile_failed' || authErr === 'token_failed') {
        showToast('Не удалось загрузить профиль Spotify — попробуйте войти снова');
      } else {
        showToast('Авторизация в Spotify отменена');
      }
    } else if (otCode) {
      void (async () => {
        try {
          const res = await fetch('/api/auth/spotify/exchange', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code: otCode }),
          });
          if (!res.ok) return;
          const data = (await res.json()) as {
            sessionToken?: string;
            user?: SpotifyUserProfile;
          };
          if (data.sessionToken && data.user) {
            setSpotifySessionToken(data.sessionToken);
            setSpotifyUser(data.user);
            setAuthGateOpen(false);
            showToast(`Вход выполнен: ${data.user.displayName}`);
            void loadSpotifyLibrary(data.sessionToken, data.user);
            if (pendingPlaybackRef.current) {
              const resume = pendingPlaybackRef.current;
              pendingPlaybackRef.current = null;
              window.setTimeout(resume, 60);
            }
          }
        } catch {
          // ignore
        }
      })();
    }

    const handleMessage = (event: MessageEvent) => {
      const origin = event.origin;
      if (
        !origin.endsWith('.run.app') &&
        !origin.includes('localhost') &&
        origin !== 'https://n1xmus1c.ai.studio'
      ) {
        return;
      }
      if (event.data?.type === 'SPOTIFY_AUTH_SUCCESS') {
        const { sessionToken, user } = event.data as {
          sessionToken?: string;
          user?: SpotifyUserProfile;
        };
        if (sessionToken && user) {
          setSpotifySessionToken(sessionToken);
          setSpotifyUser(user);
          setAuthGateOpen(false);
          showToast(`Вход выполнен: ${user.displayName}`);
          void loadSpotifyLibrary(sessionToken, user);
          if (pendingPlaybackRef.current) {
            const resume = pendingPlaybackRef.current;
            pendingPlaybackRef.current = null;
            window.setTimeout(resume, 60);
          }
        }
      } else if (event.data?.type === 'SPOTIFY_AUTH_ERROR') {
        const { error, detail } = event.data as { error?: string; detail?: string };
        if (error === 'profile_forbidden') {
          showToast(
            detail
              ? `Spotify 403: ${detail} (добавьте аккаунт в User Management в Spotify Dashboard)`
              : 'Spotify 403: добавьте ваш аккаунт в User Management в Spotify Dashboard'
          );
        } else if (error === 'profile_failed' || error === 'token_failed') {
          showToast(
            detail
              ? `Ошибка входа Spotify: ${detail}`
              : 'Не удалось загрузить профиль Spotify'
          );
        } else {
          showToast('Авторизация в Spotify отменена');
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [loadSpotifyLibrary, showToast]);

  const handleConnectSpotify = async () => {
    try {
      const res = await fetch(
        `/api/auth/spotify/url?origin=${encodeURIComponent(window.location.origin)}`
      );
      const data = (await res.json()) as {
        configured?: boolean;
        url?: string;
        redirectUri?: string;
      };

      if (!res.ok || !data.configured || !data.url) {
        setSpotifySetupUri(
          data.redirectUri || `${window.location.origin}/auth/spotify/callback`
        );
        return;
      }

      const authWindow = window.open(
        data.url,
        'spotify_oauth',
        'width=520,height=720'
      );
      if (!authWindow) {
        window.location.assign(data.url);
      }
    } catch {
      showToast('Не удалось начать авторизацию Spotify');
    }
  };

  const handleLogoutSpotify = async () => {
    if (spotifySessionToken) {
      try {
        await fetch('/api/auth/spotify/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${spotifySessionToken}` },
        });
      } catch {
        // ignore
      }
    }
    spotifyPlayback.disconnect();
    setSpotifySessionToken(null);
    setSpotifyUser(null);
    setSpotifyPlaylists([]);
    setSpotifySdkReady(false);
    setUsingSpotifySdk(false);
    try {
      localStorage.removeItem('n1xmus1c_spotify_token_v1');
      localStorage.removeItem('n1xmus1c_spotify_user_v1');
    } catch {
      // ignore
    }
    showToast('Вы вышли из аккаунта Spotify');
  };

  // Load live charts on mount
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/catalog/charts');
        if (!res.ok) throw new Error('Charts failed');
        const data = (await res.json()) as {
          tracks?: Track[];
          playlists?: Playlist[];
        };
        if (!active) return;
        const fetchedTracks = data.tracks ?? [];
        const fetchedPlaylists = data.playlists ?? [];
        if (fetchedTracks.length > 0) {
          registerTracks(fetchedTracks);
          setChartTracks(fetchedTracks);
          setQueue((prev) => (prev.length > 0 ? prev : fetchedTracks.slice(1, 10)));
        }
        if (fetchedPlaylists.length > 0) {
          setRemotePlaylists(fetchedPlaylists);
        }
      } catch {
        // Offline / fallback
      } finally {
        if (active) setChartsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [registerTracks]);

  // Persist user data
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LIKES, JSON.stringify([...likedIds]));
    } catch {
      // ignore
    }
  }, [likedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PLAYLISTS, JSON.stringify(customPlaylists));
    } catch {
      // ignore
    }
  }, [customPlaylists]);

  useEffect(() => {
    try {
      const referenced = new Set<string>([...likedIds]);
      for (const pl of customPlaylists) {
        for (const id of pl.trackIds) referenced.add(id);
      }
      const toKeep = tracks.filter((t) => !t.isLocal && referenced.has(t.id));
      localStorage.setItem(STORAGE_CACHED_TRACKS, JSON.stringify(toKeep));
    } catch {
      // ignore
    }
  }, [tracks, likedIds, customPlaylists]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_EQ, JSON.stringify(eqBands));
    } catch {
      // ignore
    }
  }, [eqBands]);

  useEffect(() => {
    audioEngine.loadTrack(INITIAL_TRACKS[0], false);
    audioEngine.setVolume(volume);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchRemotePlaylistTracks = useCallback(
    async (playlistId: string): Promise<Track[]> => {
      setLoadingPlaylistId(playlistId);
      try {
        const isSp = playlistId.startsWith('sp-pl-');
        const url = isSp
          ? `/api/spotify/playlist/${encodeURIComponent(playlistId)}`
          : `/api/catalog/playlist/${encodeURIComponent(playlistId)}`;
        const headers: Record<string, string> = {};
        if (isSp && spotifySessionToken) {
          headers.Authorization = `Bearer ${spotifySessionToken}`;
        }

        const res = await fetch(url, { headers });
        if (!res.ok) return [];
        const data = (await res.json()) as { tracks?: Track[] };
        const loaded = data.tracks ?? [];
        if (loaded.length > 0) {
          registerTracks(loaded);
          if (isSp) {
            setSpotifyPlaylists((prev) =>
              prev.map((pl) =>
                pl.id === playlistId ? { ...pl, trackIds: loaded.map((t) => t.id) } : pl
              )
            );
          } else {
            setRemotePlaylists((prev) =>
              prev.map((pl) =>
                pl.id === playlistId ? { ...pl, trackIds: loaded.map((t) => t.id) } : pl
              )
            );
          }
        }
        return loaded;
      } catch {
        return [];
      } finally {
        setLoadingPlaylistId(null);
      }
    },
    [registerTracks, spotifySessionToken]
  );

  const navigate = useCallback(
    (view: ActiveView) => {
      setMobileMenuOpen(false);
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIdx + 1);
        const last = sliced[sliced.length - 1];
        if (
          last.type === view.type &&
          (last.type !== 'playlist' ||
            (view.type === 'playlist' && last.playlistId === view.playlistId))
        ) {
          return prev;
        }
        const next = [...sliced, view];
        setHistoryIdx(next.length - 1);
        return next;
      });

      if (view.type === 'playlist') {
        const target = allPlaylists.find((p) => p.id === view.playlistId);
        if (target?.isRemote && target.trackIds.length === 0) {
          void fetchRemotePlaylistTracks(target.id);
        }
      }
    },
    [historyIdx, allPlaylists, fetchRemotePlaylistTracks]
  );

  const goBack = () => {
    if (historyIdx > 0) setHistoryIdx((i) => i - 1);
  };

  const goForward = () => {
    if (historyIdx < history.length - 1) setHistoryIdx((i) => i + 1);
  };

  const startTrack = useCallback(
    async (track: Track, newQueue?: Track[], fromWave = false) => {
      if (!spotifyUser && !track.isLocal) {
        audioEngine.pause();
        setIsPlaying(false);
        pendingPlaybackRef.current = () => {
          void startTrack(track, newQueue, fromWave);
        };
        setAuthGateOpen(true);
        return;
      }

      const reqId = ++playRequestIdRef.current;
      setCurrentTrack(track);
      setCurrentTime(0);
      setDuration(track.duration);
      setIsPlaying(true);
      setIsWaveActive(fromWave);
      if (newQueue) {
        setQueue(newQueue);
      }

      if (track.spotifyUri && spotifySdkReady && spotifyPlayback.isReady()) {
        audioEngine.pause();
        const played = await spotifyPlayback.playUri(track.spotifyUri);
        if (playRequestIdRef.current !== reqId) return;
        if (played) {
          setUsingSpotifySdk(true);
          return;
        }
      }

      setUsingSpotifySdk(false);
      void spotifyPlayback.pause();

      if (track.isSpotify && !track.audioUrl) {
        try {
          const res = await fetch(
            `/api/catalog/search?q=${encodeURIComponent(`${track.artist} ${track.title}`)}`
          );
          if (playRequestIdRef.current !== reqId) return;
          if (res.ok) {
            const data = (await res.json()) as { tracks?: Track[] };
            const match = data.tracks?.[0];
            if (match?.audioUrl) {
              const enriched = { ...track, audioUrl: match.audioUrl, duration: 30 };
              setCurrentTrack(enriched);
              setDuration(30);
              audioEngine.loadTrack(enriched, true);
              eqBands.forEach((b, idx) => audioEngine.setEqBand(idx, b.gain));
              return;
            }
          }
        } catch {
          // fallback below
        }
      }

      if (playRequestIdRef.current !== reqId) return;
      audioEngine.loadTrack(track, true);
      eqBands.forEach((b, idx) => audioEngine.setEqBand(idx, b.gain));
    },
    [eqBands, spotifyUser, spotifySdkReady]
  );

  const handleTogglePlayPause = useCallback(() => {
    if (!currentTrack) return;
    if (!spotifyUser && !currentTrack.isLocal) {
      pendingPlaybackRef.current = () => {
        void startTrack(currentTrack, queue, isWaveActive);
      };
      setAuthGateOpen(true);
      return;
    }

    if (usingSpotifySdk) {
      if (isPlaying) {
        void spotifyPlayback.pause();
        setIsPlaying(false);
      } else {
        void spotifyPlayback.resume();
        setIsPlaying(true);
      }
      return;
    }

    if (isPlaying) {
      audioEngine.pause();
      setIsPlaying(false);
    } else {
      audioEngine.play();
      setIsPlaying(true);
    }
  }, [currentTrack, isPlaying, usingSpotifySdk, spotifyUser, queue, isWaveActive, startTrack]);

  const handleNext = useCallback(() => {
    if (!currentTrack) return;
    if (repeatMode === 'one') {
      if (usingSpotifySdk) {
        void spotifyPlayback.seek(0);
      } else {
        audioEngine.seek(0);
        audioEngine.play();
      }
      setIsPlaying(true);
      return;
    }

    if (queue.length > 0) {
      const idx = shuffle ? Math.floor(Math.random() * queue.length) : 0;
      const nextTrack = queue[idx];
      const remaining = queue.filter((_, i) => i !== idx);
      const replenished =
        remaining.length === 0 && repeatMode === 'all'
          ? [...tracks.filter((t) => t.id !== nextTrack.id).slice(0, 12)]
          : remaining;
      void startTrack(nextTrack, replenished, isWaveActive);
    } else if (tracks.length > 0) {
      const curIdx = tracks.findIndex((t) => t.id === currentTrack.id);
      const nextTrack = tracks[(curIdx + 1) % tracks.length];
      void startTrack(
        nextTrack,
        tracks.filter((t) => t.id !== nextTrack.id).slice(0, 10),
        isWaveActive
      );
    }
  }, [currentTrack, repeatMode, queue, shuffle, tracks, startTrack, isWaveActive, usingSpotifySdk]);

  const handlePrev = useCallback(() => {
    if (!currentTrack) return;
    if (currentTime > 3) {
      if (usingSpotifySdk) {
        void spotifyPlayback.seek(0);
      } else {
        audioEngine.seek(0);
      }
      setCurrentTime(0);
      return;
    }
    const curIdx = tracks.findIndex((t) => t.id === currentTrack.id);
    const prevTrack = tracks[(curIdx - 1 + tracks.length) % tracks.length];
    void startTrack(prevTrack, queue, isWaveActive);
  }, [currentTrack, currentTime, tracks, queue, startTrack, isWaveActive, usingSpotifySdk]);

  useEffect(() => {
    audioEngine.setCallbacks(
      (time, dur) => {
        if (!usingSpotifySdk) {
          setCurrentTime(time);
          if (dur > 0) setDuration(dur);
        }
      },
      () => {
        if (!usingSpotifySdk) handleNext();
      }
    );
  }, [handleNext, usingSpotifySdk]);

  const handleSeek = useCallback(
    (sec: number) => {
      if (usingSpotifySdk) {
        setCurrentTime(sec);
        void spotifyPlayback.seek(sec);
      } else {
        audioEngine.seek(sec);
      }
    },
    [usingSpotifySdk]
  );

  // Sync MediaSession
  useEffect(() => {
    if (!('mediaSession' in navigator) || !currentTrack) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: currentTrack.album,
        artwork: currentTrack.coverUrl
          ? [{ src: currentTrack.coverUrl, sizes: '512x512', type: 'image/jpeg' }]
          : [],
      });
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
      navigator.mediaSession.setActionHandler('play', () => handleTogglePlayPause());
      navigator.mediaSession.setActionHandler('pause', () => handleTogglePlayPause());
      navigator.mediaSession.setActionHandler('previoustrack', () => handlePrev());
      navigator.mediaSession.setActionHandler('nexttrack', () => handleNext());
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (typeof details.seekTime === 'number') handleSeek(details.seekTime);
      });
    } catch {
      // ignore
    }
  }, [currentTrack, isPlaying, handleTogglePlayPause, handlePrev, handleNext, handleSeek]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlayPause();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleSeek(currentTime + 5);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handleSeek(Math.max(0, currentTime - 5));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlayPause, handleSeek, currentTime]);

  const handlePlayTrackFromList = (track: Track, contextTracks: Track[]) => {
    registerTracks([track]);
    if (currentTrack?.id === track.id) {
      handleTogglePlayPause();
      return;
    }
    const idx = contextTracks.findIndex((t) => t.id === track.id);
    const after =
      idx >= 0
        ? [...contextTracks.slice(idx + 1), ...contextTracks.slice(0, idx)]
        : contextTracks.filter((t) => t.id !== track.id);
    void startTrack(track, after, false);
  };

  const handlePlayPlaylist = async (playlist: Playlist, shufflePlay = false) => {
    let list = playlist.trackIds
      .map((id) => tracks.find((t) => t.id === id))
      .filter((t): t is Track => Boolean(t));

    if (list.length === 0 && playlist.isRemote) {
      list = await fetchRemotePlaylistTracks(playlist.id);
    }

    if (list.length === 0) return;

    const ordered = shufflePlay ? [...list].sort(() => Math.random() - 0.5) : list;
    if (shufflePlay) setShuffle(true);
    void startTrack(ordered[0], ordered.slice(1), false);
  };

  const buildLocalWavePool = (mood: MoodId): Track[] => {
    const pool =
      mood === 'all'
        ? [...tracks]
        : tracks.filter((t) => t.moods.includes(mood));
    const list = pool.length > 0 ? pool : [...tracks];
    return [...list].sort(() => Math.random() - 0.5);
  };

  const launchWaveForMood = async (mood: MoodId) => {
    if (!spotifyUser) {
      pendingPlaybackRef.current = () => {
        void launchWaveForMood(mood);
      };
      setAuthGateOpen(true);
      return;
    }

    const fallbackPool = buildLocalWavePool(mood);
    if (fallbackPool.length > 0) {
      void startTrack(fallbackPool[0], fallbackPool.slice(1), true);
    }

    try {
      const res = await fetch(`/api/catalog/wave?mood=${encodeURIComponent(mood)}`);
      if (!res.ok) return;
      const data = (await res.json()) as { tracks?: Track[] };
      const remotePool = data.tracks ?? [];
      if (remotePool.length > 0) {
        registerTracks(remotePool);
        void startTrack(remotePool[0], remotePool.slice(1), true);
      }
    } catch {
      // keep fallback wave playing
    }
  };

  const handleStartWave = (mood: MoodId = waveMood) => {
    if (!spotifyUser) {
      pendingPlaybackRef.current = () => {
        void launchWaveForMood(mood);
      };
      setAuthGateOpen(true);
      return;
    }
    if (isWaveActive && currentTrack) {
      handleTogglePlayPause();
      return;
    }
    void launchWaveForMood(mood);
  };

  const handleSelectWaveMood = (mood: MoodId) => {
    setWaveMood(mood);
    void launchWaveForMood(mood);
  };

  const handleToggleLike = (trackId: string) => {
    setLikedIds((prev) => {
      const next = new Set(prev);
      if (next.has(trackId)) {
        next.delete(trackId);
        showToast('Удалено из «Мне нравится»');
      } else {
        next.add(trackId);
        showToast('Добавлено в «Мне нравится»');
      }
      return next;
    });
  };

  const handleCreatePlaylist = (name: string) => {
    const created: Playlist = {
      id: `pl-user-${Date.now()}`,
      title: name,
      subtitle: 'Личный плейлист',
      description: 'Ваш собственный музыкальный сборник в N1XMUS1C.',
      coverUrl: COVERS.lofiRain,
      accentColor: '#FFCC00',
      trackIds: [],
      isCustom: true,
      curator: 'Вы',
    };
    setCustomPlaylists((prev) => [created, ...prev]);
    navigate({ type: 'playlist', playlistId: created.id });
    showToast(`Плейлист «${name}» создан`);
  };

  const handleDeletePlaylist = (playlistId: string) => {
    setCustomPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
    navigate({ type: 'collection' });
    showToast('Плейлист удалён');
  };

  const handleAddToPlaylist = (playlistId: string, trackId: string) => {
    const targetTrack = tracks.find((t) => t.id === trackId);
    setCustomPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        const exists = pl.trackIds.includes(trackId);
        const nextIds = exists
          ? pl.trackIds.filter((id) => id !== trackId)
          : [...pl.trackIds, trackId];
        return {
          ...pl,
          coverUrl:
            !exists && targetTrack && pl.trackIds.length === 0
              ? targetTrack.coverUrl
              : pl.coverUrl,
          trackIds: nextIds,
        };
      })
    );
    showToast('Обновлён состав плейлиста');
  };

  const handleAddToQueue = (track: Track) => {
    registerTracks([track]);
    setQueue((prev) => [...prev, track]);
    showToast(`«${track.title}» добавлен в очередь`);
  };

  const handleUploadFiles = (files: FileList) => {
    const fileArr = Array.from(files).filter((f) => f.type.startsWith('audio/'));
    if (fileArr.length === 0) {
      showToast('Выберите аудиофайлы (MP3, WAV, OGG, FLAC)');
      return;
    }

    fileArr.forEach((file, idx) => {
      const objectUrl = URL.createObjectURL(file);
      const probe = new Audio(objectUrl);
      const cleanName = file.name.replace(/\.[^/.]+$/, '');

      probe.addEventListener('loadedmetadata', () => {
        const dur = Number.isFinite(probe.duration) ? Math.round(probe.duration) : 180;
        const uploadedTrack: Track = {
          id: `local-${Date.now()}-${idx}`,
          title: cleanName,
          artist: 'Локальная медиатека',
          album: 'Загруженные треки',
          albumId: 'local',
          coverUrl: COVERS.cyberHouse,
          duration: dur,
          genre: 'Аудиофайл',
          year: new Date().getFullYear(),
          moods: ['all'],
          accentColor: '#38BDF8',
          plays: 1,
          isLocal: true,
          audioUrl: objectUrl,
          synthRecipe: INITIAL_TRACKS[0].synthRecipe,
          lyrics: [],
        };

        setTracks((prev) => [uploadedTrack, ...prev]);
        if (idx === 0) {
          void startTrack(uploadedTrack, queue, false);
          showToast(`Загружен и запущен: ${cleanName}`);
        }
      });
    });
  };

  const handleApplyEqPreset = (gains: number[]) => {
    setEqBands((prev) => prev.map((b, i) => ({ ...b, gain: gains[i] ?? 0 })));
    gains.forEach((g, i) => audioEngine.setEqBand(i, g));
  };

  const handleImportedPlaylist = (playlist: Playlist, importedTracks: Track[]) => {
    registerTracks(importedTracks);
    setCustomPlaylists((prev) => [playlist, ...prev]);
    setImportModalOpen(false);
    navigate({ type: 'playlist', playlistId: playlist.id });
    showToast(`Перенесено ${importedTracks.length} треков в «${playlist.title}»`);
  };

  const handleClearCachedTracks = () => {
    try {
      localStorage.removeItem(STORAGE_CACHED_TRACKS);
    } catch {
      // ignore
    }
    showToast('Кэш треков очищен');
  };

  const activePlaylist =
    activeView.type === 'playlist'
      ? allPlaylists.find((p) => p.id === activeView.playlistId) ?? null
      : null;

  return (
    <div className="flex h-dvh w-screen flex-col overflow-hidden bg-[#0B0C10] text-[#F4F5F7]">
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Desktop Sidebar */}
        <div className="hidden md:block">
          <Sidebar
            activeView={activeView}
            onNavigate={navigate}
            playlists={allPlaylists}
            likedCount={likedIds.size}
            onCreatePlaylist={handleCreatePlaylist}
            onUploadFiles={handleUploadFiles}
            onOpenImportModal={() => setImportModalOpen(true)}
          />
        </div>

        {/* Mobile Drawer Sidebar */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 flex md:hidden">
            <div
              className="fixed inset-0 bg-black/70"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative z-10 h-full">
              <Sidebar
                activeView={activeView}
                onNavigate={navigate}
                playlists={allPlaylists}
                likedCount={likedIds.size}
                onCreatePlaylist={handleCreatePlaylist}
                onUploadFiles={handleUploadFiles}
                onOpenImportModal={() => {
                  setMobileMenuOpen(false);
                  setImportModalOpen(true);
                }}
              />
            </div>
          </div>
        )}

        {/* Center Main Stage */}
        <main className="flex min-w-0 flex-1 flex-col bg-[#0E1015]">
          {/* Sticky Top Header */}
          <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-white/[0.06] bg-[#0E1015]/90 px-3 backdrop-blur-md md:h-16 md:gap-4 md:px-8">
            <div className="flex items-center gap-1.5 md:gap-2">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Открыть меню"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] text-white md:hidden"
              >
                <Menu size={18} />
              </button>

              <button
                type="button"
                onClick={goBack}
                disabled={historyIdx === 0}
                aria-label="Назад"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#161922] text-white transition-colors hover:bg-[#1E222E] disabled:opacity-30"
              >
                <ChevronLeft size={17} />
              </button>

              <button
                type="button"
                onClick={goForward}
                disabled={historyIdx >= history.length - 1}
                aria-label="Вперёд"
                className="hidden h-8 w-8 items-center justify-center rounded-full bg-[#161922] text-white transition-colors hover:bg-[#1E222E] disabled:opacity-30 sm:flex"
              >
                <ChevronRight size={17} />
              </button>

              {activeView.type !== 'search' && (
                <button
                  type="button"
                  onClick={() => navigate({ type: 'search' })}
                  className="ml-1 flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.08] bg-[#141720] text-[#8E94A4] transition-colors hover:border-white/[0.18] hover:text-white sm:w-auto sm:gap-2 sm:px-4"
                  aria-label="Поиск"
                >
                  <Search size={14} />
                  <span className="hidden text-xs sm:inline">Поиск по миллионам треков...</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <div className="hidden sm:block">
                <PWAInstallButton />
              </div>

              {spotifyUser ? (
                <div className="flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#151821] py-1 pl-2 pr-2">
                  {spotifyUser.avatarUrl && (
                    <img
                      src={spotifyUser.avatarUrl}
                      alt={spotifyUser.displayName}
                      className="h-6 w-6 rounded-full object-cover"
                    />
                  )}
                  <div className="hidden text-left sm:block">
                    <div className="max-w-[120px] truncate text-xs font-semibold text-white">
                      {spotifyUser.displayName}
                    </div>
                    <div className="text-[10px] text-[#1DB954]">Spotify подключён</div>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleConnectSpotify()}
                  className="flex h-9 items-center gap-1.5 rounded-lg bg-[#1DB954] px-3 text-xs font-bold text-white hover:bg-[#1ed760]"
                >
                  <span>Войти в Spotify</span>
                </button>
              )}
            </div>
          </header>

          {/* View Container */}
          <div className="flex min-h-0 flex-1 overflow-y-auto p-4 md:p-8">
            <div className="mx-auto w-full max-w-7xl">
              {activeView.type === 'home' && (
                <HomeView
                  tracks={tracks}
                  chartTracks={chartTracks}
                  playlists={allPlaylists}
                  chartsLoading={chartsLoading}
                  currentTrack={currentTrack}
                  isPlaying={isPlaying}
                  isWaveActive={isWaveActive}
                  waveMood={waveMood}
                  likedIds={likedIds}
                  customPlaylists={customPlaylists}
                  onStartWave={handleStartWave}
                  onSelectWaveMood={handleSelectWaveMood}
                  onOpenPlaylist={navigate}
                  onPlayPlaylist={(pl) => void handlePlayPlaylist(pl)}
                  onPlayTrack={handlePlayTrackFromList}
                  onToggleLike={handleToggleLike}
                  onAddToPlaylist={handleAddToPlaylist}
                  onAddToQueue={handleAddToQueue}
                  canPlayFullTracks={Boolean(spotifyUser)}
                />
              )}

              {activeView.type === 'search' && (
                <SearchView
                  tracks={tracks}
                  playlists={allPlaylists}
                  spotifySessionToken={spotifySessionToken}
                  currentTrack={currentTrack}
                  isPlaying={isPlaying}
                  likedIds={likedIds}
                  customPlaylists={customPlaylists}
                  onPlayTrack={handlePlayTrackFromList}
                  onToggleLike={handleToggleLike}
                  onAddToPlaylist={handleAddToPlaylist}
                  onAddToQueue={handleAddToQueue}
                  onOpenPlaylist={navigate}
                  onUploadFiles={handleUploadFiles}
                  onRegisterTracks={registerTracks}
                />
              )}

              {activeView.type === 'collection' && (
                <CollectionView
                  tracks={tracks}
                  likedIds={likedIds}
                  customPlaylists={customPlaylists}
                  currentTrack={currentTrack}
                  isPlaying={isPlaying}
                  onPlayTrack={handlePlayTrackFromList}
                  onToggleLike={handleToggleLike}
                  onAddToPlaylist={handleAddToPlaylist}
                  onAddToQueue={handleAddToQueue}
                  onOpenPlaylist={navigate}
                  onCreatePlaylist={handleCreatePlaylist}
                  onOpenImportModal={() => setImportModalOpen(true)}
                  canPlayFullTracks={Boolean(spotifyUser)}
                />
              )}

              {activeView.type === 'settings' && (
                <SettingsView
                  spotifyUser={spotifyUser}
                  spotifySdkReady={spotifySdkReady}
                  eqBands={eqBands}
                  likedCount={likedIds.size}
                  customPlaylistCount={customPlaylists.length}
                  localTrackCount={tracks.filter((t) => t.isLocal).length}
                  onSpotifyLogin={() => void handleConnectSpotify()}
                  onSpotifyLogout={() => void handleLogoutSpotify()}
                  onOpenImportModal={() => setImportModalOpen(true)}
                  onOpenEqDrawer={() => {
                    setDrawerTab('eq');
                    setDrawerOpen(true);
                  }}
                  onApplyEqPreset={handleApplyEqPreset}
                  onUploadFiles={handleUploadFiles}
                  onClearCachedTracks={handleClearCachedTracks}
                />
              )}

              {activeView.type === 'playlist' && activePlaylist && (
                <PlaylistView
                  playlist={activePlaylist}
                  allTracks={tracks}
                  isLoading={loadingPlaylistId === activePlaylist.id}
                  currentTrack={currentTrack}
                  isPlaying={isPlaying}
                  likedIds={likedIds}
                  customPlaylists={customPlaylists}
                  onPlayTrack={handlePlayTrackFromList}
                  onPlayPlaylist={(pl, shuf) => void handlePlayPlaylist(pl, shuf)}
                  onTogglePlayPause={handleTogglePlayPause}
                  onToggleLike={handleToggleLike}
                  onAddToPlaylist={handleAddToPlaylist}
                  onAddToQueue={handleAddToQueue}
                  onDeletePlaylist={handleDeletePlaylist}
                  canPlayFullTracks={Boolean(spotifyUser)}
                />
              )}
            </div>
          </div>

          {/* Bottom Player Bar */}
          <PlayerBar
            currentTrack={currentTrack}
            isPlaying={isPlaying}
            currentTime={currentTime}
            duration={duration}
            volume={volume}
            isMuted={isMuted}
            shuffle={shuffle}
            repeatMode={repeatMode}
            isLiked={currentTrack ? likedIds.has(currentTrack.id) : false}
            drawerOpen={drawerOpen}
            drawerTab={drawerTab}
            onTogglePlayPause={handleTogglePlayPause}
            onPrev={handlePrev}
            onNext={handleNext}
            onSeek={handleSeek}
            onVolumeChange={(v) => {
              setVolume(v);
              audioEngine.setVolume(v);
              if (v === 0) setIsMuted(true);
              else if (isMuted) setIsMuted(false);
            }}
            onToggleMute={() => {
              const next = !isMuted;
              setIsMuted(next);
              audioEngine.setMuted(next);
            }}
            onToggleShuffle={() => setShuffle((s) => !s)}
            onCycleRepeat={() => {
              setRepeatMode((m) => (m === 'off' ? 'all' : m === 'all' ? 'one' : 'off'));
            }}
            onToggleLike={() => currentTrack && handleToggleLike(currentTrack.id)}
            onToggleDrawerTab={(tab) => {
              if (drawerOpen && drawerTab === tab) {
                setDrawerOpen(false);
              } else {
                setDrawerTab(tab);
                setDrawerOpen(true);
              }
            }}
            onOpenFullscreen={() => setFullscreenOpen(true)}
          />

          {/* Mobile Bottom Navigation Bar */}
          <MobileBottomNav activeView={activeView} onNavigate={navigate} />
        </main>

        {/* Right Drawer */}
        {drawerOpen && (
          <RightDrawer
            isOpen={drawerOpen}
            activeTab={drawerTab}
            onChangeTab={setDrawerTab}
            onClose={() => setDrawerOpen(false)}
            currentTrack={currentTrack}
            currentTime={currentTime}
            isPlaying={isPlaying}
            likedIds={likedIds}
            queue={queue}
            eqBands={eqBands}
            onToggleLike={(id) => handleToggleLike(id)}
            onPlayFromQueue={(t) => void startTrack(t)}
            onRemoveFromQueue={(id) => setQueue((prev) => prev.filter((t) => t.id !== id))}
            onSeek={handleSeek}
            onUpdateEqBand={(idx, gain) => {
              setEqBands((prev) => prev.map((b, i) => (i === idx ? { ...b, gain } : b)));
              audioEngine.setEqBand(idx, gain);
            }}
            onApplyEqPreset={handleApplyEqPreset}
          />
        )}
      </div>

      {/* Fullscreen Player Modal */}
      {fullscreenOpen && currentTrack && (
        <FullscreenPlayer
          track={currentTrack}
          isPlaying={isPlaying}
          currentTime={currentTime}
          duration={duration}
          isLiked={likedIds.has(currentTrack.id)}
          onClose={() => setFullscreenOpen(false)}
          onTogglePlayPause={handleTogglePlayPause}
          onPrev={handlePrev}
          onNext={handleNext}
          onSeek={handleSeek}
          onToggleLike={() => handleToggleLike(currentTrack.id)}
        />
      )}

      {/* Playlist Import Modal */}
      {importModalOpen && (
        <PlaylistImportModal
          spotifySessionToken={spotifySessionToken}
          onClose={() => setImportModalOpen(false)}
          onImported={handleImportedPlaylist}
        />
      )}

      {/* Spotify Setup Modal Fallback */}
      {spotifySetupUri && (
        <SpotifySetupModal
          redirectUri={spotifySetupUri}
          onClose={() => setSpotifySetupUri(null)}
        />
      )}

      {/* Authentication Gate Modal */}
      {authGateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl border border-white/[0.12] bg-[#141720] p-6 text-center shadow-2xl">
            <h3 className="text-xl font-bold text-white">Требуется вход в Spotify</h3>
            <p className="mt-2 text-xs text-[#9CA3AF]">
              Чтобы слушать полные треки и использовать синхронизацию, войдите в свой аккаунт Spotify.
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => {
                  setAuthGateOpen(false);
                  void handleConnectSpotify();
                }}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#1DB954] text-xs font-bold text-white hover:bg-[#1ed760]"
              >
                <span>Войти в Spotify</span>
              </button>
              <button
                type="button"
                onClick={() => setAuthGateOpen(false)}
                className="min-h-[40px] text-xs font-medium text-[#8E94A4] hover:text-white"
              >
                Продолжить без входа
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-[#222634] px-4 py-2.5 text-xs font-medium text-white shadow-xl border border-white/[0.1] backdrop-blur-md">
          {toast}
        </div>
      )}
    </div>
  );
}
