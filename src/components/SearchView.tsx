import { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Search, Upload, X } from 'lucide-react';
import { MOOD_OPTIONS } from '../data/catalog';
import { ActiveView, MoodId, Playlist, Track } from '../types/music';
import { CoverArt } from './CoverArt';
import { TrackList } from './TrackList';

const QUICK_ARTISTS = [
  'The Weeknd',
  'Miyagi',
  'Billie Eilish',
  'Скриптонит',
  'Daft Punk',
  'Земфира',
  'Linkin Park',
  'Макс Корж',
];

interface SearchViewProps {
  tracks: Track[];
  playlists: Playlist[];
  spotifySessionToken: string | null;
  currentTrack: Track | null;
  isPlaying: boolean;
  likedIds: Set<string>;
  customPlaylists: Playlist[];
  onPlayTrack: (track: Track, contextTracks: Track[]) => void;
  onToggleLike: (trackId: string) => void;
  onAddToPlaylist: (playlistId: string, trackId: string) => void;
  onAddToQueue: (track: Track) => void;
  onOpenPlaylist: (view: ActiveView) => void;
  onUploadFiles: (files: FileList) => void;
  onRegisterTracks: (newTracks: Track[]) => void;
}

export function SearchView({
  tracks,
  playlists,
  spotifySessionToken,
  currentTrack,
  isPlaying,
  likedIds,
  customPlaylists,
  onPlayTrack,
  onToggleLike,
  onAddToPlaylist,
  onAddToQueue,
  onOpenPlaylist,
  onUploadFiles,
  onRegisterTracks,
}: SearchViewProps) {
  const [query, setQuery] = useState('');
  const [selectedMood, setSelectedMood] = useState<MoodId>('all');
  const [remoteResults, setRemoteResults] = useState<Track[]>([]);
  const [searching, setSearching] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setRemoteResults([]);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    setSearching(true);
    const timer = window.setTimeout(async () => {
      try {
        const requests: Promise<Track[]>[] = [
          fetch(`/api/catalog/search?q=${encodeURIComponent(trimmed)}`, {
            signal: controller.signal,
          })
            .then((r) => (r.ok ? (r.json() as Promise<{ tracks?: Track[] }>) : { tracks: [] }))
            .then((d) => d.tracks ?? []),
        ];

        if (spotifySessionToken) {
          requests.unshift(
            fetch(`/api/spotify/search?q=${encodeURIComponent(trimmed)}`, {
              headers: { Authorization: `Bearer ${spotifySessionToken}` },
              signal: controller.signal,
            })
              .then((r) => (r.ok ? (r.json() as Promise<{ tracks?: Track[] }>) : { tracks: [] }))
              .then((d) => d.tracks ?? [])
          );
        }

        const batches = await Promise.all(requests);
        const merged: Track[] = [];
        const seen = new Set<string>();
        for (const list of batches) {
          for (const t of list) {
            const key = `${t.title.toLowerCase()}::${t.artist.toLowerCase()}`;
            if (!seen.has(key)) {
              seen.add(key);
              merged.push(t);
            }
          }
        }

        setRemoteResults(merged);
        if (merged.length > 0) {
          onRegisterTracks(merged);
        }
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setRemoteResults([]);
        }
      } finally {
        setSearching(false);
      }
    }, 320);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, spotifySessionToken, onRegisterTracks]);

  const localFilteredTracks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tracks.filter((t) => {
      if ((t.isStream || t.isSpotify) && q) return false;
      const moodOk = selectedMood === 'all' || t.moods.includes(selectedMood);
      if (!moodOk) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q) ||
        t.genre.toLowerCase().includes(q)
      );
    });
  }, [tracks, query, selectedMood]);

  const displayedTracks = useMemo(() => {
    if (!query.trim()) return localFilteredTracks;
    const seen = new Set<string>();
    const combined: Track[] = [];
    for (const t of [...remoteResults, ...localFilteredTracks]) {
      if (!seen.has(t.id)) {
        seen.add(t.id);
        combined.push(t);
      }
    }
    return combined;
  }, [query, remoteResults, localFilteredTracks]);

  const filteredPlaylists = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return playlists.slice(0, 4);
    return playlists.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    );
  }, [playlists, query]);

  return (
    <div className="space-y-8 pb-10">
      {/* Search Bar & Filter Tabs */}
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Поиск по всей музыке</h1>
          <p className="mt-1 text-xs text-[#8E94A4]">
            {spotifySessionToken
              ? 'Поиск по каталогам Apple Music, Spotify и глобальной базе треков.'
              : 'Каталог треков Apple Music и мировой музыки. Войдите через Spotify для синхронизации библиотеки.'}
          </p>
        </div>

        <div className="relative max-w-2xl">
          <Search
            size={18}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8E94A4]"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Например: The Weeknd, Miyagi, Скриптонит, Земфира, Daft Punk..."
            className="w-full rounded-xl border border-white/[0.1] bg-[#161922] py-3 pl-11 pr-10 text-sm text-white placeholder-[#6B7280] transition-colors focus:border-[#FFCC00] focus:outline-none"
          />
          {searching ? (
            <Loader2
              size={16}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 animate-spin text-[#FFCC00]"
            />
          ) : (
            query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Очистить поиск"
                className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[#8E94A4] hover:text-white"
              >
                <X size={16} />
              </button>
            )
          )}
        </div>

        {/* Quick Artist Prompts */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs text-[#8E94A4]">Часто ищут:</span>
          {QUICK_ARTISTS.map((artist) => (
            <button
              key={artist}
              type="button"
              onClick={() => setQuery(artist)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                query.toLowerCase() === artist.toLowerCase()
                  ? 'bg-white text-[#0B0C10]'
                  : 'border border-white/[0.08] bg-[#151720] text-[#D1D5DB] hover:border-white/[0.2] hover:text-white'
              }`}
            >
              {artist}
            </button>
          ))}
        </div>

        {/* Interactive Mood / Genre Filter when browsing without query */}
        {!query.trim() && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {MOOD_OPTIONS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMood(m.id)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  selectedMood === m.id
                    ? 'bg-[#FFCC00] text-[#0B0C10]'
                    : 'border border-white/[0.08] bg-[#151720] text-[#D1D5DB] hover:bg-[#1D202C] hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Matching Playlists */}
      {filteredPlaylists.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-white">
            {query ? 'Подходящие плейлисты' : 'Популярные подборки'}
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {filteredPlaylists.map((pl) => (
              <div
                key={pl.id}
                onClick={() => onOpenPlaylist({ type: 'playlist', playlistId: pl.id })}
                className="group cursor-pointer rounded-xl border border-white/[0.06] bg-[#14161E] p-3 transition-colors hover:bg-[#1B1E29]"
              >
                <div className="aspect-square w-full overflow-hidden rounded-lg">
                  <CoverArt
                    src={pl.coverUrl}
                    alt={pl.title}
                    accentColor={pl.accentColor}
                    className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
                    iconSize={28}
                  />
                </div>
                <div className="mt-2.5 truncate text-sm font-semibold text-white">{pl.title}</div>
                <div className="truncate text-xs text-[#8E94A4]">{pl.subtitle}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Matching Tracks */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-base font-semibold text-white">
            {query ? `Результаты поиска (${displayedTracks.length})` : `Треки (${displayedTracks.length})`}
          </h2>
          {searching && (
            <span className="text-xs text-[#8E94A4]">Ищем в каталоге...</span>
          )}
        </div>

        {searching && displayedTracks.length === 0 ? (
          <div className="space-y-2 rounded-xl border border-white/[0.07] bg-[#13151C] p-4">
            {[0, 1, 2, 3, 4].map((row) => (
              <div
                key={row}
                className="flex h-12 animate-pulse items-center gap-3 rounded-lg bg-white/[0.04] px-3"
              />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-white/[0.07] bg-[#13151C] p-3">
            <TrackList
              tracks={displayedTracks}
              currentTrackId={currentTrack?.id ?? null}
              isPlaying={isPlaying}
              likedIds={likedIds}
              customPlaylists={customPlaylists}
              onPlayTrack={onPlayTrack}
              onToggleLike={onToggleLike}
              onAddToPlaylist={onAddToPlaylist}
              onAddToQueue={onAddToQueue}
              canPlayFullTracks={Boolean(spotifySessionToken)}
            />
          </div>
        )}
      </section>

      {/* Drag & Drop Local MP3 Uploader */}
      <section
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            onUploadFiles(e.dataTransfer.files);
          }
        }}
        className={`flex flex-col items-center justify-between gap-4 rounded-xl border border-dashed px-6 py-6 transition-colors sm:flex-row ${
          isDragging
            ? 'border-[#FFCC00] bg-[#FFCC00]/10'
            : 'border-white/[0.15] bg-[#14161E]'
        }`}
      >
        <div className="space-y-1 text-center sm:text-left">
          <div className="text-sm font-semibold text-white">
            Добавьте свою музыку в медиатеку
          </div>
          <div className="text-xs text-[#8E94A4]">
            Перетащите сюда файлы MP3, WAV, OGG или FLAC — они проиграются с эквалайзером и визуализацией.
          </div>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="audio/*"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              onUploadFiles(e.target.files);
              e.target.value = '';
            }
          }}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-xs font-bold text-[#0B0C10] transition-colors hover:bg-[#E5E7EB] whitespace-nowrap shrink-0"
        >
          <Upload size={14} />
          <span>Выбрать файлы</span>
        </button>
      </section>
    </div>
  );
}
