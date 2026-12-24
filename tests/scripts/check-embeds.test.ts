import { describe, expect, test } from "bun:test";
import path from "node:path";
import { embedProblems, runEmbedGate } from "../../scripts/check-embeds";

const VIDEO = [
  '<figure class="dawnbook-video">',
  '<div class="embed-responsive">',
  '<iframe src="https://www.youtube-nocookie.com/embed/0ciRrkoK5PA" title="Video musik Hatsukoi no Ehon dari HoneyWorks" loading="lazy" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>',
  "</div>",
  "<figcaption>Hatsukoi no Ehon, kanal resmi HoneyWorks. Lihat jarak duduk mereka.</figcaption>",
  "</figure>",
].join("\n");
const chapter = (...parts: string[]) => ["## Bab", ...parts].join("\n\n") + "\n";

describe("embedProblems", () => {
  test("a chapter that shows the video it discusses passes", () => {
    expect(embedProblems("a.md", chapter("Video musik lagu ini sederhana.", VIDEO, "Mereka duduk berjauhan."))).toEqual([]);
  });

  test.each(["Di keterangan video itu ada pertanyaan.", "Deskripsi videonya pendek.", "Video klip lagu itu sederhana.", "Videoklip lagu itu sederhana.", "MV lagu itu sederhana.", "Klip musiknya sederhana.", "Video lagunya sederhana.", "Video musik lagu itu sederhana.", "Di bawah video itu ada pertanyaan.", "Sebuah *music video* pendek."])("a chapter that discusses a video without showing it fails: %s", (line) => {
    expect(embedProblems("a.md", chapter(line)).join()).toContain("shows no video");
  });

  test("a reason in a marker lifts the requirement, an empty one does not", () => {
    const line = "Video musik lagu itu sederhana.";
    expect(embedProblems("a.md", chapter(line, "<!-- tanpa-video: sudah dihapus pemiliknya -->"))).toEqual([]);
    expect(embedProblems("a.md", chapter(line, "<!-- tanpa-video: -->"))).toHaveLength(1);
  });

  test("a caption may set the title of the work in italics", () => {
    const italic = VIDEO.replace(/<figcaption>/, "<figcaption><em>Hatsukoi no Ehon</em>, ");
    expect(embedProblems("a.md", chapter("Video musik ini pendek.", italic, "Mereka duduk berjauhan."))).toEqual([]);
    const empty = VIDEO.replace(/<figcaption>.*<\/figcaption>/, "<figcaption><em></em></figcaption>");
    expect(embedProblems("a.md", chapter("Video musik ini pendek.", empty, "Mereka duduk berjauhan.")).join()).toContain("figcaption");
  });

  test("a chapter without a video is left alone", () => {
    expect(embedProblems("a.md", chapter("Potongan video pendek membuatmu terus menggulir."))).toEqual([]);
    expect(embedProblems("a.md", chapter("Tulis di deskripsi video aplikasi apa yang kamu pakai."))).toEqual([]);
    expect(embedProblems("a.md", chapter("Tegangan sel saraf itu sekitar 70 mV."))).toEqual([]);
    expect(embedProblems("a.md", chapter("Persamaan pertukaran ditulis $MV = PQ$.", "<div>\n$$\nMV = PQ\n$$\n</div>"))).toEqual([]);
  });

  test.each([
    ["no title", VIDEO.replace(/ title="[^"]*"/, ""), "title"],
    ["no caption", VIDEO.replace(/<figcaption>.*<\/figcaption>\n/, ""), "figcaption"],
    ["an empty caption", VIDEO.replace(/<figcaption>.*<\/figcaption>/, "<figcaption></figcaption>"), "figcaption"],
    ["no lazy loading", VIDEO.replace(' loading="lazy"', ""), "lazy"],
    ["no figure", VIDEO.replace('<figure class="dawnbook-video">\n', "").replace("\n</figure>", ""), "dawnbook-video"],
    ["another host", VIDEO.replace("www.youtube-nocookie.com", "player.vimeo.com"), "youtube-nocookie.com"],
    ["a blank line inside", VIDEO.replace("</div>\n", "</div>\n\n"), "blank line"],
  ])("an embed with %s fails", (_, block, word) => {
    expect(embedProblems("a.md", chapter("Video musik ini pendek.", block)).join()).toContain(word);
  });

  test("a video at the very start or end of a chapter fails, because nothing introduces or explains it", () => {
    expect(embedProblems("a.md", chapter(VIDEO, "Teks sesudahnya.")).join()).toContain("before");
    expect(embedProblems("a.md", chapter("Teks sebelumnya.", VIDEO)).join()).toContain("after");
  });
});

test("every book of the library shows the videos it discusses", () => {
  expect(runEmbedGate(path.resolve(import.meta.dir, "../../books"))).toEqual({ ok: true, problems: [] });
});
