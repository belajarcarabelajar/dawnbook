/** Site-relative path of a book page's share card (GEMINI.md section 27), shared by the renderer and inject-gating. */
export function ogImagePath(slug: string, page: string): string {
  return `/og/${slug}/${page}.png`;
}

/** Share card of the homepage (1200x630). */
export const HOME_CARD_PATH = "/og/home.png";
