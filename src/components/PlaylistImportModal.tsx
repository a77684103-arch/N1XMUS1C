import { useMemo, useState } from 'react';
import { ArrowRightLeft, Link2, Loader2, X } from 'lucide-react';
import { importPlaylistRequest } from '../api/playlistImport';
import { ImportServiceId, Playlist, Track } from '../types/music';

interface PlaylistImportModalProps {
  spotifySessionToken: string | null;
  onClose: () => void;
  onImported: (playlist: Playlist, importedTracks: Track[]) => void;
}

const SERVICE_META: {
  id: Exclude<ImportServiceId, 'text'>;
  name: string;
  example: string;
  accent: string;
}[] = [
  {
    id: 'apple',
    name: 'Apple Music',
    example: 'https://music.apple.com/ru/playlist/...',
    accent: '#FC3C44',
  },
  {
    id: 'spotify',
    name: 'Spotify',
    example: 'https://open.spotify.com/playlist/...',
    accent: '#1DB954',
  },
  {
    id: 'yandex',
    name: 'Яндекс Музыка',
    example: 'https://music.yandex.ru/users/.../playlists/...',
    accent: '#FFCC00',
  },
  {
    id: 'zvuk',
    name: 'Звук',
    example: 'https://zvuk.com/playlist/...',
    accent: '#38BDF8',
  },
];

function detectServiceFromUrl(raw: string): Exclude<ImportServiceId, 'text'> | null {
  const lower = raw.toLowerCase();
  if (lower.includes('music.apple.com') || lower.includes('itunes.apple.com')) return 'apple';
  if (lower.includes('open.spotify.com')) return 'spotify';
  if (lower.includes('music.yandex')) return 'yandex';
  if (lower.includes('zvuk.com')) return 'zvuk';
  if (lower.includes('youtube.com')) return 'youtube';
  return null;
}

export function PlaylistImportModal({
  spotifySessionToken,
  onClose,
  onImported,
}: PlaylistImportModalProps) {
  const [url, setUrl] = useState('');
  const [showTextFallback, setShowTextFallback] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [trackListText, setTrackListText] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const detectedService = useMemo(() => detectServiceFromUrl(url), [url]);

  const finishImport = (
    title: string,
    description: string,
    coverUrl: string,
    curator: string,
    tracks: Track[],
    accentColor: string
  ) => {
    const newPlaylist: Playlist = {
      id: `pl-imp-${Date.now()}`,
      title,
      subtitle: `${curator} · ${tracks.length} треков`,
      description,
      coverUrl,
      accentColor,
      trackIds: tracks.map((t) => t.id),
      isCustom: true,
      curator,
    };
    onImported(newPlaylist, tracks);
  };

  const handleImportByUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim() || loading) return;
    setLoading(true);
    setErrorMsg(null);

    try {
      const data = await importPlaylistRequest({
        url,
        spotifySessionToken,
      });

      if (!data.ok || data.tracks.length === 0) {
        if (data.blockedRegion) {
          setShowTextFallback(true);
        }
        setErrorMsg(data.message || 'Не удалось загрузить треки по этой ссылке.');
        return;
      }

      const meta = SERVICE_META.find((s) => s.id === data.service);
      finishImport(
        data.title || 'Импортированный плейлист',
        data.description || 'Плейлист перенесён в вашу коллекцию N1XMUS1C.',
        data.coverUrl || data.tracks.find((t) => t.coverUrl)?.coverUrl || '',
        data.curator || meta?.name || 'Импорт',
        data.tracks,
        meta?.accent || '#FFCC00'
      );
    } catch {
      setErrorMsg('Не удалось связаться с сервером для переноса плейлиста.');
    } finally {
      setLoading(false);
    }
  };

  const handleImportByText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackListText.trim() || loading) return;
    setLoading(true);
    setErrorMsg(null);

    try {
      const data = await importPlaylistRequest({
        text: trackListText,
        title: customTitle.trim() || 'Перенесённый плейлист',
      });

      if (!data.ok || data.tracks.length === 0) {
        setErrorMsg(data.message || 'Добавьте хотя бы одну строку в формате «Исполнитель - Трек».');
        return;
      }

      finishImport(
        data.title,
        data.description || 'Перенесено списком треков.',
        data.coverUrl || data.tracks.find((t) => t.coverUrl)?.coverUrl || '',
        'Импорт списком',
        data.tracks,
        '#FFCC00'
      );
    } catch {
      setErrorMsg('Ошибка при обработке списка треков.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="max-h-[90dvh] w-full overflow-y-auto rounded-t-3xl border border-white/[0.1] bg-[#141720] p-5 shadow-2xl sm:max-w-lg sm:rounded-2xl sm:p-6">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white">Перенос плейлиста по ссылке</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#9CA3AF]">
              Яндекс Музыка, Звук, Spotify и YouTube Music — вставьте ссылку на открытый плейлист.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#8E94A4] hover:bg-white/[0.06] hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        {/* Supported services reference */}
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#9CA3AF]">
          {SERVICE_META.map((svc, idx) => {
            const active = detectedService === svc.id;
            return (
              <span key={svc.id} className="inline-flex items-center gap-1.5">
                {idx > 0 && <span className="text-[#4B5563]">·</span>}
                <span
                  className={active ? 'font-semibold text-white' : ''}
                  style={active ? { color: svc.accent } : undefined}
                >
                  {svc.name}
                </span>
              </span>
            );
          })}
        </div>

        {/* URL Form */}
        <form onSubmit={(e) => void handleImportByUrl(e)} className="mt-4 space-y-3">
          <div className="relative">
            <Link2
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8E94A4]"
            />
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://music.apple.com/ru/playlist/... или open.spotify.com/playlist/..."
              required
              className="h-11 w-full rounded-xl border border-white/[0.12] bg-[#0B0C10] pl-10 pr-3.5 text-sm text-white placeholder-[#6B7280] focus:border-[#FFCC00] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !url.trim()}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#FFCC00] px-4 text-sm font-bold text-[#0B0C10] transition-colors hover:bg-[#FFD633] disabled:opacity-50"
          >
            {loading && !showTextFallback ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Переносим треки...</span>
              </>
            ) : (
              <>
                <ArrowRightLeft size={16} />
                <span>Перенести плейлист</span>
              </>
            )}
          </button>
        </form>

        {errorMsg && (
          <div className="mt-3 rounded-xl border border-amber-400/25 bg-amber-400/10 p-3 text-xs leading-relaxed text-amber-200">
            {errorMsg}
          </div>
        )}

        {/* Toggle / Fallback for Track List Paste */}
        <div className="mt-4 border-t border-white/[0.08] pt-4">
          <button
            type="button"
            onClick={() => setShowTextFallback((v) => !v)}
            className="text-xs font-medium text-[#9CA3AF] underline-offset-4 hover:text-white hover:underline"
          >
            {showTextFallback
              ? 'Скрыть перенос списком треков'
              : 'Плейлист приватный или не открывается по ссылке? Вставьте список треков'}
          </button>

          {showTextFallback && (
            <form onSubmit={(e) => void handleImportByText(e)} className="mt-3 space-y-2.5">
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="Название плейлиста (например: Моя волна из Яндекса)"
                className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#0B0C10] px-3 text-xs text-white placeholder-[#6B7280] focus:border-[#FFCC00] focus:outline-none"
              />
              <textarea
                rows={4}
                value={trackListText}
                onChange={(e) => setTrackListText(e.target.value)}
                placeholder={'Miyagi & Эндшпиль - I Got Love\nThe Weeknd - Blinding Lights\nСкриптонит - Положение'}
                className="w-full rounded-lg border border-white/[0.1] bg-[#0B0C10] p-3 text-xs leading-relaxed text-white placeholder-[#6B7280] focus:border-[#FFCC00] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !trackListText.trim()}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-white/[0.14] bg-white/[0.08] text-xs font-semibold text-white hover:bg-white/[0.14] disabled:opacity-50"
              >
                {loading && showTextFallback ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Создаём плейлист...</span>
                  </>
                ) : (
                  <span>Создать плейлист из списка</span>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
