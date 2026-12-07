export type SynthStyle = 'lofi' | 'synthwave' | 'ambient' | 'house' | 'indie' | 'jazz';

export type MoodId = 'all' | 'energetic' | 'focus' | 'chill' | 'night' | 'melancholy';

export interface SynthRecipe {
  style: SynthStyle;
  bpm: number;
  chords: number[][]; // 4 bars of MIDI notes
  scale: number[]; // MIDI scale for melody
  melodyPattern: number[]; // 16-step scale index (-1 for rest)
  bassPattern: number[]; // 16-step octave offset (-1 for rest)
}

export interface LyricLine {
  time: number; // seconds
  text: string;
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  albumId: string;
  coverUrl: string;
  duration: number; // seconds
  fullDuration?: number; // full track duration in seconds when preview is 30s
  genre: string;
  year: number;
  moods: MoodId[];
  accentColor: string;
  plays: number;
  explicit?: boolean;
  isLocal?: boolean;
  isStream?: boolean;
  isSpotify?: boolean;
  isYouTube?: boolean;
  isAppleMusic?: boolean;
  spotifyUri?: string;
  youtubeVideoId?: string;
  appleMusicUrl?: string;
  audioUrl?: string;
  synthRecipe: SynthRecipe;
  lyrics: LyricLine[];
}

export interface Playlist {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  coverUrl: string;
  accentColor: string;
  trackIds: string[];
  isCustom?: boolean;
  isRemote?: boolean;
  isSpotify?: boolean;
  isYouTube?: boolean;
  curator?: string;
}

export interface GoogleUserProfile {
  uid: string;
  displayName: string;
  email?: string;
  avatarUrl?: string;
}

export interface SpotifyUserProfile {
  id: string;
  displayName: string;
  email?: string;
  avatarUrl?: string;
  product: string;
}

export interface EqualizerBand {
  frequency: number;
  label: string;
  gain: number; // -12 to +12 dB
}

export type RepeatMode = 'off' | 'all' | 'one';

export type ActiveView =
  | { type: 'home' }
  | { type: 'search' }
  | { type: 'collection' }
  | { type: 'settings' }
  | { type: 'playlist'; playlistId: string };

export type RightDrawerTab = 'playing' | 'queue' | 'lyrics' | 'eq';

export type ServiceMode = 'both' | 'youtube' | 'spotify';

export type ImportServiceId = 'yandex' | 'zvuk' | 'spotify' | 'apple' | 'youtube' | 'text';

export interface ImportedPlaylistResponse {
  ok: boolean;
  service: ImportServiceId;
  title: string;
  description?: string;
  coverUrl?: string;
  curator?: string;
  tracks: Track[];
  blockedRegion?: boolean;
  message?: string;
}

