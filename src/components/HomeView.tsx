import { Pause, Play, Radio } from 'lucide-react';
import { MOOD_OPTIONS } from '../data/catalog';
import { ActiveView, MoodId, Playlist, Track } from '../types/music';
import { CoverArt } from './CoverArt';
import { TrackList } from './TrackList';
import { WaveCanvas } from './WaveCanvas';

interface HomeViewProps {
  tracks: Track[];
  chartTracks: Track[];
  playlists: Playlist[];
  chartsLoading: boolean;
  currentTrack: Track | null;
  isPlaying: boolean;
  isWaveActive: boolean;
  waveMood: MoodId;
  likedIds: Set<string>;
  customPlaylists: Playlist[];
  onStartWave: (mood?: MoodId) => void;
  onSelectWaveMood: (mood: MoodId) => void;
  onOpenPlaylist: (view: ActiveView) => void;
  onPlayPlaylist: (playlist: Playlist) => void;
  onPlayTrack: (track: Track, contextTracks: Track[]) => void;
  onToggleLike: (trackId: string) => void;
  onAddToPlaylist: (playlistId: string, trackId: string) => void;
  onAddToQueue: (track: Track) => void;
  canPlayFullTracks?: boolean;
}

export function HomeView({
  tracks,
  chartTracks,
  playlists,
  chartsLoading,
  currentTrack,
  isPlaying,
  isWaveActive,
  waveMood,
  likedIds,
  customPlaylists,
  onStartWave,
  onSelectWaveMood,
  onOpenPlaylist,
  onPlayPlaylist,
  onPlayTrack,
  onToggleLike,
  onAddToPlaylist,
  onAddToQueue,
  canPlayFullTracks = false,
}: HomeViewProps) {
  const activeMoodObj = MOOD_OPTIONS.find((m) => m.id === waveMood) ?? MOOD_OPTIONS[0];
  const heroAccent =
    isWaveActive && currentTrack ? currentTrack.accentColor : activeMoodObj.accent;

  const topTracks =
    chartTracks.length > 0
      ? chartTracks.slice(0, 12)
      : [...tracks].sort((a, b) => b.plays - a.plays).slice(0, 10);

  const quickPlaylists = playlists.slice(0, 6);
  const remoteMixes = playlists.filter((p) => p.isRemote).slice(0, 5);
  const editorialMixes =
    remoteMixes.length > 0
      ? remoteMixes
      : playlists.filter((p) => !p.isCustom).slice(0, 5);

  const hour = new Date().getHours();
  const greeting =
    hour < 6
      ? 'Доброй ночи'
      : hour < 12
        ? 'Доброе утро'
        : hour < 18
          ? 'Добрый день'
          : 'Добрый вечер';

  return (
    <div className="space-y-10 pb-10">
      {/* Hero Focal Anchor: Моя волна */}
      <section className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#12141C] px-6 py-8 md:px-9 md:py-10">
        <div className="absolute inset-0">
          <WaveCanvas isPlaying={isPlaying} accentColor={heroAccent} intensity="hero" />
        </div>

        <div className="relative z-10 flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div className="max-w-xl space-y-4">
            <div className="flex items-center gap-2 text-xs font-medium text-[#9CA3AF]">
              <Radio size={14} style={{ color: heroAccent }} />
              <span>Персональный поток</span>
              <span aria-hidden="true">·</span>
              <span>{activeMoodObj.label}</span>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-white [text-wrap:balance] md:text-5xl">
              Моя волна
            </h1>

            <p className="max-w-md text-sm leading-relaxed text-[#B4BAC8]">
              {isWaveActive && currentTrack
                ? `Сейчас в потоке: ${currentTrack.title} — ${currentTrack.artist}`
                : activeMoodObj.desc}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onStartWave(waveMood)}
                style={{ backgroundColor: heroAccent }}
                className="flex items-center gap-2.5 rounded-xl px-6 py-3 text-sm font-bold text-[#0B0C10] transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap shrink-0"
              >
                {isWaveActive && isPlaying ? (
                  <>
                    <Pause size={17} className="fill-current" />
                    <span>Пауза</span>
                  </>
                ) : (
                  <>
                    <Play size={17} className="fill-current" />
                    <span>{isWaveActive ? 'Продолжить волну' : 'Запустить волну'}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Mood Tuning Selector */}
          <div className="space-y-2.5 lg:max-w-md">
            <div className="text-xs font-medium text-[#9CA3AF]">Настроить настроение</div>
            <div className="flex flex-wrap gap-1.5">
              {MOOD_OPTIONS.map((mood) => {
                const selected = mood.id === waveMood;
                return (
                  <button
                    key={mood.id}
                    type="button"
                    onClick={() => onSelectWaveMood(mood.id)}
                    className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      selected
                        ? 'bg-white text-[#0B0C10]'
                        : 'border border-white/[0.1] bg-[#0B0C10]/60 text-[#D1D5DB] hover:border-white/[0.2] hover:text-white'
                    }`}
                  >
                    {mood.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Quick Picks */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold tracking-tight text-white">{greeting}</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {quickPlaylists.map((pl) => {
            const isActivePl =
              currentTrack !== null && pl.trackIds.includes(currentTrack.id);
            return (
              <div
                key={pl.id}
                onClick={() => onOpenPlaylist({ type: 'playlist', playlistId: pl.id })}
                className="group flex cursor-pointer items-center justify-between gap-3 overflow-hidden rounded-xl border border-white/[0.06] bg-[#161822] pr-3 transition-colors hover:bg-[#1D202C]"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <CoverArt
                    src={pl.coverUrl}
                    alt={pl.title}
                    accentColor={pl.accentColor}
                    className="h-16 w-16 shrink-0"
                    iconSize={22}
                  />
                  <div className="min-w-0 py-2">
                    <div
                      className={`truncate text-sm font-semibold ${
                        isActivePl ? 'text-[#FFCC00]' : 'text-white'
                      }`}
                    >
                      {pl.title}
                    </div>
                    <div className="truncate text-xs text-[#8E94A4]">{pl.subtitle}</div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onPlayPlaylist(pl);
                  }}
                  aria-label={`Включить ${pl.title}`}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FFCC00] text-[#0B0C10] opacity-0 shadow-lg transition-all duration-150 hover:scale-105 group-hover:opacity-100 focus-visible:opacity-100"
                >
                  <Play size={16} className="ml-0.5 fill-current" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Editorial / Global Chart Mixes */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-xl font-bold tracking-tight text-white">
            {remoteMixes.length > 0 ? 'Мировые подборки' : 'Собрано для вас'}
          </h2>
          <span className="text-xs text-[#8E94A4]">Актуальные плейлисты стриминга</span>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {editorialMixes.map((pl) => (
            <div
              key={pl.id}
              onClick={() => onOpenPlaylist({ type: 'playlist', playlistId: pl.id })}
              className="group cursor-pointer rounded-xl border border-white/[0.06] bg-[#14161E] p-3.5 transition-colors hover:bg-[#1B1E29]"
            >
              <div className="relative aspect-square w-full overflow-hidden rounded-lg">
                <CoverArt
                  src={pl.coverUrl}
                  alt={pl.title}
                  accentColor={pl.accentColor}
                  className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
                  iconSize={32}
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onPlayPlaylist(pl);
                  }}
                  aria-label={`Играть ${pl.title}`}
                  className="absolute bottom-2.5 right-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-[#FFCC00] text-[#0B0C10] opacity-0 shadow-xl transition-all duration-150 hover:scale-105 group-hover:opacity-100 focus-visible:opacity-100"
                >
                  <Play size={16} className="ml-0.5 fill-current" />
                </button>
              </div>
              <div className="mt-3 space-y-1">
                <div className="truncate text-sm font-semibold text-white">{pl.title}</div>
                <div className="truncate text-xs text-[#8E94A4]">{pl.subtitle}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Top Chart */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-xl font-bold tracking-tight text-white">Чарт сейчас</h2>
          <span className="text-xs text-[#8E94A4]">
            {chartsLoading ? 'Обновляем чарт...' : 'Популярные мировые и локальные треки'}
          </span>
        </div>

        {chartsLoading && topTracks.length === 0 ? (
          <div className="space-y-2 rounded-xl border border-white/[0.07] bg-[#13151C] p-4">
            {[0, 1, 2, 3, 4].map((row) => (
              <div key={row} className="h-12 animate-pulse rounded-lg bg-white/[0.04]" />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-white/[0.07] bg-[#13151C] p-3">
            <TrackList
              tracks={topTracks}
              currentTrackId={currentTrack?.id ?? null}
              isPlaying={isPlaying}
              likedIds={likedIds}
              customPlaylists={customPlaylists}
              onPlayTrack={onPlayTrack}
              onToggleLike={onToggleLike}
              onAddToPlaylist={onAddToPlaylist}
              onAddToQueue={onAddToQueue}
              showAlbum
              canPlayFullTracks={canPlayFullTracks}
            />
          </div>
        )}
      </section>
    </div>
  );
}
