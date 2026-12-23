/** The cover grid on the homepage: one card per listed book, newest first. */
import { premiumSlugs } from "../../functions/lib/premium.ts";
import { COVER_WIDTHS } from "../covers/files";
import type { CoverImage, CoverManifest } from "../covers/images";
import type { BuiltBook } from "./metadata";

const { escapeHTML } = Bun;

const EAGER_COVERS = 10;
// One column up to 327 px, two up to 525 px; above that a column of .book-masonry is 154 to 232 px wide.
const COVER_SIZES = "(max-width: 327px) calc(100vw - 40px), (max-width: 525px) calc(50vw - 26px), 190px";

/** Lucide outlines (THIRD-PARTY-NOTICES.md). */
const icon = (size: number, shapes: string) =>
  '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + shapes + "</svg>";
const EYE_ICON = icon(
  14,
  '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
);
const PIN_ICON = icon(
  18,
  '<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',
);

/** Leaves one ordinary space, so a narrow card can only break the line before the time. */
const releaseTime = (date: string) => escapeHTML(date).replace(/(?<!,) /g, "&nbsp;");

function bookCard(book: BuiltBook, cover: CoverImage, index: number): string {
  const slug = escapeHTML(book.slug);
  const title = escapeHTML(book.title);
  const [small, large] = COVER_WIDTHS;
  return `
        <div class="book-card" data-slug="${slug}" data-created-at="${book.mtimeMs}">
            <a class="book-link" href="/books/${slug}/" aria-labelledby="judul-${slug}">
                <img class="book-cover" src="${escapeHTML(cover.small)}" srcset="${escapeHTML(cover.small)} ${small}w, ${escapeHTML(cover.large)} ${large}w" sizes="${COVER_SIZES}" width="${small}" height="${small * 1.5}" alt="Sampul buku ${title}" decoding="async"${index < EAGER_COVERS ? "" : ' loading="lazy"'}>
                <h3 class="sr-only" id="judul-${slug}">${title}</h3>
            </a>
            <div class="book-caption">
                <div class="book-caption-top">
                    <span class="book-author">${escapeHTML(book.author)}</span>
                    <button type="button" class="pin-toggle-btn" data-pin="${slug}" aria-pressed="false">${PIN_ICON}<span class="sr-only"><span data-i18n="hub.book.pin">Pin</span> ${title}</span></button>
                </div>
                ${book.formattedDate ? '<span class="book-release">' + releaseTime(book.formattedDate) + "</span>" : ""}
                <span class="book-counts">
                    <span>${book.chapterCount} <span data-i18n="hub.book.chapters">chapters</span></span>
                    <span class="view-count-badge" hidden>${EYE_ICON}<span class="sr-only" data-i18n="hub.book.views">Views</span> <span class="view-count"></span></span>
                </span>
                <button type="button" class="subject-label-chip" hidden></button>
            </div>
        </div>`;
}

export function renderBookGrid(books: BuiltBook[], covers: CoverManifest): string {
  // Premium books stay reachable by direct link but are not listed on the hub.
  const premium = new Set(premiumSlugs());
  const listed = books.filter((b) => !premium.has(b.slug)).sort((a, b) => b.mtimeMs - a.mtimeMs);
  const cards = listed.map((book, index) => {
    const cover = covers[book.slug];
    if (!cover) throw new Error('No cover image for the listed book "' + book.slug + '"');
    return bookCard(book, cover, index);
  });
  return `<div class="book-masonry" style="opacity: 0; transition: opacity 0.5s ease-in-out;">${cards.join("")}
    </div>`;
}
