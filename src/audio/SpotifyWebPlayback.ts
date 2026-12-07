interface SpotifyPlayerInstance {
  connect: () => Promise<boolean>;
  disconnect: () => void;
  addListener: (event: string, cb: (payload: unknown) => void) => void;
  togglePlay: () => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  seek: (positionMs: number) => Promise<void>;
  setVolume: (volume: number) => Promise<void>;
  getCurrentState: () => Promise<{
    paused: boolean;
    position: number;
    duration: number;
  } | null>;
}

declare global {
  interface Window {
    onSpotifyWebPlaybackSDKReady?: () => void;
    Spotify?: {
      Player: new (options: {
        name: string;
        getOAuthToken: (cb: (token: string) => void) => void;
        volume?: number;
      }) => SpotifyPlayerInstance;
    };
  }
}

class SpotifyWebPlaybackManager {
  private player: SpotifyPlayerInstance | null = null;
  private deviceId: string | null = null;
  private sessionToken: string | null = null;
  private pollTimer: number | null = null;
  private onProgressCb: ((sec: number, dur: number, paused: boolean) => void) | null = null;
  private onEndedCb: (() => void) | null = null;
  private wasPlaying = false;

  public async init(
    sessionToken: string,
    onProgress: (sec: number, dur: number, paused: boolean) => void,
    onEnded: () => void
  ): Promise<string | null> {
    this.sessionToken = sessionToken;
    this.onProgressCb = onProgress;
    this.onEndedCb = onEnded;

    await this.loadSdkScript();
    if (!window.Spotify) return null;

    return new Promise((resolve) => {
      const player = new window.Spotify!.Player({
        name: 'N1XMUS1C Web Player',
        volume: 0.78,
        getOAuthToken: async (cb) => {
          if (!this.sessionToken) return;
          try {
            const res = await fetch('/api/spotify/playback-token', {
              headers: { Authorization: `Bearer ${this.sessionToken}` },
            });
            if (!res.ok) return;
            const data = (await res.json()) as { accessToken?: string };
            if (data.accessToken) cb(data.accessToken);
          } catch {
            // ignore
          }
        },
      });

      player.addListener('ready', (payload) => {
        const { device_id } = payload as { device_id: string };
        this.deviceId = device_id;
        resolve(device_id);
      });

      player.addListener('not_ready', () => {
        this.deviceId = null;
      });

      player.addListener('initialization_error', () => resolve(null));
      player.addListener('authentication_error', () => resolve(null));
      player.addListener('account_error', () => resolve(null));

      player.addListener('player_state_changed', (state) => {
        const s = state as {
          paused: boolean;
          position: number;
          duration: number;
        } | null;
        if (!s) return;
        this.onProgressCb?.(s.position / 1000, s.duration / 1000, s.paused);
        if (this.wasPlaying && s.paused && s.position === 0) {
          this.wasPlaying = false;
          this.onEndedCb?.();
        } else {
          this.wasPlaying = !s.paused;
        }
      });

      this.player = player;
      void player.connect().then((ok) => {
        if (!ok) resolve(null);
      });
    });
  }

  public isReady(): boolean {
    return Boolean(this.player && this.deviceId);
  }

  public async playUri(uri: string): Promise<boolean> {
    if (!this.sessionToken || !this.deviceId) return false;
    try {
      const res = await fetch('/api/spotify/play', {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${this.sessionToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ deviceId: this.deviceId, uri }),
      });
      if (!res.ok) return false;
      this.startPolling();
      return true;
    } catch {
      return false;
    }
  }

  public async pause(): Promise<void> {
    this.stopPolling();
    await this.player?.pause();
  }

  public async resume(): Promise<void> {
    this.startPolling();
    await this.player?.resume();
  }

  public async seek(seconds: number): Promise<void> {
    await this.player?.seek(Math.max(0, Math.round(seconds * 1000)));
  }

  public async setVolume(vol: number): Promise<void> {
    await this.player?.setVolume(Math.max(0, Math.min(1, vol)));
  }

  public disconnect(): void {
    this.stopPolling();
    this.player?.disconnect();
    this.player = null;
    this.deviceId = null;
    this.sessionToken = null;
  }

  private startPolling(): void {
    this.stopPolling();
    this.pollTimer = window.setInterval(async () => {
      const state = await this.player?.getCurrentState();
      if (state) {
        this.onProgressCb?.(state.position / 1000, state.duration / 1000, state.paused);
      }
    }, 500);
  }

  private stopPolling(): void {
    if (this.pollTimer !== null) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  private loadSdkScript(): Promise<void> {
    if (window.Spotify) return Promise.resolve();
    return new Promise((resolve) => {
      const existing = document.getElementById('spotify-sdk-script');
      if (existing) {
        window.onSpotifyWebPlaybackSDKReady = () => resolve();
        return;
      }
      window.onSpotifyWebPlaybackSDKReady = () => resolve();
      const script = document.createElement('script');
      script.id = 'spotify-sdk-script';
      script.src = 'https://sdk.scdn.co/spotify-player.js';
      script.async = true;
      script.onerror = () => resolve();
      document.body.appendChild(script);
    });
  }
}

export const spotifyPlayback = new SpotifyWebPlaybackManager();
