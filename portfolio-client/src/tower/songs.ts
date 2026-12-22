export interface Song {
  previewUrl: string;
  /** Apple Music page. Apple asks for this link wherever a preview plays. */
  pageUrl: string;
}

async function lookUp(url: string): Promise<Song> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Song lookup failed with ${response.status}`);
  const { results } = await response.json();
  const song = results?.[0];
  if (!song?.previewUrl) throw new Error("Apple has no preview for this song");
  return { previewUrl: song.previewUrl, pageUrl: song.trackViewUrl };
}

const cache = new Map<number, Promise<Song>>();

export function findSong(appleId: number): Promise<Song> {
  let song = cache.get(appleId);
  if (!song) {
    song = lookUp(`/api/preview?id=${appleId}`)
      // The function only exists on Vercel. Elsewhere, such as `npm run dev`, ask Apple directly.
      .catch(() => lookUp(`https://itunes.apple.com/lookup?id=${appleId}&country=US`));
    // Let a failed lookup be tried again.
    song.catch(() => cache.delete(appleId));
    cache.set(appleId, song);
  }
  return song;
}
