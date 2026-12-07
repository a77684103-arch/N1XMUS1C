import { useState } from 'react';
import { Heart, ListPlus, Pause, Play, Plus, Check } from 'lucide-react';
import { Playlist, Track } from '../types/music';
import { formatPlays, formatTime } from '../utils/format';
import { CoverArt } from './CoverArt';

interface TrackListProps {
  tracks: Track[];
  currentTrackId: string | null;
  isPlaying: boolean;
  likedIds: Set<string>;
  customPlaylists: Playlist[];
  onPlayTrack: (track: Track, contextTracks: Track[]) => void;
  onToggleLike: (trackId: string) => void;
  onAddToPlaylist: (playlistId: string, trackId: string) => void;
  onAddToQueue: (track: Track) => void;
  showAlbum?: boolean;
  showPlays?: boolean;
  canPlayFullTracks?: boolean;
}

export function TrackList({
  tracks,
  currentTrackId,
  isPlaying,
  likedIds,
  customPlaylists,
  onPlayTrack,
  onToggleLike,
  onAddToPlaylist,
  onAddToQueue,
  showAlbum = true,
  showPlays = false,
  canPlayFullTracks = false,
}: TrackListProps) {
  const [menuTrackId, setMenuTrackId] = useState<string | null>(null);

  if (tracks.length === 0) {
    return (
      <div className="rounded-xl border border-white/[0.07] bg-[#14161D] px-6 py-12 text-center">
        <p className="text-sm font-medium text-[#E5E7EB]">Здесь пока пусто</p>
        <p className="mt-1 text-xs text-[#8E94A4]">
          Добавьте треки в плейлист или загрузите собственное аудио с устройства.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Table header */}
      <div className="grid grid-cols-[36px_minmax(0,1fr)_96px] items-center gap-3 border-b border-white/[0.07] px-3 pb-2 text-xs font-medium text-[#8E94A4] md:grid-cols-[40px_minmax(0,2fr)_minmax(0,1.2fr)_110px]">
        <span className="text-center">#</span>
        <span>Трек</span>
        <span className="hidden md:block">{showPlays ? 'Прослушивания' : showAlbum ? 'Альбом' : 'Жанр'}</span>
        <span className="text-right">Время</span>
      </div>

      {/* Rows */}
      <div className="divide-y divide-white/[0.04]">
        {tracks.map((track, idx) => {
          const isCurrent = track.id === currentTrackId;
          const isLiked = likedIds.has(track.id);
          const isMenuOpen = menuTrackId === track.id;

          return (
            <div
              key={track.id}
              onDoubleClick={() => onPlayTrack(track, tracks)}
              className={`group relative grid grid-cols-[36px_minmax(0,1fr)_96px] items-center gap-3 rounded-lg px-3 py-2 transition-colors duration-150 md:grid-cols-[40px_minmax(0,2fr)_minmax(0,1.2fr)_110px] ${
                isCurrent ? 'bg-white/[0.07]' : 'hover:bg-white/[0.04]'
              }`}
            >
              {/* Index / Play button */}
              <div className="flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => onPlayTrack(track, tracks)}
                  aria-label={isCurrent && isPlaying ? `Пауза ${track.title}` : `Играть ${track.title}`}
                  className="flex h-8 w-8 items-center justify-center rounded-md text-xs text-[#8E94A4] transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-[#FFCC00]"
                >
                  {isCurrent && isPlaying ? (
                    <>
                      <span className="flex items-end gap-0.5 group-hover:hidden">
                        <span className="h-3 w-0.5 animate-pulse bg-[#FFCC00]" />
                        <span className="h-4 w-0.5 animate-pulse bg-[#FFCC00]" />
                        <span className="h-2 w-0.5 animate-pulse bg-[#FFCC00]" />
                      </span>
                      <Pause size={15} className="hidden text-[#FFCC00] group-hover:block" />
                    </>
                  ) : (
                    <>
                      <span className={`font-mono-tabular group-hover:hidden ${isCurrent ? 'text-[#FFCC00]' : ''}`}>
                        {idx + 1}
                      </span>
                      <Play size={15} className="hidden fill-current text-white group-hover:block" />
                    </>
                  )}
                </button>
              </div>

              {/* Cover + Title + Artist */}
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => onPlayTrack(track, tracks)}
                  className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md"
                >
                  <CoverArt
                    src={track.coverUrl}
                    alt={track.title}
                    accentColor={track.accentColor}
                    className="h-10 w-10"
                    iconSize={18}
                  />
                </button>
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onPlayTrack(track, tracks)}
                    className={`block w-full truncate text-left text-sm font-medium transition-colors ${
                      isCurrent ? 'text-[#FFCC00]' : 'text-[#F4F5F7] group-hover:text-white'
                    }`}
                  >
                    {track.title}
                  </button>
                  <div className="flex items-center gap-1.5 truncate text-xs text-[#8E94A4]">
                    <span className="truncate">{track.artist}</span>
                    {track.isLocal && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#38BDF8]">Локальный файл</span>
                      </>
                    )}
                    {track.isYouTube && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#FF4D4D]">YouTube</span>
                      </>
                    )}
                    {track.isSpotify && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#1DB954]">Spotify</span>
                      </>
                    )}
                    {track.isStream && !track.isSpotify && !track.isYouTube && (
                      <>
                        <span aria-hidden="true">·</span>
                        {canPlayFullTracks ? (
                          <span className="text-[#FF4D4D]">YouTube</span>
                        ) : (
                          <span>Превью 30с</span>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Album / Plays */}
              <div className="hidden min-w-0 truncate text-xs text-[#8E94A4] md:block">
                {showPlays ? (
                  <span className="font-mono-tabular">{formatPlays(track.plays)}</span>
                ) : showAlbum ? (
                  track.album
                ) : (
                  track.genre
                )}
              </div>

              {/* Actions + Duration */}
              <div className="flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => onToggleLike(track.id)}
                  aria-label={isLiked ? 'Убрать из любимых' : 'Нравится'}
                  className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                    isLiked
                      ? 'text-[#FFCC00]'
                      : 'text-[#8E94A4] opacity-0 hover:text-white group-hover:opacity-100 focus-visible:opacity-100'
                  }`}
                >
                  <Heart size={15} className={isLiked ? 'fill-current' : ''} />
                </button>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setMenuTrackId(isMenuOpen ? null : track.id)}
                    aria-label="Действия с треком"
                    className="flex h-8 w-8 items-center justify-center rounded-md text-[#8E94A4] opacity-0 transition-colors hover:text-white group-hover:opacity-100 focus-visible:opacity-100"
                  >
                    <Plus size={16} />
                  </button>

                  {isMenuOpen && (
                    <div
                      onMouseLeave={() => setMenuTrackId(null)}
                      className="absolute right-0 top-9 z-30 w-56 rounded-xl border border-white/[0.1] bg-[#181B24] p-1.5 shadow-2xl"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onAddToQueue(track);
                          setMenuTrackId(null);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#E5E7EB] transition-colors hover:bg-white/[0.08]"
                      >
                        <ListPlus size={14} className="text-[#8E94A4]" />
                        <span>Добавить в очередь</span>
                      </button>

                      {customPlaylists.length > 0 && (
                        <div className="my-1 border-t border-white/[0.07] pt-1">
                          <div className="px-3 py-1 text-[11px] font-medium text-[#8E94A4]">
                            В плейлист:
                          </div>
                          {customPlaylists.map((pl) => {
                            const alreadyIn = pl.trackIds.includes(track.id);
                            return (
                              <button
                                key={pl.id}
                                type="button"
                                onClick={() => {
                                  onAddToPlaylist(pl.id, track.id);
                                  setMenuTrackId(null);
                                }}
                                className="flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-xs text-[#E5E7EB] transition-colors hover:bg-white/[0.08]"
                              >
                                <span className="truncate">{pl.title}</span>
                                {alreadyIn && <Check size={13} className="shrink-0 text-[#FFCC00]" />}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <span className="font-mono-tabular w-10 text-right text-xs text-[#8E94A4]">
                  {formatTime(
                    canPlayFullTracks && track.isStream && !track.isYouTube && track.fullDuration
                      ? track.fullDuration
                      : track.duration
                  )}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
