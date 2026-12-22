/**
 * Looks up one song on Apple Music and passes the answer on.
 * Going through the server avoids iPhones being redirected into the Music app,
 * and lets Vercel cache the answer so Apple's rate limit is not an issue.
 */
export default async function handler(request, response) {
  const { id } = request.query;
  if (typeof id !== "string" || !/^\d{1,15}$/.test(id)) {
    return response.status(400).json({ error: "id must be an Apple Music song ID" });
  }
  try {
    const upstream = await fetch(`https://itunes.apple.com/lookup?id=${id}&country=US`, {
      signal: AbortSignal.timeout(8000),
    });
    if (!upstream.ok) throw new Error(`Apple answered ${upstream.status}`);
    const { results } = await upstream.json();
    response.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=604800");
    return response.status(200).json({ results });
  } catch (error) {
    console.error("Song lookup failed", error);
    return response.status(502).json({ error: "Song lookup failed" });
  }
}
