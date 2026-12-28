import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { premiumSlugs } from "../functions/lib/premium";
import { largeCovers } from "./covers/files";

export interface SitemapItem {
  loc: string;
  lastmod?: string;
  /** Absolute URL of the 640 px front cover, on a book root only. */
  image?: string;
}

export interface SitemapOptions {
  outputDir?: string;
  /** Repo-relative path to YYYY-MM-DD of its newest commit; default gitLastmods(cwd). */
  lastmods?: Map<string, string>;
}

/** Crawlers that may read the public pages but have nothing to do on the login pages. */
const NO_LOGIN_CRAWLERS = [
  "GPTBot",
  "ChatGPT-User",
  "PerplexityBot",
  "ClaudeBot",
  "meta-webindexer",
  "meta-externalagent",
];

/**
 * robots.txt. A crawler obeys only the group that names it, so the login rules
 * are repeated per group. "*" stays open: /sign-in carries noindex, and a search
 * engine sees that only when it may fetch the page. Never disallow /api/
 * (docs/rules/indexing.md).
 */
export function robotsTxt(baseUrl: string): string {
  const crawlers = NO_LOGIN_CRAWLERS.map(
    (agent) => `User-agent: ${agent}\nAllow: /\nDisallow: /sign-in\nDisallow: /login/\n`,
  );
  return `User-agent: *
Allow: /

# AI and Meta crawlers: every public page, no login pages
${crawlers.join("\n")}
User-agent: Google-Extended
Allow: /

Sitemap: ${baseUrl}/sitemap.xml
`;
}

const DATE_LINE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Date of the newest commit touching each file under books/, from one git log
 * run. Google trusts <lastmod> only when it is verifiably accurate, and a
 * build file's mtime is the deploy date for every page. Returns an empty map
 * when git is missing or the directory is not a repository, and also in a
 * shallow clone, where the one grafted commit would give every page the same
 * date.
 */
export function gitLastmods(rootDir: string): Map<string, string> {
  const map = new Map<string, string>();
  let stdout: string;
  try {
    const shallow = Bun.spawnSync(["git", "rev-parse", "--is-shallow-repository"], {
      cwd: rootDir,
      stdout: "pipe",
      stderr: "ignore",
    });
    if (shallow.exitCode === 0 && shallow.stdout.toString().trim() === "true") {
      console.warn("sitemap: shallow git clone, omitting <lastmod> (fetch full history for accurate dates)");
      return map;
    }
    const result = Bun.spawnSync(
      ["git", "-c", "core.quotePath=false", "log", "--format=%cs", "--name-only", "--", "books"],
      { cwd: rootDir, stdout: "pipe", stderr: "ignore" },
    );
    if (result.exitCode !== 0) return map;
    stdout = result.stdout.toString();
  } catch {
    return map;
  }
  let date = "";
  for (const line of stdout.split("\n")) {
    if (!line) continue;
    if (DATE_LINE.test(line)) {
      date = line;
    } else if (date && !map.has(line)) {
      // git log lists newest first, so the first date seen is the newest.
      map.set(line, date);
    }
  }
  return map;
}

function newestWithPrefix(lastmods: Map<string, string>, prefix: string): string | undefined {
  let newest: string | undefined;
  for (const [path, date] of lastmods) {
    if (path.startsWith(prefix) && (!newest || date > newest)) newest = date;
  }
  return newest;
}

function pageLastmod(lastmods: Map<string, string>, relativePath: string): string | undefined {
  let decoded = relativePath;
  try {
    decoded = decodeURIComponent(relativePath);
  } catch {
    // Keep the raw path when it holds a stray "%".
  }
  const chapter = /^\/books\/([^/]+)\/content\/(.+)\.html$/.exec(decoded);
  if (chapter) return lastmods.get(`books/${chapter[1]}/src/content/${chapter[2]}.md`);
  const root = /^\/books\/([^/]+)\/index\.html$/.exec(decoded);
  if (root) return newestWithPrefix(lastmods, `books/${root[1]}/`);
  return undefined;
}

function safeDecode(path: string): string {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

/**
 * Decoded first chapter (first SUMMARY entry in manifest.json) of every book.
 * Its canonical is the book root (inject-gating.ts), and Google advises against
 * listing a URL whose canonical is another page, so it is left out. Without a
 * manifest nothing is skipped; premium books are never listed.
 */
async function firstChapters(outputDir: string): Promise<Map<string, string>> {
  const firsts = new Map<string, string>();
  try {
    const manifest = JSON.parse(await readFile(join(outputDir, "manifest.json"), "utf8"));
    for (const [slug, pages] of Object.entries(manifest?.chapters ?? {})) {
      const first = Array.isArray(pages) ? pages[0] : undefined;
      if (typeof first === "string") firsts.set(slug, safeDecode(first));
    }
  } catch {
    // No manifest: nothing to skip.
  }
  return firsts;
}

export async function generateSitemap(options: SitemapOptions = {}) {
  const rootDir = process.cwd();
  const outputDir = resolve(options.outputDir ?? join(rootDir, "output"));
  const firsts = await firstChapters(outputDir);
  const covers = largeCovers(outputDir);
  const premium = new Set(premiumSlugs());
  const lastmods = options.lastmods ?? gitLastmods(rootDir);
  const baseUrl = "https://dawnbook.belajarcarabelajar.com";

  let entries: SitemapItem[] = [];

  // Add static public hub pages
  entries.push({ loc: `${baseUrl}/`, lastmod: newestWithPrefix(lastmods, "") });
  entries.push({ loc: `${baseUrl}/about` });
  entries.push({ loc: `${baseUrl}/contribute` });
  entries.push({ loc: `${baseUrl}/donate` });
  entries.push({ loc: `${baseUrl}/appreciation` });
  entries.push({ loc: `${baseUrl}/statistics` });
  entries.push({ loc: `${baseUrl}/dmca` });

  async function scanDirectory(dir: string) {
    const dirEntries = await readdir(dir, { withFileTypes: true });
    await Promise.all(
      dirEntries.map(async (entry) => {
        const fullPath = join(dir, entry.name);
        if (entry.isDirectory()) {
          await scanDirectory(fullPath);
        } else if (entry.isFile() && entry.name.endsWith(".html")) {
          const relativePath = fullPath.slice(outputDir.length).replace(/\\/g, "/");
          // Exclude system/utility pages from sitemap
          if (
            relativePath.endsWith("404.html") ||
            relativePath.endsWith("print.html") ||
            relativePath.endsWith("toc.html") ||
            relativePath.startsWith("/admin/")
          ) {
            return;
          }

          const slug = /^\/books\/([^/]+)\//.exec(relativePath)?.[1];
          if (slug) {
            // Premium books are unlisted: no URL of theirs, root included, is advertised.
            if (premium.has(slug)) return;
            if (firsts.get(slug) === safeDecode(relativePath)) return;
          }

          let cleanPath = relativePath;
          if (cleanPath.endsWith("/index.html")) {
            cleanPath = cleanPath.replace(/\/index\.html$/, "/");
          } else if (cleanPath.endsWith(".html")) {
            cleanPath = cleanPath.replace(/\.html$/, "");
          }

          const cover = slug && relativePath === `/books/${slug}/index.html` ? covers.get(slug) : undefined;
          entries.push({
            loc: `${baseUrl}${cleanPath}`,
            lastmod: pageLastmod(lastmods, relativePath),
            image: cover && `${baseUrl}${cover}`,
          });
        }
      })
    );
  }

  try {
    await scanDirectory(join(outputDir, "books"));
  } catch (err) {
    console.warn("Could not read output/books. Has build run?");
  }

  const sitemapContent = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries
  .map(
    (e) => `  <url>
    <loc>${e.loc}</loc>${e.lastmod ? `\n    <lastmod>${e.lastmod}</lastmod>` : ""}${e.image ? `\n    <image:image><image:loc>${e.image}</image:loc></image:image>` : ""}
  </url>`,
  )
  .join("\n")}
</urlset>`;

  await writeFile(join(outputDir, "sitemap.xml"), sitemapContent);
  console.log("✅ sitemap.xml generated with", entries.length, "URLs.");

  await writeFile(join(outputDir, "robots.txt"), robotsTxt(baseUrl));
  console.log("✅ robots.txt generated with AI crawler permissions.");
}

if (import.meta.main) {
  generateSitemap().catch(console.error);
}
