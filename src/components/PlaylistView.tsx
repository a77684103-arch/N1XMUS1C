import { Pause, Play, Shuffle, Trash2 } from 'lucide-react';
import { Playlist, Track } from '../types/music';
import { formatTotalMinutes, pluralizeTracks } from '../utils/format';
import { CoverArt } from './CoverArt';
import { TrackList } from './TrackList';

interface PlaylistViewProps {
  playlist: Playlist;
  allTracks: Track[];
  isLoading: boolean;
  currentTrack: Track | null;
  isPlaying: boolean;
  likedIds: Set<string>;
  customPlaylists: Playlist[];
  onPlayTrack: (track: Track, contextTracks: Track[]) => void;
  onPlayPlaylist: (playlist: Playlist, shuffle?: boolean) => void;
  onTogglePlayPause: () => void;
  onToggleLike: (trackId: string) => void;
  onAddToPlaylist: (playlistId: string, trackId: string) => void;
  onAddToQueue: (track: Track) => void;
  onDeletePlaylist: (playlistId: string) => void;
  canPlayFullTracks?: boolean;
}

export function PlaylistView({
  playlist,
  allTracks,
  isLoading,
  currentTrack,
  isPlaying,
  likedIds,
  customPlaylists,
  onPlayTrack,
  onPlayPlaylist,
  onTogglePlayPause,
  onToggleLike,
  onAddToPlaylist,
  onAddToQueue,
  onDeletePlaylist,
  canPlayFullTracks = false,
}: PlaylistViewProps) {
  const playlistTracks = playlist.trackIds
    .map((id) => allTracks.find((t) => t.id === id))
    .filter((t): t is Track => Boolean(t));

  const totalSeconds = playlistTracks.reduce(
    (acc, t) =>
      acc + (canPlayFullTracks && t.isStream && !t.isYouTube && t.fullDuration ? t.fullDuration : t.duration),
    0
  );
  const isPlaylistPlaying =
    isPlaying && currentTrack !== null && playlist.trackIds.includes(currentTrack.id);

  return (
    <div className="space-y-8 pb-10">
      {/* Header */}
      <div
        className="flex flex-col gap-6 rounded-2xl border border-white/[0.08] p-6 md:flex-row md:items-end"
        style={{
          backgroundImage: `linear-gradient(135deg, ${playlist.accentColor}22 0%, #13151D 60%)`,
        }}
      >
        <CoverArt
          src={playlist.coverUrl}
          alt={playlist.title}
          accentColor={playlist.accentColor}
          className="h-44 w-44 shrink-0 rounded-xl shadow-2xl md:h-52 md:w-52"
          iconSize={48}
        />

        <div className="min-w-0 flex-1 space-y-3">
          <div className="text-xs font-medium text-[#9CA3AF]">
            {playlist.isCustom
              ? 'Личный плейлист'
              : playlist.isRemote
                ? 'Подборка стриминга'
                : 'Подборка редакции'}
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white [text-wrap:balance] md:text-4xl">
            {playlist.title}
          </h1>
          <p className="max-w-2xl text-sm text-[#B4BAC8]">{playlist.description}</p>

          <div className="flex flex-wrap items-center gap-2 text-xs text-[#9CA3AF]">
            <span className="font-semibold text-white">{playlist.curator || 'Вы'}</span>
            <span aria-hidden="true">·</span>
            <span>{pluralizeTracks(playlistTracks.length)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{formatTotalMinutes(totalSeconds)}</span>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={playlistTracks.length === 0}
              onClick={() =>
                isPlaylistPlaying ? onTogglePlayPause() : onPlayPlaylist(playlist, false)
              }
              className="flex items-center gap-2 rounded-xl bg-[#FFCC00] px-6 py-3 text-sm font-bold text-[#0B0C10] transition-transform hover:scale-[1.02] disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              {isPlaylistPlaying ? (
                <>
                  <Pause size={17} className="fill-current" />
                  <span>Пауза</span>
                </>
              ) : (
                <>
                  <Play size={17} className="fill-current" />
                  <span>Слушать</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={playlistTracks.length === 0}
              onClick={() => onPlayPlaylist(playlist, true)}
              className="flex items-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.05] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/[0.1] disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Shuffle size={16} />
              <span>Вперемешку</span>
            </button>

            {playlist.isCustom && (
              <button
                type="button"
                onClick={() => onDeletePlaylist(playlist.id)}
                className="flex items-center gap-1.5 rounded-xl border border-white/[0.08] px-4 py-3 text-xs font-medium text-[#9CA3AF] transition-colors hover:border-red-500/40 hover:text-red-400 whitespace-nowrap shrink-0"
              >
                <Trash2 size={14} />
                <span>Удалить плейлист</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tracks */}
      {isLoading ? (
        <div className="space-y-2 rounded-xl border border-white/[0.07] bg-[#13151C] p-4">
          {[0, 1, 2, 3, 4, 5].map((row) => (
            <div key={row} className="h-12 animate-pulse rounded-lg bg-white/[0.04]" />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-white/[0.07] bg-[#13151C] p-3">
          <TrackList
            tracks={playlistTracks}
            currentTrackId={currentTrack?.id ?? null}
            isPlaying={isPlaying}
            likedIds={likedIds}
            customPlaylists={customPlaylists}
            onPlayTrack={onPlayTrack}
            onToggleLike={onToggleLike}
            onAddToPlaylist={onAddToPlaylist}
            onAddToQueue={onAddToQueue}
            canPlayFullTracks={canPlayFullTracks}
          />
        </div>
      )}
    </div>
  );
}
