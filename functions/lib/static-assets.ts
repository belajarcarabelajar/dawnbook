/**
 * functions/lib/static-assets.ts
 *
 * Reads a JSON file of the deployed build from inside a function. The binding
 * serves the file directly, without passing _middleware.ts again.
 */

export interface AssetsEnv {
  /** Provided by Cloudflare Pages to every function; it needs no entry in wrangler.toml. */
  ASSETS?: { fetch(input: string): Promise<Response> };
}

/** The parsed file, or null when the build has no such file. Any other failure throws. */
export async function readStaticJson<T>(env: AssetsEnv, request: Request, path: string): Promise<T | null> {
  if (!env.ASSETS) throw new Error("ASSETS binding is missing");
  const response = await env.ASSETS.fetch(new URL(path, request.url).toString());
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`static asset ${path} answered ${response.status}`);
  return (await response.json()) as T;
}
