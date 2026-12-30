/** The website around the web version: the full-page app fills the window, so it needs its own way back. */

/**
 * Where "Back to the site" goes: the page of the same site the visitor came from, or the site's front page when
 * they came from elsewhere. base: path of the app's pages, such as /pathfinder-app.
 */
export function siteAddress(origin: string, base: string, referrer: string): string {
  const front = `${origin}${base.slice(0, base.lastIndexOf('/') + 1) || '/'}`;
  if (!referrer.startsWith(`${origin}/`)) return front;
  const path = referrer.slice(origin.length).split(/[?#]/)[0];
  const inApp = path === base || path.startsWith(`${base}/`);
  /* Signing in to WordPress and its admin pages are no place to return to. */
  return inApp || /\/wp-(admin|login)/.test(path) ? front : referrer;
}
