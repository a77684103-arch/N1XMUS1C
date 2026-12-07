import { ImportedPlaylistResponse } from '../types/music';

export async function importPlaylistRequest(params: {
  url?: string;
  text?: string;
  title?: string;
  spotifySessionToken?: string | null;
}): Promise<ImportedPlaylistResponse> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (params.spotifySessionToken) {
    headers.Authorization = `Bearer ${params.spotifySessionToken}`;
  }

  const res = await fetch('/api/import-playlist', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      url: params.url?.trim() || undefined,
      text: params.text?.trim() || undefined,
      title: params.title?.trim() || undefined,
    }),
  });

  const data = (await res.json()) as ImportedPlaylistResponse;
  return data;
}
