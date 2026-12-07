import { useState } from 'react';
import { ArrowRightLeft, LogOut, Sliders, Trash2, Upload } from 'lucide-react';
import { EQ_PRESETS } from '../audio/AudioEngine';
import { EqualizerBand, SpotifyUserProfile } from '../types/music';
import { PWAInstallButton } from './PWAInstallButton';
import { SpotifySignInButton } from './SpotifySignInButton';

interface SettingsViewProps {
  spotifyUser: SpotifyUserProfile | null;
  spotifySdkReady: boolean;
  eqBands: EqualizerBand[];
  likedCount: number;
  customPlaylistCount: number;
  localTrackCount: number;
  onSpotifyLogin: () => void;
  onSpotifyLogout: () => void;
  onOpenImportModal: () => void;
  onOpenEqDrawer: () => void;
  onApplyEqPreset: (gains: number[]) => void;
  onUploadFiles: (files: FileList) => void;
  onClearCachedTracks: () => void;
}

export function SettingsView({
  spotifyUser,
  spotifySdkReady,
  eqBands,
  likedCount,
  customPlaylistCount,
  localTrackCount,
  onSpotifyLogin,
  onSpotifyLogout,
  onOpenImportModal,
  onOpenEqDrawer,
  onApplyEqPreset,
  onUploadFiles,
  onClearCachedTracks,
}: SettingsViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <div className="space-y-8 pb-10">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white">Настройки</h1>
        <p className="mt-1 text-sm text-[#8E94A4]">
          Подключённый аккаунт Spotify, перенос плейлистов и параметры звучания.
        </p>
      </div>

      {/* Connected Music Services */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-white">Музыкальные сервисы</h2>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {/* Spotify */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#141720] p-5">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-white">Spotify</span>
                <span
                  className={`text-xs font-medium ${
                    spotifyUser ? 'text-[#1DB954]' : 'text-[#8E94A4]'
                  }`}
                >
                  {spotifyUser ? 'Подключён' : 'Не подключён'}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[#9CA3AF]">
                {spotifyUser
                  ? `Профиль: ${spotifyUser.displayName} · Тариф ${spotifyUser.product}${
                      spotifySdkReady ? ' · Web Playback активен' : ''
                    }`
                  : 'Синхронизирует ваши плейлисты, лайки и воспроизведение через Spotify.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {spotifyUser ? (
                <button
                  type="button"
                  onClick={onSpotifyLogout}
                  className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/[0.12] px-3.5 text-xs font-medium text-[#D1D5DB] hover:bg-white/[0.06] hover:text-white"
                >
                  <LogOut size={13} />
                  <span>Выйти из Spotify</span>
                </button>
              ) : (
                <SpotifySignInButton onClick={onSpotifyLogin} />
              )}
            </div>
          </div>

          {/* Apple Music */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#141720] p-5">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#FC3C44] text-[11px] font-black text-white">
                    ♪
                  </span>
                  <span className="text-sm font-bold text-white">Apple Music</span>
                </div>
                <span className="text-xs font-medium text-[#FC3C44]">
                  Каталог подключён
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[#9CA3AF]">
                Глобальный каталог треков, поиск с официальными обложками и превью, а также перенос любых плейлистов и альбомов по ссылке music.apple.com.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenImportModal}
                className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#FC3C44]/40 bg-[#FC3C44]/10 px-3.5 text-xs font-bold text-[#FC3C44] hover:bg-[#FC3C44]/20"
              >
                <ArrowRightLeft size={13} />
                <span>Импорт из Apple Music</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Playlist Transfer */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#141720] p-5 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <h2 className="text-sm font-bold text-white">Перенос музыки из других сервисов</h2>
          <p className="text-xs leading-relaxed text-[#9CA3AF]">
            Импортируйте плейлисты по ссылке из Apple Music, Spotify, Яндекс Музыки и Звук.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenImportModal}
          className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#FFCC00] px-4 text-xs font-bold text-[#0B0C10] hover:bg-[#FFD633] whitespace-nowrap shrink-0"
        >
          <ArrowRightLeft size={15} />
          <span>Перенести плейлист</span>
        </button>
      </section>

      {/* Equalizer & Sound */}
      <section className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#141720] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-white">Звук и эквалайзер</h2>
            <p className="mt-0.5 text-xs text-[#9CA3AF]">
              Выберите пресет частот или настройте 5 полос вручную.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenEqDrawer}
            className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/[0.12] px-3.5 text-xs font-medium text-white hover:bg-white/[0.06]"
          >
            <Sliders size={14} className="text-[#FFCC00]" />
            <span>Открыть ползунки</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {Object.entries(EQ_PRESETS).map(([name, gains]) => {
            const isMatch = eqBands.every((b, idx) => b.gain === gains[idx]);
            return (
              <button
                key={name}
                type="button"
                onClick={() => onApplyEqPreset(gains)}
                className={`min-h-[40px] rounded-lg px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isMatch
                    ? 'bg-[#FFCC00] font-semibold text-[#0B0C10]'
                    : 'border border-white/[0.08] bg-[#0B0C10]/70 text-[#D1D5DB] hover:text-white'
                }`}
              >
                {name}
              </button>
            );
          })}
        </div>
      </section>

      {/* Local Media, PWA & Data */}
      <section className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#141720] p-5">
        <div>
          <h2 className="text-sm font-bold text-white">Медиатека и приложение</h2>
          <p className="mt-1 text-xs text-[#9CA3AF]">
            <span>Любимых треков: {likedCount}</span>
            <span aria-hidden="true"> · </span>
            <span>Своих плейлистов: {customPlaylistCount}</span>
            <span aria-hidden="true"> · </span>
            <span>Локальных файлов: {localTrackCount}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-white/[0.12] bg-[#0B0C10] px-4 text-xs font-medium text-white hover:border-white/[0.25]">
            <Upload size={14} className="text-[#FFCC00]" />
            <span>Загрузить MP3 / FLAC с устройства</span>
            <input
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
          </label>

          <PWAInstallButton />

          {confirmClear ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearCachedTracks();
                  setConfirmClear(false);
                }}
                className="min-h-[40px] rounded-lg bg-red-500/20 px-3 text-xs font-semibold text-red-300 hover:bg-red-500/30"
              >
                Подтвердить очистку кэша
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[40px] rounded-lg px-2.5 text-xs text-[#8E94A4] hover:text-white"
              >
                Отмена
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/[0.1] px-3.5 text-xs text-[#9CA3AF] hover:border-red-400/30 hover:text-red-300"
            >
              <Trash2 size={13} />
              <span>Очистить кэш треков</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
