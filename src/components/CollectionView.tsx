import { useState } from 'react';
import { ArrowRightLeft, Heart, Play, Upload } from 'lucide-react';
import { ActiveView, Playlist, Track } from '../types/music';
import { pluralizeTracks } from '../utils/format';
import { CoverArt } from './CoverArt';
import { TrackList } from './TrackList';

interface CollectionViewProps {
  tracks: Track[];
  likedIds: Set<string>;
  customPlaylists: Playlist[];
  currentTrack: Track | null;
  isPlaying: boolean;
  onPlayTrack: (track: Track, contextTracks: Track[]) => void;
  onToggleLike: (trackId: string) => void;
  onAddToPlaylist: (playlistId: string, trackId: string) => void;
  onAddToQueue: (track: Track) => void;
  onOpenPlaylist: (view: ActiveView) => void;
  onCreatePlaylist: (name: string) => void;
  onOpenImportModal: () => void;
  canPlayFullTracks?: boolean;
}

export function CollectionView({
  tracks,
  likedIds,
  customPlaylists,
  currentTrack,
  isPlaying,
  onPlayTrack,
  onToggleLike,
  onAddToPlaylist,
  onAddToQueue,
  onOpenPlaylist,
  onCreatePlaylist,
  onOpenImportModal,
  canPlayFullTracks = false,
}: CollectionViewProps) {
  const [tab, setTab] = useState<'liked' | 'local' | 'playlists'>('liked');
  const [newTitle, setNewTitle] = useState('');

  const likedTracks = tracks.filter((t) => likedIds.has(t.id));
  const localTracks = tracks.filter((t) => t.isLocal);

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">Моя коллекция</h1>
          <p className="mt-1 text-sm text-[#8E94A4]">
            Любимые треки, ваши плейлисты и загруженные аудиофайлы.
          </p>
        </div>

        {/* Actions & Segmented tabs */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenImportModal}
            className="flex min-h-[40px] items-center gap-2 rounded-xl border border-[#FFCC00]/40 bg-[#FFCC00]/10 px-3.5 text-xs font-semibold text-[#FFCC00] transition-colors hover:bg-[#FFCC00]/20 whitespace-nowrap shrink-0"
          >
            <ArrowRightLeft size={14} />
            <span>Перенести плейлист</span>
          </button>

          <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-white/[0.08] bg-[#14161E] p-1">
            <button
              type="button"
              onClick={() => setTab('liked')}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab === 'liked' ? 'bg-white text-[#0B0C10]' : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              Мне нравится ({likedTracks.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('playlists')}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab === 'playlists' ? 'bg-white text-[#0B0C10]' : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              Плейлисты ({customPlaylists.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('local')}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab === 'local' ? 'bg-white text-[#0B0C10]' : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              Загруженные ({localTracks.length})
            </button>
          </div>
        </div>
      </div>

      {tab === 'liked' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-gradient-to-r from-[#FFCC00]/15 via-[#151720] to-[#13151C] p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-[#FFCC00] text-[#0B0C10]">
                <Heart size={28} className="fill-current" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">Мне нравится</h2>
                <p className="text-xs text-[#9CA3AF]">{pluralizeTracks(likedTracks.length)}</p>
              </div>
            </div>
            {likedTracks.length > 0 && (
              <button
                type="button"
                onClick={() => onPlayTrack(likedTracks[0], likedTracks)}
                className="flex items-center gap-2 rounded-xl bg-[#FFCC00] px-5 py-2.5 text-sm font-bold text-[#0B0C10] transition-transform hover:scale-[1.02] whitespace-nowrap shrink-0"
              >
                <Play size={16} className="fill-current" />
                <span>Слушать всё</span>
              </button>
            )}
          </div>

          <div className="rounded-xl border border-white/[0.07] bg-[#13151C] p-3">
            <TrackList
              tracks={likedTracks}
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
        </div>
      )}

      {tab === 'playlists' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newTitle.trim()) return;
              onCreatePlaylist(newTitle.trim());
              setNewTitle('');
            }}
            className="flex flex-wrap items-center gap-3 rounded-xl border border-white/[0.08] bg-[#14161E] p-4"
          >
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Название нового плейлиста..."
              className="min-w-[220px] flex-1 rounded-lg border border-white/[0.1] bg-[#0B0C10] px-3.5 py-2 text-sm text-white placeholder-[#6B7280] focus:border-[#FFCC00] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#FFCC00] px-5 py-2 text-sm font-bold text-[#0B0C10] hover:bg-[#FFD633] whitespace-nowrap shrink-0"
            >
              Создать плейлист
            </button>
          </form>

          {customPlaylists.length === 0 ? (
            <div className="rounded-xl border border-white/[0.07] bg-[#13151C] px-6 py-12 text-center">
              <p className="text-sm font-medium text-white">У вас пока нет своих плейлистов</p>
              <p className="mt-1 text-xs text-[#8E94A4]">
                Создайте плейлист выше и добавляйте в него любимые треки кнопкой «+».
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {customPlaylists.map((pl) => (
                <div
                  key={pl.id}
                  onClick={() => onOpenPlaylist({ type: 'playlist', playlistId: pl.id })}
                  className="group cursor-pointer rounded-xl border border-white/[0.06] bg-[#14161E] p-3.5 transition-colors hover:bg-[#1B1E29]"
                >
                  <div className="aspect-square w-full overflow-hidden rounded-lg">
                    <CoverArt
                      src={pl.coverUrl}
                      alt={pl.title}
                      accentColor={pl.accentColor}
                      className="h-full w-full"
                      iconSize={32}
                    />
                  </div>
                  <div className="mt-3 truncate text-sm font-semibold text-white">{pl.title}</div>
                  <div className="truncate text-xs text-[#8E94A4]">
                    {pluralizeTracks(pl.trackIds.length)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'local' && (
        <div className="space-y-4">
          {localTracks.length === 0 ? (
            <div className="rounded-xl border border-white/[0.07] bg-[#13151C] px-6 py-12 text-center">
              <Upload size={24} className="mx-auto text-[#8E94A4]" />
              <p className="mt-3 text-sm font-medium text-white">Нет загруженных аудиофайлов</p>
              <p className="mt-1 text-xs text-[#8E94A4]">
                Нажмите «Загрузить свой MP3» в левом меню, чтобы добавить музыку с устройства.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-white/[0.07] bg-[#13151C] p-3">
              <TrackList
                tracks={localTracks}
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
      )}
    </div>
  );
}
