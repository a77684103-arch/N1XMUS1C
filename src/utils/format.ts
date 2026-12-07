export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatPlays(plays: number): string {
  if (plays >= 1_000_000) {
    return `${(plays / 1_000_000).toFixed(1).replace('.', ',')} млн`;
  }
  if (plays >= 1_000) {
    return `${Math.round(plays / 1_000)} тыс.`;
  }
  return String(plays);
}

export function pluralizeTracks(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} трек`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return `${count} трека`;
  return `${count} треков`;
}

export function formatTotalMinutes(seconds: number): string {
  const mins = Math.round(seconds / 60);
  return `${mins} мин`;
}
