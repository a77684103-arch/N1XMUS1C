import { useState } from 'react';
import { Check, Copy, ExternalLink, X } from 'lucide-react';

interface SpotifySetupModalProps {
  redirectUri: string;
  onClose: () => void;
}

export function SpotifySetupModal({ redirectUri, onClose }: SpotifySetupModalProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(redirectUri);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-white/[0.1] bg-[#14161E] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white">Настройка входа через Spotify</h2>
            <p className="mt-1 text-xs text-[#9CA3AF]">
              Чтобы подключить свой аккаунт Spotify, укажите ключи приложения в секретах среды.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#8E94A4] hover:bg-white/[0.06] hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        <ol className="mt-5 space-y-3.5 text-xs leading-relaxed text-[#D1D5DB]">
          <li>
            1. Откройте{' '}
            <a
              href="https://developer.spotify.com/dashboard"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#1DB954] hover:underline"
            >
              <span>Spotify Developer Dashboard</span>
              <ExternalLink size={12} />
            </a>{' '}
            и создайте новое приложение (App).
          </li>

          <li className="space-y-1.5">
            <div>2. Добавьте этот адрес в поле Redirect URIs:</div>
            <div className="flex items-center gap-2 rounded-lg border border-white/[0.1] bg-[#0B0C10] p-2">
              <code className="font-mono-tabular flex-1 truncate text-[11px] text-[#FFCC00]">
                {redirectUri}
              </code>
              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center gap-1 rounded-md bg-white/[0.08] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-white/[0.15]"
              >
                {copied ? <Check size={12} className="text-[#1DB954]" /> : <Copy size={12} />}
                <span>{copied ? 'Скопировано' : 'Копировать'}</span>
              </button>
            </div>
          </li>

          <li>
            3. Добавьте переменные <code className="font-mono-tabular text-white">SPOTIFY_CLIENT_ID</code> и{' '}
            <code className="font-mono-tabular text-white">SPOTIFY_CLIENT_SECRET</code> в настройки секретов проекта, затем нажмите «Войти через Spotify» снова.
          </li>
        </ol>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-white px-4 py-2 text-xs font-bold text-[#0B0C10] hover:bg-[#E5E7EB]"
          >
            Понятно
          </button>
        </div>
      </div>
    </div>
  );
}
