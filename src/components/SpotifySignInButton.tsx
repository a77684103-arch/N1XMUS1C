interface SpotifySignInButtonProps {
  onClick: () => void;
  loading?: boolean;
}

export function SpotifySignInButton({ onClick, loading = false }: SpotifySignInButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      aria-label="Войти через Spotify"
      className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#1DB954]/35 bg-[#151821] px-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:border-[#1DB954] hover:bg-[#1A2220] disabled:opacity-60 sm:px-3 whitespace-nowrap shrink-0"
    >
      <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center">
        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="#1DB954" aria-hidden="true">
          <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.503 17.306a.748.748 0 0 1-1.03.249c-2.82-1.723-6.369-2.113-10.549-1.157a.75.75 0 0 1-.335-1.462c4.573-1.046 8.497-.595 11.665 1.34.354.216.465.676.249 1.03zm1.468-3.266a.936.936 0 0 1-1.287.308c-3.227-1.983-8.146-2.558-11.964-1.399a.937.937 0 1 1-.544-1.794c4.361-1.324 9.782-.683 13.487 1.594.44.27.579.847.308 1.291zm.126-3.401c-3.87-2.299-10.256-2.51-13.95-1.389a1.123 1.123 0 1 1-.651-2.15c4.242-1.287 11.293-1.039 15.747 1.605a1.123 1.123 0 0 1-1.146 1.934z" />
        </svg>
      </span>
      <span className="hidden sm:inline">
        {loading ? 'Подключение...' : 'Войти через Spotify'}
      </span>
      <span className="sm:hidden">{loading ? '...' : 'Spotify'}</span>
    </button>
  );
}
