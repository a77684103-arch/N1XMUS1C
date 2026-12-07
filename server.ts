import crypto from 'crypto';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const SPOTIFY_SCOPES = [
  'user-read-private',
  'user-read-email',
  'user-library-read',
  'playlist-read-private',
  'playlist-read-collaborative',
  'streaming',
  'user-read-playback-state',
  'user-modify-playback-state',
].join(' ');

function getAppBaseUrl(): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl && envUrl !== 'MY_APP_URL') {
    return envUrl.replace(/\/+$/, '');
  }
  return `http://localhost:${PORT}`;
}

function isAllowedClientOrigin(origin: string): boolean {
  if (/^http:\/\/localhost:\d+$/.test(origin)) return true;
  if (/^https:\/\/ais-(dev|pre)-[a-z0-9-]+\.[a-z0-9-]+\.run\.app$/.test(origin)) return true;
  if (/^https:\/\/([a-z0-9-]+\.)?ai\.studio$/.test(origin)) return true;
  return false;
}

function getSpotifyRedirectUri(clientOrigin?: string, reqHost?: string): { origin: string; redirectUri: string } {
  let origin = getAppBaseUrl();
  const clean = typeof clientOrigin === 'string' ? clientOrigin.trim().replace(/\/+$/, '') : '';
  if (clean && isAllowedClientOrigin(clean)) {
    origin = clean;
  } else if (reqHost) {
    const proto = reqHost.includes('localhost') ? 'http' : 'https';
    origin = `${proto}://${reqHost}`;
  }
  return { origin, redirectUri: `${origin}/auth/spotify/callback` };
}

function getSpotifyCredentials(): { clientId: string; clientSecret: string } | null {
  const clientId = process.env.SPOTIFY_CLIENT_ID?.trim() || '';
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET?.trim() || '';
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

interface SpotifyUserProfile {
  id: string;
  displayName: string;
  email?: string;
  avatarUrl?: string;
  product: string; // 'premium' | 'free' | 'open'
}

interface SpotifySession {
  sessionToken: string;
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
  user: SpotifyUserProfile;
}

interface PendingOAuthState {
  expiresAt: number;
  redirectUri: string;
  origin: string;
}

interface OneTimeAuthCode {
  sessionToken: string;
  expiresAt: number;
}

const spotifySessions = new Map<string, SpotifySession>();
const pendingOAuthStates = new Map<string, PendingOAuthState>();
const oneTimeAuthCodes = new Map<string, OneTimeAuthCode>();

function cleanupExpiredStates() {
  const now = Date.now();
  for (const [state, entry] of pendingOAuthStates.entries()) {
    if (now > entry.expiresAt) pendingOAuthStates.delete(state);
  }
  for (const [code, entry] of oneTimeAuthCodes.entries()) {
    if (now > entry.expiresAt) oneTimeAuthCodes.delete(code);
  }
}

async function refreshSpotifyToken(session: SpotifySession): Promise<boolean> {
  const creds = getSpotifyCredentials();
  if (!creds || !session.refreshToken) return false;

  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: session.refreshToken,
  });

  const authHeader = Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString('base64');
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${authHeader}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });

  if (!res.ok) return false;
  const data = (await res.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
  };

  if (!data.access_token) return false;
  session.accessToken = data.access_token;
  if (data.refresh_token) session.refreshToken = data.refresh_token;
  session.expiresAt = Date.now() + ((data.expires_in || 3600) - 60) * 1000;
  return true;
}

async function getValidSpotifyToken(session: SpotifySession): Promise<string | null> {
  if (Date.now() < session.expiresAt) {
    return session.accessToken;
  }
  const ok = await refreshSpotifyToken(session);
  return ok ? session.accessToken : null;
}

interface AuthedRequest extends Request {
  spotifySession?: SpotifySession;
}

function requireSpotifyAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  const bearerToken =
    typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : '';

  if (!bearerToken) {
    res.status(401).json({ error: 'Not authenticated with Spotify' });
    return;
  }

  const session = spotifySessions.get(bearerToken);
  if (!session) {
    res.status(401).json({ error: 'Spotify session expired' });
    return;
  }

  req.spotifySession = session;
  next();
}

const ACCENT_PALETTE = [
  '#FFCC00',
  '#F97316',
  '#38BDF8',
  '#A78BFA',
  '#34D399',
  '#FB7185',
  '#FACC15',
];

const DEFAULT_RECIPE = {
  style: 'indie' as const,
  bpm: 112,
  chords: [[57, 60, 64, 67], [53, 57, 60, 64], [60, 64, 67, 71], [55, 59, 62, 67]],
  scale: [69, 72, 74, 76, 79, 81],
  melodyPattern: [0, -1, 2, -1, 4, -1, 3, 2, 0, -1, 5, -1, 4, 2, -1, -1],
  bassPattern: [0, -1, 0, -1, 0, -1, 7, -1, 0, -1, 0, -1, 0, 5, -1, -1],
};

interface NormalizedTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  albumId: string;
  coverUrl: string;
  duration: number;
  fullDuration?: number;
  genre: string;
  year: number;
  moods: string[];
  accentColor: string;
  plays: number;
  explicit?: boolean;
  isStream?: boolean;
  isSpotify?: boolean;
  isYouTube?: boolean;
  isAppleMusic?: boolean;
  spotifyUri?: string;
  youtubeVideoId?: string;
  appleMusicUrl?: string;
  audioUrl?: string;
  synthRecipe: typeof DEFAULT_RECIPE;
  lyrics: { time: number; text: string }[];
}

interface NormalizedPlaylist {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  coverUrl: string;
  accentColor: string;
  trackIds: string[];
  curator: string;
  isRemote?: boolean;
  isSpotify?: boolean;
}

interface CacheEntry<T> {
  expiresAt: number;
  data: T;
}

const cache = new Map<string, CacheEntry<unknown>>();
const CACHE_TTL_MS = 5 * 60 * 1000;

function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.data as T;
}

function setCached<T>(key: string, data: T): void {
  if (cache.size > 120) {
    const firstKey = cache.keys().next().value;
    if (firstKey) cache.delete(firstKey);
  }
  cache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, data });
}

function isAllowedAudioHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (lower === 'cdnt-preview.dzcdn.net') return true;
  if (/^cdns-preview-[a-z0-9-]+\.dzcdn\.net$/.test(lower)) return true;
  if (lower === 'audio-ssl.itunes.apple.com') return true;
  if (lower === 'mvod.itunes.apple.com') return true;
  if (lower.endsWith('.itunes.apple.com')) return true;
  if (lower.endsWith('.mzstatic.com')) return true;
  if (lower.endsWith('.apple.com')) return true;
  if (lower === 'p.scdn.co') return true;
  return false;
}

function toSafeProxyUrl(rawUrl: string): string {
  return `/api/audio-proxy?url=${encodeURIComponent(rawUrl)}`;
}

function pickAccent(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return ACCENT_PALETTE[hash % ACCENT_PALETTE.length];
}

interface DeezerTrackRaw {
  id: number;
  title: string;
  duration: number;
  rank?: number;
  explicit_lyrics?: boolean;
  preview?: string;
  artist?: { id: number; name: string };
  album?: { id: number; title: string; cover_medium?: string; cover_big?: string; cover_xl?: string };
}

interface DeezerPlaylistRaw {
  id: number;
  title: string;
  nb_tracks?: number;
  picture_medium?: string;
  picture_big?: string;
  user?: { name: string };
}

interface ITunesTrackRaw {
  trackId?: number;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  collectionId?: number;
  artworkUrl100?: string;
  previewUrl?: string;
  trackTimeMillis?: number;
  primaryGenreName?: string;
  releaseDate?: string;
  trackExplicitness?: string;
}

interface SpotifyTrackRaw {
  id?: string;
  uri?: string;
  name?: string;
  duration_ms?: number;
  explicit?: boolean;
  popularity?: number;
  preview_url?: string | null;
  artists?: { name: string }[];
  album?: {
    id?: string;
    name?: string;
    release_date?: string;
    images?: { url: string }[];
  };
}

function normalizeDeezerTrack(raw: DeezerTrackRaw, genreLabel = 'Стриминг'): NormalizedTrack | null {
  if (!raw.preview || !raw.title || !raw.artist?.name) return null;
  const cover =
    raw.album?.cover_big ||
    raw.album?.cover_medium ||
    raw.album?.cover_xl ||
    '';
  return {
    id: `dz-${raw.id}`,
    title: raw.title,
    artist: raw.artist.name,
    album: raw.album?.title || 'Сингл',
    albumId: raw.album?.id ? `dz-alb-${raw.album.id}` : 'dz-single',
    coverUrl: cover,
    duration: 30,
    fullDuration: raw.duration && raw.duration > 30 ? raw.duration : undefined,
    genre: genreLabel,
    year: 2026,
    moods: ['all'],
    accentColor: pickAccent(raw.title + raw.artist.name),
    plays: raw.rank || 250000,
    explicit: Boolean(raw.explicit_lyrics),
    isStream: true,
    audioUrl: toSafeProxyUrl(raw.preview),
    synthRecipe: DEFAULT_RECIPE,
    lyrics: [],
  };
}

function normalizeITunesTrack(raw: ITunesTrackRaw): NormalizedTrack | null {
  if (!raw.previewUrl || !raw.trackName || !raw.artistName || !raw.trackId) return null;
  const cover = raw.artworkUrl100
    ? raw.artworkUrl100.replace('100x100bb', '600x600bb')
    : '';
  const year = raw.releaseDate ? Number(raw.releaseDate.slice(0, 4)) || 2025 : 2025;
  const fullSec = raw.trackTimeMillis ? Math.round(raw.trackTimeMillis / 1000) : 0;
  return {
    id: `it-${raw.trackId}`,
    title: raw.trackName,
    artist: raw.artistName,
    album: raw.collectionName || 'Сингл',
    albumId: raw.collectionId ? `it-alb-${raw.collectionId}` : 'it-single',
    coverUrl: cover,
    duration: 30,
    fullDuration: fullSec > 30 ? fullSec : undefined,
    genre: raw.primaryGenreName || 'Apple Music',
    year,
    moods: ['all'],
    accentColor: '#FC3C44',
    plays: 420000,
    explicit: raw.trackExplicitness === 'explicit',
    isStream: true,
    isAppleMusic: true,
    audioUrl: toSafeProxyUrl(raw.previewUrl),
    synthRecipe: DEFAULT_RECIPE,
    lyrics: [],
  };
}

function normalizeSpotifyTrack(raw: SpotifyTrackRaw): NormalizedTrack | null {
  if (!raw.id || !raw.name || !raw.uri) return null;
  const artistNames = (raw.artists ?? []).map((a) => a.name).join(', ') || 'Исполнитель';
  const cover = raw.album?.images?.[0]?.url || '';
  const year = raw.album?.release_date ? Number(raw.album.release_date.slice(0, 4)) || 2025 : 2025;
  const durationSec = raw.duration_ms ? Math.round(raw.duration_ms / 1000) : 180;

  return {
    id: `sp-${raw.id}`,
    title: raw.name,
    artist: artistNames,
    album: raw.album?.name || 'Альбом',
    albumId: raw.album?.id ? `sp-alb-${raw.album.id}` : 'sp-album',
    coverUrl: cover,
    duration: durationSec,
    genre: 'Spotify',
    year,
    moods: ['all'],
    accentColor: '#1DB954',
    plays: (raw.popularity || 50) * 25000,
    explicit: Boolean(raw.explicit),
    isStream: Boolean(raw.preview_url),
    isSpotify: true,
    spotifyUri: raw.uri,
    audioUrl: raw.preview_url ? toSafeProxyUrl(raw.preview_url) : undefined,
    synthRecipe: DEFAULT_RECIPE,
    lyrics: [],
  };
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 6000): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function searchCatalog(query: string): Promise<NormalizedTrack[]> {
  const trimmed = query.trim().slice(0, 120);
  if (!trimmed) return [];

  const cacheKey = `search:${trimmed.toLowerCase()}`;
  const cached = getCached<NormalizedTrack[]>(cacheKey);
  if (cached) return cached;

  const encoded = encodeURIComponent(trimmed);
  const [dzRes, itRes] = await Promise.all([
    fetchJsonWithTimeout<{ data?: DeezerTrackRaw[] }>(
      `https://api.deezer.com/search?q=${encoded}&limit=30`
    ),
    fetchJsonWithTimeout<{ results?: ITunesTrackRaw[] }>(
      `https://itunes.apple.com/search?term=${encoded}&media=music&entity=song&limit=20`
    ),
  ]);

  const merged: NormalizedTrack[] = [];
  const seen = new Set<string>();

  for (const raw of dzRes?.data ?? []) {
    const norm = normalizeDeezerTrack(raw);
    if (!norm) continue;
    const key = `${norm.title.toLowerCase()}::${norm.artist.toLowerCase()}`;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(norm);
    }
  }

  for (const raw of itRes?.results ?? []) {
    const norm = normalizeITunesTrack(raw);
    if (!norm) continue;
    const key = `${norm.title.toLowerCase()}::${norm.artist.toLowerCase()}`;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(norm);
    }
  }

  setCached(cacheKey, merged);
  return merged;
}

function parseYouTubeLength(text?: string): number {
  if (!text) return 0;
  const parts = text.trim().split(':').map((p) => Number(p));
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

function splitYouTubeArtistTitle(
  rawTitle: string,
  channelTitle: string
): { title: string; artist: string } {
  const cleaned = rawTitle
    .replace(/\s*\((Official\s*(Music\s*)?Video|Official\s*Audio|Lyric\s*Video|Lyrics|Audio|HD|4K)\)/gi, '')
    .replace(/\s*\[(Official\s*(Music\s*)?Video|Official\s*Audio|Audio|Lyrics|Visualizer)\]/gi, '')
    .trim();

  const sepIdx = cleaned.indexOf(' - ');
  if (sepIdx > 1 && sepIdx < cleaned.length - 3) {
    return {
      artist: cleaned.slice(0, sepIdx).trim(),
      title: cleaned.slice(sepIdx + 3).trim(),
    };
  }

  const cleanChannel = channelTitle
    .replace(/\s*-\s*Topic$/i, '')
    .replace(/VEVO$/i, '')
    .trim();

  return {
    title: cleaned || 'Трек YouTube',
    artist: cleanChannel || 'YouTube Music',
  };
}

interface YtInitialVideoRenderer {
  videoId?: string;
  title?: { runs?: { text?: string }[]; simpleText?: string };
  ownerText?: { runs?: { text?: string }[] };
  longBylineText?: { runs?: { text?: string }[] };
  lengthText?: { simpleText?: string };
  viewCountText?: { simpleText?: string };
  thumbnail?: { thumbnails?: { url?: string }[] };
}

function collectYouTubeVideoRenderers(node: unknown, out: YtInitialVideoRenderer[]): void {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) collectYouTubeVideoRenderers(item, out);
    return;
  }
  const obj = node as Record<string, unknown>;
  if (obj.videoRenderer && typeof obj.videoRenderer === 'object') {
    out.push(obj.videoRenderer as YtInitialVideoRenderer);
    return;
  }
  for (const val of Object.values(obj)) {
    if (val && typeof val === 'object') {
      collectYouTubeVideoRenderers(val, out);
    }
  }
}

async function searchYouTubeHtml(query: string): Promise<NormalizedTrack[]> {
  const trimmed = query.trim().slice(0, 140);
  if (!trimmed) return [];

  const cacheKey = `ytsearch:${trimmed.toLowerCase()}`;
  const cached = getCached<NormalizedTrack[]>(cacheKey);
  if (cached) return cached;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(trimmed)}`,
      {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          'Accept-Language': 'ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7',
        },
        signal: controller.signal,
      }
    );
    if (!res.ok) return [];
    const html = await res.text();
    const match = html.match(/var ytInitialData\s*=\s*(\{[\s\S]*?\});\s*<\/script>/);
    if (!match) return [];

    const initialData = JSON.parse(match[1]) as unknown;
    const renderers: YtInitialVideoRenderer[] = [];
    collectYouTubeVideoRenderers(initialData, renderers);

    const tracks: NormalizedTrack[] = [];
    const seen = new Set<string>();

    for (const v of renderers) {
      const videoId = v.videoId || '';
      if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId) || seen.has(videoId)) continue;

      const durationSec = parseYouTubeLength(v.lengthText?.simpleText);
      if (durationSec < 45 || durationSec > 900) continue;

      const rawTitle =
        v.title?.runs?.map((r) => r.text || '').join('') || v.title?.simpleText || '';
      if (!rawTitle) continue;

      const channel =
        v.ownerText?.runs?.map((r) => r.text || '').join('') ||
        v.longBylineText?.runs?.map((r) => r.text || '').join('') ||
        '';
      const { title, artist } = splitYouTubeArtistTitle(rawTitle, channel);

      const thumbList = v.thumbnail?.thumbnails ?? [];
      const bestThumb =
        thumbList[thumbList.length - 1]?.url ||
        `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

      const viewDigits = (v.viewCountText?.simpleText || '').replace(/[^\d]/g, '');
      const plays = viewDigits ? Number(viewDigits) || 250000 : 250000;

      seen.add(videoId);
      tracks.push({
        id: `yt-${videoId}`,
        title,
        artist,
        album: 'YouTube Music',
        albumId: `yt-${videoId}`,
        coverUrl: bestThumb,
        duration: durationSec,
        fullDuration: durationSec,
        genre: 'YouTube Music',
        year: 2025,
        moods: ['all'],
        accentColor: pickAccent(title + artist),
        plays,
        isYouTube: true,
        youtubeVideoId: videoId,
        synthRecipe: DEFAULT_RECIPE,
        lyrics: [],
      });

      if (tracks.length >= 20) break;
    }

    if (tracks.length > 0) setCached(cacheKey, tracks);
    return tracks;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

const MOOD_QUERIES: Record<string, string[]> = {
  all: ['top hits 2025', 'miyagi эндшпиль', 'the weeknd', 'скриптонит'],
  energetic: ['electronic dance hits', 'phonk', 'daft punk', 'calvin harris'],
  focus: ['lofi beats study', 'ludovico einaudi', 'ambient instrumental', 'hans zimmer'],
  chill: ['chill rnb', 'billie eilish', 'frank ocean', 'три дня дождя'],
  night: ['synthwave midnight', 'kavinsky', 'depeche mode', 'molchat doma'],
  melancholy: ['indie rock acoustic', 'земфира', 'radiohead', 'lana del rey'],
};

async function startServer() {
  const app = express();
  app.use(express.json());

  // ==========================================
  // Spotify OAuth 2.0 Endpoints
  // ==========================================
  app.get('/api/auth/spotify/url', (req: Request, res: Response) => {
    const creds = getSpotifyCredentials();
    const requestedOrigin = typeof req.query.origin === 'string' ? req.query.origin : undefined;
    const reqHost = req.headers.host;
    const { origin, redirectUri } = getSpotifyRedirectUri(requestedOrigin, reqHost);

    if (!creds) {
      res.status(503).json({
        configured: false,
        redirectUri,
        message: 'Spotify OAuth не настроен: задайте SPOTIFY_CLIENT_ID и SPOTIFY_CLIENT_SECRET.',
      });
      return;
    }

    cleanupExpiredStates();
    const state = crypto.randomBytes(16).toString('hex');
    pendingOAuthStates.set(state, {
      expiresAt: Date.now() + 10 * 60 * 1000,
      redirectUri,
      origin,
    });

    const params = new URLSearchParams({
      client_id: creds.clientId,
      response_type: 'code',
      redirect_uri: redirectUri,
      scope: SPOTIFY_SCOPES,
      state,
      show_dialog: 'true',
    });

    res.json({
      configured: true,
      url: `https://accounts.spotify.com/authorize?${params.toString()}`,
      redirectUri,
    });
  });

  const spotifyCallbackHandler = async (req: Request, res: Response) => {
    const state = typeof req.query.state === 'string' ? req.query.state : '';
    const stateEntry = state ? pendingOAuthStates.get(state) : undefined;
    const fallbackOrigin = stateEntry?.origin || getAppBaseUrl();

    const errorParam = typeof req.query.error === 'string' ? req.query.error : '';
    if (errorParam) {
      if (state) pendingOAuthStates.delete(state);
      res.status(400).send(`
        <html><body style="background:#0B0C10;color:#fff;font-family:sans-serif;padding:32px;">
          <script>
            if (window.opener) {
              window.opener.postMessage({ type: 'SPOTIFY_AUTH_ERROR', error: ${JSON.stringify(errorParam)} }, '*');
              window.close();
            } else {
              window.location.replace(${JSON.stringify(`${fallbackOrigin}/?spotify_error=${encodeURIComponent(errorParam)}`)});
            }
          </script>
          <p>Вход через Spotify отменён.</p>
        </body></html>
      `);
      return;
    }

    const code = typeof req.query.code === 'string' ? req.query.code : '';
    if (!code || !state || !stateEntry || Date.now() > stateEntry.expiresAt) {
      res.status(400).send('Invalid or expired OAuth state');
      return;
    }
    pendingOAuthStates.delete(state);

    const creds = getSpotifyCredentials();
    if (!creds) {
      res.status(500).send('Spotify OAuth credentials not configured');
      return;
    }

    try {
      const redirectUri = stateEntry.redirectUri;
      const authHeader = Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString('base64');
      const tokenRes = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: redirectUri,
        }).toString(),
      });

      if (!tokenRes.ok) {
        const errText = await tokenRes.text();
        console.error('Spotify token exchange failed:', tokenRes.status, errText);
        const targetErrUrl = `${stateEntry.origin}/?spotify_error=${encodeURIComponent('token_failed')}`;
        res.status(400).send(`
          <html>
            <body style="background:#0B0C10;color:#F4F5F7;font-family:sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px;">
              <div style="max-width:440px;width:100%;background:#141720;border:1px solid rgba(255,255,255,0.1);border-radius:16px;padding:24px;">
                <h2 style="margin:0 0 10px;font-size:18px;">Не удалось завершить вход в Spotify</h2>
                <p style="margin:0 0 16px;color:#9CA3AF;font-size:14px;line-height:1.5;">Ошибка обмена токена (HTTP ${tokenRes.status}). Попробуйте войти снова.</p>
                <a href="${stateEntry.origin}/" style="display:inline-block;background:#FFCC00;color:#0B0C10;font-weight:700;font-size:14px;padding:10px 18px;border-radius:10px;text-decoration:none;">Вернуться в N1XMUS1C</a>
              </div>
              <script>
                if (window.opener) {
                  window.opener.postMessage({ type: 'SPOTIFY_AUTH_ERROR', error: 'token_failed', status: ${tokenRes.status} }, '*');
                  window.close();
                } else {
                  setTimeout(function () { window.location.replace(${JSON.stringify(targetErrUrl)}); }, 3500);
                }
              </script>
            </body>
          </html>
        `);
        return;
      }

      const tokenData = (await tokenRes.json()) as {
        access_token: string;
        refresh_token?: string;
        expires_in?: number;
      };

      const meRes = await fetch('https://api.spotify.com/v1/me', {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          Accept: 'application/json',
        },
      });

      let meData: {
        id?: string;
        display_name?: string;
        email?: string;
        images?: { url: string }[];
        product?: string;
      } = {};

      if (meRes.ok) {
        meData = (await meRes.json()) as typeof meData;
      } else {
        const errText = await meRes.text();
        console.warn('Spotify /v1/me warning:', meRes.status, errText);
      }

      const sessionToken = crypto.randomBytes(32).toString('hex');
      const user: SpotifyUserProfile = {
        id: meData.id || 'spotify-user',
        displayName: meData.display_name || 'Spotify User',
        email: meData.email,
        avatarUrl: meData.images?.[0]?.url,
        product: meData.product || 'free',
      };

      spotifySessions.set(sessionToken, {
        sessionToken,
        accessToken: tokenData.access_token,
        refreshToken: tokenData.refresh_token,
        expiresAt: Date.now() + ((tokenData.expires_in || 3600) - 60) * 1000,
        user,
      });

      const oneTimeCode = crypto.randomBytes(16).toString('hex');
      oneTimeAuthCodes.set(oneTimeCode, {
        sessionToken,
        expiresAt: Date.now() + 60 * 1000,
      });

      res.send(`
        <html>
          <body style="background:#0B0C10;color:#F4F5F7;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;">
            <script>
              if (window.opener) {
                window.opener.postMessage({
                  type: 'SPOTIFY_AUTH_SUCCESS',
                  sessionToken: ${JSON.stringify(sessionToken)},
                  user: ${JSON.stringify(user)}
                }, '*');
                window.close();
              } else {
                window.location.replace(${JSON.stringify(`${stateEntry.origin}/?spotify_code=${oneTimeCode}`)});
              }
            </script>
            <p>Вход через Spotify выполнен. Возвращаемся в N1XMUS1C...</p>
          </body>
        </html>
      `);
    } catch {
      res.status(500).send('Spotify authentication error');
    }
  };

  app.get(['/auth/spotify/callback', '/auth/spotify/callback/'], spotifyCallbackHandler);

  app.post('/api/auth/spotify/exchange', (req: Request, res: Response) => {
    cleanupExpiredStates();
    const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
    if (!code) {
      res.status(400).json({ error: 'Missing code' });
      return;
    }
    const entry = oneTimeAuthCodes.get(code);
    oneTimeAuthCodes.delete(code);
    if (!entry || Date.now() > entry.expiresAt) {
      res.status(401).json({ error: 'Invalid or expired code' });
      return;
    }
    const session = spotifySessions.get(entry.sessionToken);
    if (!session) {
      res.status(401).json({ error: 'Session not found' });
      return;
    }
    res.json({ sessionToken: session.sessionToken, user: session.user });
  });

  app.get('/api/spotify/me', requireSpotifyAuth, (req: AuthedRequest, res: Response) => {
    res.json({ user: req.spotifySession!.user });
  });

  app.post('/api/auth/spotify/logout', requireSpotifyAuth, (req: AuthedRequest, res: Response) => {
    spotifySessions.delete(req.spotifySession!.sessionToken);
    res.json({ ok: true });
  });

  app.get('/api/spotify/playback-token', requireSpotifyAuth, async (req: AuthedRequest, res: Response) => {
    const session = req.spotifySession!;
    if (session.user.product !== 'premium') {
      res.status(403).json({ error: 'Spotify Premium required for Web Playback SDK' });
      return;
    }
    const token = await getValidSpotifyToken(session);
    if (!token) {
      res.status(401).json({ error: 'Session expired' });
      return;
    }
    res.json({ accessToken: token });
  });

  app.get('/api/spotify/playlists', requireSpotifyAuth, async (req: AuthedRequest, res: Response) => {
    const session = req.spotifySession!;
    const token = await getValidSpotifyToken(session);
    if (!token) {
      res.status(401).json({ error: 'Session expired' });
      return;
    }

    const [plRes, savedRes] = await Promise.all([
      fetch('https://api.spotify.com/v1/me/playlists?limit=20', {
        headers: { Authorization: `Bearer ${token}` },
      }),
      fetch('https://api.spotify.com/v1/me/tracks?limit=35', {
        headers: { Authorization: `Bearer ${token}` },
      }),
    ]);

    const playlists: NormalizedPlaylist[] = [];
    if (plRes.ok) {
      const plData = (await plRes.json()) as {
        items?: {
          id: string;
          name: string;
          description?: string;
          images?: { url: string }[];
          tracks?: { total: number };
          owner?: { display_name?: string };
        }[];
      };
      for (const p of plData.items ?? []) {
        playlists.push({
          id: `sp-pl-${p.id}`,
          title: p.name,
          subtitle: `Spotify · ${p.tracks?.total ?? 0} треков`,
          description: p.description || 'Плейлист из вашего аккаунта Spotify.',
          coverUrl: p.images?.[0]?.url || '',
          accentColor: '#1DB954',
          trackIds: [],
          curator: p.owner?.display_name || session.user.displayName,
          isRemote: true,
          isSpotify: true,
        });
      }
    }

    const likedTracks: NormalizedTrack[] = [];
    if (savedRes.ok) {
      const savedData = (await savedRes.json()) as {
        items?: { track?: SpotifyTrackRaw }[];
      };
      for (const item of savedData.items ?? []) {
        if (item.track) {
          const norm = normalizeSpotifyTrack(item.track);
          if (norm) likedTracks.push(norm);
        }
      }
    }

    res.json({ playlists, likedTracks });
  });

  app.get('/api/spotify/playlist/:id', requireSpotifyAuth, async (req: AuthedRequest, res: Response) => {
    const rawId = String(req.params.id || '');
    const match = /^sp-pl-([a-zA-Z0-9]+)$/.exec(rawId);
    if (!match) {
      res.status(400).json({ error: 'Invalid Spotify playlist id', tracks: [] });
      return;
    }
    const token = await getValidSpotifyToken(req.spotifySession!);
    if (!token) {
      res.status(401).json({ error: 'Session expired', tracks: [] });
      return;
    }

    const spRes = await fetch(
      `https://api.spotify.com/v1/playlists/${encodeURIComponent(match[1])}/tracks?limit=50`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!spRes.ok) {
      res.status(spRes.status).json({ tracks: [] });
      return;
    }

    const data = (await spRes.json()) as { items?: { track?: SpotifyTrackRaw }[] };
    const tracks = (data.items ?? [])
      .map((item) => (item.track ? normalizeSpotifyTrack(item.track) : null))
      .filter((t): t is NormalizedTrack => Boolean(t));

    res.json({ tracks });
  });

  app.get('/api/spotify/search', requireSpotifyAuth, async (req: AuthedRequest, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 120) : '';
    if (!q) {
      res.json({ tracks: [] });
      return;
    }
    const token = await getValidSpotifyToken(req.spotifySession!);
    if (!token) {
      res.status(401).json({ error: 'Session expired', tracks: [] });
      return;
    }

    const spRes = await fetch(
      `https://api.spotify.com/v1/search?q=${encodeURIComponent(q)}&type=track&limit=30`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!spRes.ok) {
      res.status(spRes.status).json({ tracks: [] });
      return;
    }

    const data = (await spRes.json()) as { tracks?: { items?: SpotifyTrackRaw[] } };
    const tracks = (data.tracks?.items ?? [])
      .map((raw) => normalizeSpotifyTrack(raw))
      .filter((t): t is NormalizedTrack => Boolean(t));

    res.json({ tracks });
  });

  app.put('/api/spotify/play', requireSpotifyAuth, async (req: AuthedRequest, res: Response) => {
    const token = await getValidSpotifyToken(req.spotifySession!);
    if (!token) {
      res.status(401).json({ error: 'Session expired' });
      return;
    }
    const { deviceId, uri, positionMs } = req.body as {
      deviceId?: string;
      uri?: string;
      positionMs?: number;
    };
    if (!deviceId || !uri || !/^spotify:track:[a-zA-Z0-9]+$/.test(uri)) {
      res.status(400).json({ error: 'Invalid deviceId or track uri' });
      return;
    }

    const playRes = await fetch(
      `https://api.spotify.com/v1/me/player/play?device_id=${encodeURIComponent(deviceId)}`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          uris: [uri],
          position_ms: typeof positionMs === 'number' ? Math.max(0, positionMs) : 0,
        }),
      }
    );

    if (!playRes.ok) {
      const msg = await playRes.text();
      res.status(playRes.status).json({ error: msg });
      return;
    }
    res.json({ ok: true });
  });

  // ==========================================
  // Public Global Charts & Catalog Search
  // ==========================================
  app.get('/api/catalog/charts', async (_req: Request, res: Response) => {
    const cached = getCached<{
      tracks: NormalizedTrack[];
      playlists: NormalizedPlaylist[];
    }>('charts');
    if (cached) {
      res.json(cached);
      return;
    }

    const [chartTracks, chartPlaylists, ruHits] = await Promise.all([
      fetchJsonWithTimeout<{ data?: DeezerTrackRaw[] }>(
        'https://api.deezer.com/chart/0/tracks?limit=25'
      ),
      fetchJsonWithTimeout<{ data?: DeezerPlaylistRaw[] }>(
        'https://api.deezer.com/chart/0/playlists?limit=8'
      ),
      searchCatalog('miyagi скриптонит баста зиверт'),
    ]);

    const tracks: NormalizedTrack[] = [];
    const seen = new Set<string>();

    for (const raw of chartTracks?.data ?? []) {
      const norm = normalizeDeezerTrack(raw, 'Мировой чарт');
      if (norm && !seen.has(norm.id)) {
        seen.add(norm.id);
        tracks.push(norm);
      }
    }

    for (const t of ruHits.slice(0, 10)) {
      if (!seen.has(t.id)) {
        seen.add(t.id);
        tracks.push(t);
      }
    }

    const playlists: NormalizedPlaylist[] = (chartPlaylists?.data ?? [])
      .filter((p) => p.id && p.title)
      .slice(0, 8)
      .map((p) => ({
        id: `dz-pl-${p.id}`,
        title: p.title,
        subtitle: `Подборка · ${p.nb_tracks || 30} треков`,
        description: 'Актуальный чарт и популярные треки мирового стриминга.',
        coverUrl: p.picture_big || p.picture_medium || '',
        accentColor: pickAccent(p.title),
        trackIds: [],
        curator: p.user?.name || 'Чарт стриминга',
        isRemote: true,
      }));

    const payload = { tracks, playlists };
    if (tracks.length > 0 || playlists.length > 0) {
      setCached('charts', payload);
    }
    res.json(payload);
  });

  app.get('/api/catalog/search', async (req: Request, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    if (!q.trim()) {
      res.json({ tracks: [] });
      return;
    }
    const tracks = await searchCatalog(q);
    res.json({ tracks });
  });

  app.get('/api/catalog/playlist/:id', async (req: Request, res: Response) => {
    const rawId = String(req.params.id || '');
    const match = /^dz-pl-(\d+)$/.exec(rawId);
    if (!match) {
      res.status(400).json({ error: 'Invalid playlist id', tracks: [] });
      return;
    }
    const dzId = match[1];
    const cacheKey = `pl:${dzId}`;
    const cached = getCached<{ tracks: NormalizedTrack[] }>(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    const data = await fetchJsonWithTimeout<{ data?: DeezerTrackRaw[] }>(
      `https://api.deezer.com/playlist/${dzId}/tracks?limit=35`
    );
    const tracks = (data?.data ?? [])
      .map((raw) => normalizeDeezerTrack(raw, 'Плейлист'))
      .filter((t): t is NormalizedTrack => Boolean(t));

    const payload = { tracks };
    if (tracks.length > 0) setCached(cacheKey, payload);
    res.json(payload);
  });

  app.get('/api/catalog/wave', async (req: Request, res: Response) => {
    const mood = typeof req.query.mood === 'string' ? req.query.mood : 'all';
    const terms = MOOD_QUERIES[mood] || MOOD_QUERIES.all;
    const cacheKey = `wave:${mood}`;
    let pool = getCached<NormalizedTrack[]>(cacheKey);

    if (!pool) {
      const results = await Promise.all(terms.map((t) => searchCatalog(t)));
      const combined: NormalizedTrack[] = [];
      const seen = new Set<string>();
      for (const batch of results) {
        for (const tr of batch.slice(0, 8)) {
          if (!seen.has(tr.id)) {
            seen.add(tr.id);
            combined.push({ ...tr, moods: [mood] });
          }
        }
      }
      pool = combined;
      if (pool.length > 0) setCached(cacheKey, pool);
    }

    const shuffled = [...(pool || [])].sort(() => Math.random() - 0.5);
    res.json({ tracks: shuffled.slice(0, 20) });
  });

  // ==========================================
  // YouTube Full-Track Search & Resolver
  // ==========================================
  app.get('/api/youtube/search', async (req: Request, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 120) : '';
    if (!q) {
      res.json({ tracks: [] });
      return;
    }
    const tracks = await searchYouTubeHtml(q);
    res.json({ tracks });
  });

  app.get('/api/youtube/resolve', async (req: Request, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 120) : '';
    if (!q) {
      res.status(400).json({ found: false });
      return;
    }

    const resolveKey = `ytresolve:${q.toLowerCase()}`;
    const cached = getCached<{
      found: boolean;
      videoId?: string;
      duration?: number;
      title?: string;
      artist?: string;
      coverUrl?: string;
    }>(resolveKey);
    if (cached) {
      res.json(cached);
      return;
    }

    let candidates = await searchYouTubeHtml(`${q} official audio`);
    if (candidates.length === 0) {
      candidates = await searchYouTubeHtml(q);
    }

    const best = candidates[0];
    const payload = best?.youtubeVideoId
      ? {
          found: true,
          videoId: best.youtubeVideoId,
          duration: best.duration,
          title: best.title,
          artist: best.artist,
          coverUrl: best.coverUrl,
        }
      : { found: false };

    if (payload.found) {
      setCached(resolveKey, payload);
    }
    res.json(payload);
  });

  // ==========================================
  // Multi-Service Playlist Importer (SSRF-safe)
  // Supports: Yandex Music, Zvuk, Spotify, YouTube Music, and raw track lists
  // ==========================================
  interface ImportedTrackSeed {
    title: string;
    artist: string;
    album?: string;
    duration?: number;
    coverUrl?: string;
    youtubeVideoId?: string;
    spotifyUri?: string;
  }

  function sanitizeHttpsCover(url?: string): string {
    if (!url || typeof url !== 'string') return '';
    const trimmed = url.trim();
    if (trimmed.startsWith('//')) return `https:${trimmed}`;
    return trimmed.startsWith('https://') ? trimmed : '';
  }

  function buildImportedTrack(seed: ImportedTrackSeed, service: string, idx: number): NormalizedTrack {
    const cleanTitle = seed.title.trim() || 'Без названия';
    const cleanArtist = seed.artist.trim() || 'Неизвестный исполнитель';
    const dur = seed.duration && seed.duration > 10 ? Math.round(seed.duration) : 180;
    const ytId = seed.youtubeVideoId && /^[a-zA-Z0-9_-]{11}$/.test(seed.youtubeVideoId)
      ? seed.youtubeVideoId
      : undefined;

    return {
      id: ytId
        ? `yt-${ytId}`
        : `imp-${service}-${Date.now()}-${idx}-${crypto.randomBytes(3).toString('hex')}`,
      title: cleanTitle,
      artist: cleanArtist,
      album: seed.album?.trim() || `Импорт · ${service}`,
      albumId: `imp-alb-${service}`,
      coverUrl: sanitizeHttpsCover(seed.coverUrl) || (ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : ''),
      duration: dur,
      fullDuration: dur,
      genre: service,
      year: new Date().getFullYear(),
      moods: ['all'],
      accentColor: pickAccent(cleanTitle + cleanArtist),
      plays: 150000,
      isStream: !ytId,
      isYouTube: Boolean(ytId),
      isSpotify: Boolean(seed.spotifyUri),
      spotifyUri: seed.spotifyUri,
      youtubeVideoId: ytId,
      synthRecipe: DEFAULT_RECIPE,
      lyrics: [],
    };
  }

  async function enrichSeedsWithPreviews(
    seeds: ImportedTrackSeed[],
    serviceLabel: string
  ): Promise<NormalizedTrack[]> {
    const limited = seeds.slice(0, 60);
    const out: NormalizedTrack[] = [];
    const batchSize = 5;

    for (let i = 0; i < limited.length; i += batchSize) {
      const slice = limited.slice(i, i + batchSize);
      const batch = await Promise.all(
        slice.map(async (seed, offset) => {
          const idx = i + offset;
          const base = buildImportedTrack(seed, serviceLabel, idx);
          if (base.isYouTube) return base;

          // Match first 30 tracks against catalog for instant cover art & 30s fallback audio
          if (idx < 30) {
            try {
              const found = await searchCatalog(`${seed.artist} ${seed.title}`);
              const hit = found[0];
              if (hit) {
                return {
                  ...base,
                  coverUrl: base.coverUrl || hit.coverUrl,
                  audioUrl: hit.audioUrl,
                  fullDuration: base.fullDuration || hit.fullDuration,
                  duration: hit.audioUrl ? 30 : base.duration,
                  isStream: Boolean(hit.audioUrl),
                };
              }
            } catch {
              // keep metadata-only track (resolves via YouTube on play)
            }
          }
          return base;
        })
      );
      out.push(...batch);
    }

    return out;
  }

  function parseTrackLines(rawText: string): ImportedTrackSeed[] {
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length >= 3)
      .slice(0, 80);

    const seeds: ImportedTrackSeed[] = [];
    for (const line of lines) {
      const cleaned = line.replace(/^\d+[.)]\s*/, '').trim();
      const dashMatch = cleaned.match(/^(.+?)\s+[—–-]\s+(.+)$/);
      if (dashMatch) {
        seeds.push({ artist: dashMatch[1].trim(), title: dashMatch[2].trim() });
      } else {
        seeds.push({ artist: 'Исполнитель', title: cleaned });
      }
    }
    return seeds;
  }

  const BROWSER_UA =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

  app.post('/api/import-playlist', async (req: Request, res: Response) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const customTitle = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 80) : '';

    if (!rawUrl && rawText) {
      const seeds = parseTrackLines(rawText);
      if (seeds.length === 0) {
        res.status(400).json({ ok: false, message: 'Не удалось распознать ни одного трека в списке.' });
        return;
      }
      const tracks = await enrichSeedsWithPreviews(seeds, 'Импорт');
      res.json({
        ok: true,
        service: 'text',
        title: customTitle || `Импортированный плейлист (${tracks.length})`,
        description: 'Плейлист перенесён по списку треков.',
        coverUrl: tracks.find((t) => t.coverUrl)?.coverUrl || '',
        curator: 'Импорт',
        tracks,
      });
      return;
    }

    if (!rawUrl) {
      res.status(400).json({ ok: false, message: 'Вставьте ссылку на плейлист.' });
      return;
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(rawUrl);
    } catch {
      res.status(400).json({ ok: false, message: 'Некорректная ссылка. Проверьте URL плейлиста.' });
      return;
    }

    if (parsedUrl.protocol !== 'https:') {
      res.status(400).json({ ok: false, message: 'Поддерживаются только HTTPS-ссылки.' });
      return;
    }

    const host = parsedUrl.hostname.toLowerCase();

    // 1. Spotify Playlist
    if (host === 'open.spotify.com') {
      const plMatch = parsedUrl.pathname.match(/\/(?:intl-[a-z-]+\/)?playlist\/([a-zA-Z0-9]{10,40})/);
      if (!plMatch) {
        res.status(400).json({
          ok: false,
          service: 'spotify',
          message: 'Укажите ссылку именно на плейлист Spotify (open.spotify.com/playlist/...).',
        });
        return;
      }
      const spId = plMatch[1];

      try {
        // Optional Spotify Bearer token if user is connected
        const authHeader = req.headers.authorization;
        const bearerToken =
          typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
            ? authHeader.slice(7).trim()
            : '';
        const session = bearerToken ? spotifySessions.get(bearerToken) : undefined;
        const spToken = session ? await getValidSpotifyToken(session) : null;

        if (spToken) {
          const apiRes = await fetch(
            `https://api.spotify.com/v1/playlists/${encodeURIComponent(spId)}`,
            { headers: { Authorization: `Bearer ${spToken}` } }
          );
          if (apiRes.ok) {
            const plJson = (await apiRes.json()) as {
              name?: string;
              description?: string;
              images?: { url: string }[];
              owner?: { display_name?: string };
              tracks?: { items?: { track?: SpotifyTrackRaw }[] };
            };
            const tracks = (plJson.tracks?.items ?? [])
              .map((item) => (item.track ? normalizeSpotifyTrack(item.track) : null))
              .filter((t): t is NormalizedTrack => Boolean(t));
            if (tracks.length > 0) {
              res.json({
                ok: true,
                service: 'spotify',
                title: plJson.name || 'Плейлист Spotify',
                description: plJson.description || 'Перенесено из Spotify',
                coverUrl: sanitizeHttpsCover(plJson.images?.[0]?.url) || tracks[0].coverUrl,
                curator: plJson.owner?.display_name || 'Spotify',
                tracks,
              });
              return;
            }
          }
        }

        // Public Spotify Embed fallback (works without login!)
        const embedRes = await fetch(
          `https://open.spotify.com/embed/playlist/${encodeURIComponent(spId)}`,
          { headers: { 'User-Agent': BROWSER_UA }, redirect: 'manual' }
        );
        if (!embedRes.ok) {
          res.status(404).json({
            ok: false,
            service: 'spotify',
            message: 'Плейлист Spotify не найден или закрыт настройками приватности.',
          });
          return;
        }
        const html = await embedRes.text();
        const nextMatch = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/);
        if (!nextMatch) {
          res.status(422).json({
            ok: false,
            service: 'spotify',
            message: 'Не удалось прочитать треки этого плейлиста Spotify.',
          });
          return;
        }
        const nextData = JSON.parse(nextMatch[1]) as {
          props?: {
            pageProps?: {
              state?: {
                data?: {
                  entity?: {
                    name?: string;
                    title?: string;
                    subtitle?: string;
                    coverArt?: { sources?: { url?: string }[] };
                    trackList?: {
                      title?: string;
                      subtitle?: string;
                      duration?: number;
                      uri?: string;
                    }[];
                  };
                };
              };
            };
          };
        };
        const entity = nextData?.props?.pageProps?.state?.data?.entity;
        const rawList = entity?.trackList ?? [];
        if (rawList.length === 0) {
          res.status(404).json({
            ok: false,
            service: 'spotify',
            message: 'В плейлисте Spotify не найдено доступных треков.',
          });
          return;
        }

        const coverUrl = sanitizeHttpsCover(entity?.coverArt?.sources?.[0]?.url);
        const seeds: ImportedTrackSeed[] = rawList
          .filter((item) => item.title)
          .map((item) => ({
            title: item.title || '',
            artist: item.subtitle || 'Исполнитель',
            duration: item.duration ? Math.round(item.duration / 1000) : 180,
            coverUrl,
            spotifyUri: item.uri && /^spotify:track:[a-zA-Z0-9]+$/.test(item.uri) ? item.uri : undefined,
          }));

        const tracks = await enrichSeedsWithPreviews(seeds, 'Spotify');
        res.json({
          ok: true,
          service: 'spotify',
          title: entity?.name || entity?.title || 'Плейлист Spotify',
          description: 'Перенесено по ссылке из Spotify.',
          coverUrl: coverUrl || tracks.find((t) => t.coverUrl)?.coverUrl || '',
          curator: entity?.subtitle || 'Spotify',
          tracks,
        });
      } catch {
        res.status(502).json({
          ok: false,
          service: 'spotify',
          message: 'Ошибка при загрузке плейлиста из Spotify.',
        });
      }
      return;
    }

    // 2. YouTube Music / YouTube Playlist
    if (
      host === 'music.youtube.com' ||
      host === 'www.youtube.com' ||
      host === 'youtube.com' ||
      host === 'm.youtube.com'
    ) {
      const listId = parsedUrl.searchParams.get('list')?.trim() || '';
      if (!/^[a-zA-Z0-9_-]{8,80}$/.test(listId)) {
        res.status(400).json({
          ok: false,
          service: 'youtube',
          message: 'Ссылка должна содержать параметр плейлиста (?list=...).',
        });
        return;
      }

      try {
        const ytRes = await fetch(
          `https://www.youtube.com/playlist?list=${encodeURIComponent(listId)}`,
          {
            headers: {
              'User-Agent': BROWSER_UA,
              Cookie:
                'SOCS=CAISNQgDEitib3FfaWRlbnRpdHlmcm9udGVuZHVpc2VydmVyXzIwMjQwODEzLjA2X3AwGgJlbiACGgYIgL-stQY',
              'Accept-Language': 'ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7',
            },
            redirect: 'manual',
          }
        );
        if (!ytRes.ok) {
          res.status(404).json({
            ok: false,
            service: 'youtube',
            message: 'Плейлист YouTube / YouTube Music недоступен или приватный.',
          });
          return;
        }
        const html = await ytRes.text();
        const match = html.match(/var ytInitialData\s*=\s*(\{[\s\S]*?\});\s*<\/script>/);
        if (!match) {
          res.status(422).json({
            ok: false,
            service: 'youtube',
            message: 'Не удалось извлечь список треков из YouTube.',
          });
          return;
        }

        const initialData = JSON.parse(match[1]) as {
          metadata?: { playlistMetadataRenderer?: { title?: string } };
          header?: {
            playlistHeaderRenderer?: {
              title?: { simpleText?: string };
              ownerText?: { runs?: { text?: string }[] };
            };
            pageHeaderRenderer?: {
              pageTitle?: string;
            };
          };
        };

        interface YtPlaylistVideoRenderer {
          videoId?: string;
          title?: { runs?: { text?: string }[]; simpleText?: string };
          shortBylineText?: { runs?: { text?: string }[] };
          lengthText?: { simpleText?: string };
          lengthSeconds?: string;
          thumbnail?: { thumbnails?: { url?: string }[] };
        }

        interface YtLockupViewModel {
          contentId?: string;
          contentType?: string;
          metadata?: {
            lockupMetadataViewModel?: {
              title?: { content?: string };
              metadata?: {
                contentMetadataViewModel?: {
                  metadataRows?: {
                    metadataParts?: { text?: { content?: string } }[];
                  }[];
                };
              };
            };
          };
          contentImage?: {
            thumbnailViewModel?: {
              image?: { sources?: { url?: string }[] };
              overlays?: {
                thumbnailBottomOverlayViewModel?: {
                  badges?: { thumbnailBadgeViewModel?: { text?: string } }[];
                };
              }[];
            };
          };
        }

        const playlistVideos: YtPlaylistVideoRenderer[] = [];
        const lockupVideos: YtLockupViewModel[] = [];
        const collectPlaylistVideos = (node: unknown) => {
          if (!node || typeof node !== 'object') return;
          if (Array.isArray(node)) {
            for (const item of node) collectPlaylistVideos(item);
            return;
          }
          const obj = node as Record<string, unknown>;
          if (obj.playlistVideoRenderer && typeof obj.playlistVideoRenderer === 'object') {
            playlistVideos.push(obj.playlistVideoRenderer as YtPlaylistVideoRenderer);
            return;
          }
          if (obj.lockupViewModel && typeof obj.lockupViewModel === 'object') {
            lockupVideos.push(obj.lockupViewModel as YtLockupViewModel);
            return;
          }
          for (const val of Object.values(obj)) {
            if (val && typeof val === 'object') collectPlaylistVideos(val);
          }
        };
        collectPlaylistVideos(initialData);

        const seen = new Set<string>();
        const tracks: NormalizedTrack[] = [];

        for (const v of playlistVideos) {
          const videoId = v.videoId || '';
          if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId) || seen.has(videoId)) continue;
          seen.add(videoId);

          const rawTitle =
            v.title?.runs?.map((r) => r.text || '').join('') || v.title?.simpleText || '';
          if (!rawTitle || rawTitle === '[Private video]' || rawTitle === '[Deleted video]') {
            continue;
          }
          const channel = v.shortBylineText?.runs?.map((r) => r.text || '').join('') || '';
          const { title, artist } = splitYouTubeArtistTitle(rawTitle, channel);
          const dur =
            Number(v.lengthSeconds) || parseYouTubeLength(v.lengthText?.simpleText) || 180;
          const thumbs = v.thumbnail?.thumbnails ?? [];
          const coverUrl = sanitizeHttpsCover(
            thumbs[thumbs.length - 1]?.url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
          );

          tracks.push(
            buildImportedTrack(
              { title, artist, duration: dur, coverUrl, youtubeVideoId: videoId },
              'YouTube Music',
              tracks.length
            )
          );
          if (tracks.length >= 60) break;
        }

        if (tracks.length < 60) {
          for (const lv of lockupVideos) {
            const videoId = lv.contentId || '';
            if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId) || seen.has(videoId)) continue;
            seen.add(videoId);

            const rawTitle = lv.metadata?.lockupMetadataViewModel?.title?.content || '';
            if (!rawTitle || rawTitle === '[Private video]' || rawTitle === '[Deleted video]') {
              continue;
            }
            const channel =
              lv.metadata?.lockupMetadataViewModel?.metadata?.contentMetadataViewModel
                ?.metadataRows?.[0]?.metadataParts?.[0]?.text?.content || '';
            const { title, artist } = splitYouTubeArtistTitle(rawTitle, channel);
            const durText =
              lv.contentImage?.thumbnailViewModel?.overlays?.[0]
                ?.thumbnailBottomOverlayViewModel?.badges?.[0]?.thumbnailBadgeViewModel?.text;
            const dur = parseYouTubeLength(durText) || 180;
            const sources = lv.contentImage?.thumbnailViewModel?.image?.sources ?? [];
            const coverUrl = sanitizeHttpsCover(
              sources[sources.length - 1]?.url ||
                `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
            );

            tracks.push(
              buildImportedTrack(
                { title, artist, duration: dur, coverUrl, youtubeVideoId: videoId },
                'YouTube Music',
                tracks.length
              )
            );
            if (tracks.length >= 60) break;
          }
        }

        if (tracks.length === 0) {
          res.status(404).json({
            ok: false,
            service: 'youtube',
            message: 'В этом плейлисте YouTube не найдено доступных треков.',
          });
          return;
        }

        const plTitle =
          initialData?.header?.playlistHeaderRenderer?.title?.simpleText ||
          initialData?.header?.pageHeaderRenderer?.pageTitle ||
          initialData?.metadata?.playlistMetadataRenderer?.title ||
          'Плейлист YouTube Music';
        const curator =
          initialData?.header?.playlistHeaderRenderer?.ownerText?.runs
            ?.map((r) => r.text || '')
            .join('') || 'YouTube Music';

        res.json({
          ok: true,
          service: 'youtube',
          title: plTitle,
          description: 'Перенесено из YouTube Music. Все треки воспроизводятся полностью.',
          coverUrl: tracks[0]?.coverUrl || '',
          curator,
          tracks,
        });
      } catch {
        res.status(502).json({
          ok: false,
          service: 'youtube',
          message: 'Ошибка загрузки плейлиста YouTube Music.',
        });
      }
      return;
    }

    // 3. Zvuk (zvuk.com / open.zvuk.com)
    if (host === 'zvuk.com' || host === 'open.zvuk.com') {
      const zvMatch = parsedUrl.pathname.match(/\/playlist\/(\d{1,20})/);
      if (!zvMatch) {
        res.status(400).json({
          ok: false,
          service: 'zvuk',
          message: 'Укажите ссылку на плейлист Звук (zvuk.com/playlist/...).',
        });
        return;
      }
      const zvId = zvMatch[1];

      try {
        // Step 1: Zvuk sets spid/spsc cookies via 307 redirect on first request
        const step1 = await fetch(
          `https://zvuk.com/api/tiny/playlists?ids=${encodeURIComponent(zvId)}&include=track`,
          { headers: { 'User-Agent': BROWSER_UA }, redirect: 'manual' }
        );

        interface ZvukTrackItem {
          id?: number;
          title?: string;
          credits?: string;
          artist_names?: string[];
          duration?: number;
          image?: { src?: string };
        }
        interface ZvukTinyResponse {
          result?: {
            playlists?: Record<
              string,
              { title?: string; description?: string; image?: { src?: string }; track_ids?: number[] }
            >;
            tracks?: Record<string, ZvukTrackItem>;
          };
        }

        let tinyJson: ZvukTinyResponse | null = null;

        if (step1.status === 307 || step1.status === 302) {
          const setCookies = step1.headers.getSetCookie
            ? step1.headers.getSetCookie()
            : [step1.headers.get('set-cookie') || ''];
          const cookieHeader = setCookies
            .map((c) => c.split(';')[0])
            .filter(Boolean)
            .join('; ');

          const step2 = await fetch(
            `https://zvuk.com/api/tiny/playlists?ids=${encodeURIComponent(zvId)}&include=track`,
            { headers: { 'User-Agent': BROWSER_UA, Cookie: cookieHeader }, redirect: 'manual' }
          );
          if (step2.ok) {
            tinyJson = (await step2.json()) as ZvukTinyResponse;
          }

          // If playlist has additional track_ids not yet populated in result.tracks, batch-fetch them
          const plObj = tinyJson?.result?.playlists?.[zvId];
          const trackMap = tinyJson?.result?.tracks ?? {};
          const missingIds = (plObj?.track_ids ?? [])
            .filter((id) => !trackMap[String(id)])
            .slice(0, 50);

          if (missingIds.length > 0 && cookieHeader) {
            const extraRes = await fetch(
              `https://zvuk.com/api/tiny/tracks?ids=${missingIds.join(',')}`,
              { headers: { 'User-Agent': BROWSER_UA, Cookie: cookieHeader }, redirect: 'manual' }
            );
            if (extraRes.ok) {
              const extraJson = (await extraRes.json()) as {
                result?: { tracks?: Record<string, ZvukTrackItem> };
              };
              Object.assign(trackMap, extraJson?.result?.tracks ?? {});
            }
          }
        } else if (step1.ok) {
          tinyJson = (await step1.json()) as ZvukTinyResponse;
        }

        const playlistObj = tinyJson?.result?.playlists?.[zvId];
        const tracksMap = tinyJson?.result?.tracks ?? {};

        if (!playlistObj) {
          res.status(404).json({
            ok: false,
            service: 'zvuk',
            message: 'Плейлист Звук не найден или закрыт настройками приватности.',
          });
          return;
        }

        const orderedIds =
          playlistObj.track_ids && playlistObj.track_ids.length > 0
            ? playlistObj.track_ids.map(String)
            : Object.keys(tracksMap);

        const seeds: ImportedTrackSeed[] = [];
        for (const tid of orderedIds.slice(0, 60)) {
          const t = tracksMap[tid];
          if (!t?.title) continue;
          const rawImg = t.image?.src ? t.image.src.replace('{size}', '600x600') : '';
          seeds.push({
            title: t.title,
            artist: t.credits || t.artist_names?.join(', ') || 'Исполнитель',
            duration: t.duration || 180,
            coverUrl: rawImg,
          });
        }

        if (seeds.length === 0) {
          res.status(404).json({
            ok: false,
            service: 'zvuk',
            message: 'В этом плейлисте Звук не найдено треков.',
          });
          return;
        }

        const plCover = sanitizeHttpsCover(
          playlistObj.image?.src ? playlistObj.image.src.replace('{size}', '600x600') : ''
        );
        const tracks = await enrichSeedsWithPreviews(seeds, 'Звук');

        res.json({
          ok: true,
          service: 'zvuk',
          title: playlistObj.title || 'Плейлист Звук',
          description: playlistObj.description || 'Перенесено из сервиса Звук.',
          coverUrl: plCover || tracks.find((t) => t.coverUrl)?.coverUrl || '',
          curator: 'Звук',
          tracks,
        });
      } catch {
        res.status(502).json({
          ok: false,
          service: 'zvuk',
          message: 'Не удалось загрузить плейлист из сервиса Звук.',
        });
      }
      return;
    }

    // 4. Yandex Music (music.yandex.ru / .com / .by / .kz)
    if (
      host === 'music.yandex.ru' ||
      host === 'music.yandex.com' ||
      host === 'music.yandex.by' ||
      host === 'music.yandex.kz'
    ) {
      const legacyMatch = parsedUrl.pathname.match(
        /\/users\/([a-zA-Z0-9._-]{1,64})\/playlists\/(\d{1,20})/
      );
      const uuidMatch = parsedUrl.pathname.match(/\/playlists\/([a-zA-Z0-9._-]{4,64})/);

      if (!legacyMatch && !uuidMatch) {
        res.status(400).json({
          ok: false,
          service: 'yandex',
          message: 'Укажите ссылку на плейлист Яндекс Музыки (music.yandex.ru/users/.../playlists/... или /playlists/...).',
        });
        return;
      }

      try {
        const apiUrl = legacyMatch
          ? `https://api.music.yandex.net/users/${encodeURIComponent(legacyMatch[1])}/playlists/${encodeURIComponent(legacyMatch[2])}`
          : `https://api.music.yandex.net/playlist/${encodeURIComponent(uuidMatch![1])}`;

        const ymRes = await fetch(apiUrl, {
          headers: { 'User-Agent': BROWSER_UA, Accept: 'application/json' },
          redirect: 'manual',
        });

        if (ymRes.status === 451 || ymRes.status === 403) {
          res.status(200).json({
            ok: false,
            service: 'yandex',
            blockedRegion: true,
            title: '',
            tracks: [],
            message:
              'Яндекс Музыка ограничила доступ к API для облачных серверов (HTTP 451). Скопируйте список треков и вставьте его в поле ниже — перенос сработает мгновенно.',
          });
          return;
        }

        if (!ymRes.ok) {
          res.status(404).json({
            ok: false,
            service: 'yandex',
            message: 'Плейлист Яндекс Музыки не найден или закрыт настройками приватности.',
          });
          return;
        }

        const ymJson = (await ymRes.json()) as {
          result?: {
            title?: string;
            description?: string;
            cover?: { uri?: string };
            owner?: { name?: string };
            tracks?: {
              track?: {
                title?: string;
                durationMs?: number;
                artists?: { name?: string }[];
                albums?: { title?: string; coverUri?: string }[];
              };
            }[];
          };
        };

        const result = ymJson?.result;
        const rawTracks = result?.tracks ?? [];
        const seeds: ImportedTrackSeed[] = [];
        for (const item of rawTracks.slice(0, 60)) {
          const t = item.track;
          if (!t?.title) continue;
          const covUri = t.albums?.[0]?.coverUri;
          seeds.push({
            title: t.title,
            artist: (t.artists ?? []).map((a) => a.name).filter(Boolean).join(', ') || 'Исполнитель',
            album: t.albums?.[0]?.title,
            duration: t.durationMs ? Math.round(t.durationMs / 1000) : 180,
            coverUrl: covUri ? `https://${covUri.replace('%%', '400x400')}` : '',
          });
        }

        if (seeds.length === 0) {
          res.status(404).json({
            ok: false,
            service: 'yandex',
            message: 'В плейлисте Яндекс Музыки не найдено треков.',
          });
          return;
        }

        const plCover = result?.cover?.uri
          ? `https://${result.cover.uri.replace('%%', '600x600')}`
          : '';
        const tracks = await enrichSeedsWithPreviews(seeds, 'Яндекс Музыка');

        res.json({
          ok: true,
          service: 'yandex',
          title: result?.title || 'Плейлист Яндекс Музыки',
          description: result?.description || 'Перенесено из Яндекс Музыки.',
          coverUrl: sanitizeHttpsCover(plCover) || tracks.find((t) => t.coverUrl)?.coverUrl || '',
          curator: result?.owner?.name || 'Яндекс Музыка',
          tracks,
        });
      } catch {
        res.status(502).json({
          ok: false,
          service: 'yandex',
          message: 'Ошибка при загрузке плейлиста Яндекс Музыки.',
        });
      }
      return;
    }

    // 5. Apple Music (playlist or album)
    if (host === 'music.apple.com' || host === 'itunes.apple.com') {
      try {
        const amRes = await fetch(parsedUrl.toString(), {
          headers: {
            'User-Agent': BROWSER_UA,
            Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          },
        });

        if (!amRes.ok) {
          res.status(404).json({
            ok: false,
            service: 'apple',
            message: 'Плейлист Apple Music не найден или закрыт настройками приватности.',
          });
          return;
        }

        const html = await amRes.text();
        const scriptMatch = html.match(
          /<script type="application\/json" id="serialized-server-data">([\s\S]*?)<\/script>/
        );

        let playlistTitle = 'Плейлист Apple Music';
        let playlistDesc = 'Перенесено из Apple Music';
        let playlistCover = '';
        const playlistCurator = 'Apple Music';
        const seeds: ImportedTrackSeed[] = [];

        if (scriptMatch) {
          try {
            interface AmArtworkDict {
              url?: string;
            }
            interface AmTrackItem {
              title?: string;
              artistName?: string;
              subtitleLinks?: { title?: string }[];
              duration?: number;
              artwork?: { dictionary?: AmArtworkDict };
            }
            interface AmSection {
              itemKind?: string;
              items?: AmTrackItem[];
            }
            interface AmServerData {
              data?: {
                data?: {
                  sections?: AmSection[];
                };
              }[];
            }

            const serverData = JSON.parse(scriptMatch[1]) as AmServerData;
            const sections = serverData.data?.[0]?.data?.sections ?? [];

            const headerSection = sections.find(
              (s) => s.itemKind === 'containerDetailHeaderLockup'
            );
            const headerItem = headerSection?.items?.[0] as
              | {
                  title?: string;
                  description?: string;
                  artwork?: { dictionary?: { url?: string } };
                }
              | undefined;

            if (headerItem?.title) playlistTitle = headerItem.title;
            if (headerItem?.description) playlistDesc = headerItem.description;
            if (headerItem?.artwork?.dictionary?.url) {
              playlistCover = headerItem.artwork.dictionary.url.replace(
                '{w}x{h}bb.{f}',
                '600x600bb.jpg'
              );
            }

            const trackSection = sections.find((s) => s.itemKind === 'trackLockup');
            const items = trackSection?.items ?? [];
            for (const item of items) {
              const title = item.title?.trim();
              const artist = (
                item.artistName ||
                item.subtitleLinks?.[0]?.title ||
                'Apple Music'
              ).trim();
              const duration = item.duration ? Math.round(item.duration / 1000) : 180;
              let coverUrl = '';
              if (item.artwork?.dictionary?.url) {
                coverUrl = item.artwork.dictionary.url.replace(
                  '{w}x{h}bb.{f}',
                  '600x600bb.jpg'
                );
              }
              if (title) {
                seeds.push({ title, artist, duration, coverUrl });
              }
            }
          } catch {
            // fallback
          }
        }

        if (seeds.length === 0) {
          const titleMatch = html.match(/<meta property="og:title" content="([^"]+)"/);
          if (titleMatch) playlistTitle = titleMatch[1].replace(/ - Apple Music$/, '');
          const imgMatch = html.match(/<meta property="og:image" content="([^"]+)"/);
          if (imgMatch) playlistCover = imgMatch[1];
        }

        if (seeds.length === 0) {
          res.status(400).json({
            ok: false,
            service: 'apple',
            message:
              'Не удалось извлечь треки со страницы Apple Music. Скопируйте список текстом для переноса.',
          });
          return;
        }

        const enrichedTracks = await enrichSeedsWithPreviews(seeds, 'Apple Music');
        res.json({
          ok: true,
          service: 'apple',
          title: playlistTitle,
          description: playlistDesc,
          coverUrl: playlistCover || enrichedTracks[0]?.coverUrl || '',
          curator: playlistCurator,
          tracks: enrichedTracks,
        });
      } catch {
        res.status(502).json({
          ok: false,
          service: 'apple',
          message: 'Ошибка при загрузке плейлиста Apple Music.',
        });
      }
      return;
    }

    res.status(400).json({
      ok: false,
      message:
        'Поддерживаются ссылки из Apple Music, Spotify, Яндекс Музыки и Звук.',
    });
  });

  app.get('/api/audio-proxy', async (req: Request, res: Response) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    if (!rawUrl) {
      res.status(400).send('Missing url');
      return;
    }

    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      res.status(400).send('Invalid url');
      return;
    }

    if (parsed.protocol !== 'https:' || !isAllowedAudioHost(parsed.hostname)) {
      res.status(403).send('Host not allowed');
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    try {
      const headers: Record<string, string> = {};
      if (typeof req.headers.range === 'string') {
        headers.Range = req.headers.range;
      }

      const upstream = await fetch(parsed.toString(), {
        headers,
        redirect: 'manual',
        signal: controller.signal,
      });

      if (upstream.status >= 300 && upstream.status < 400) {
        res.status(403).send('Redirects disallowed');
        return;
      }

      if (!upstream.ok && upstream.status !== 206) {
        res.status(upstream.status).send('Upstream error');
        return;
      }

      const contentType = upstream.headers.get('content-type') || 'audio/mpeg';
      res.status(upstream.status);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', 'public, max-age=300');

      const contentLength = upstream.headers.get('content-length');
      if (contentLength) res.setHeader('Content-Length', contentLength);
      const contentRange = upstream.headers.get('content-range');
      if (contentRange) res.setHeader('Content-Range', contentRange);

      const buf = Buffer.from(await upstream.arrayBuffer());
      res.send(buf);
    } catch {
      res.status(502).send('Audio stream unavailable');
    } finally {
      clearTimeout(timeout);
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    app.get('/@vite/client', async (req: Request, res: Response, next: NextFunction) => {
      try {
        const transformed = await vite.transformRequest(req.originalUrl || '/@vite/client');
        if (!transformed?.code) {
          next();
          return;
        }
        const safeClientCode = transformed.code
          .replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* Vite HMR WebSocket disabled */'
          )
          .replace(
            'else throw new SendBeforeConnectError("send was called before connect");',
            'else return;'
          );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(safeClientCode);
      } catch {
        next();
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`N1XMUS1C server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
