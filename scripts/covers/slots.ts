/**
 * Text slots of a front cover. The source SVG keeps its title, subtitle and author
 * as real text, so checks can read them; the build draws them as outlines, so
 * the picture needs no installed font.
 */
import type opentype from "opentype.js";
import { loadCoverFont } from "./fonts";

export const SLOT_ROLES = ["title", "subtitle", "author"] as const;
export type SlotRole = (typeof SLOT_ROLES)[number];

export interface Slot {
  role: SlotRole;
  font: string;
  /** The text as written, before data-case. */
  text: string;
  x: number;
  y: number;
  size: number;
  fill: string;
  anchor: "start" | "middle" | "end";
  letterSpacing: number;
  upper: boolean;
  rotate: { angle: number; cx: number; cy: number } | null;
  stroke: string | null;
  strokeWidth: number;
  /** A copy of the letters drawn below them, for carved or printed lettering. */
  shadow: { dx: number; dy: number; fill: string } | null;
}

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface OutlinedSlot extends Slot {
  box: Box;
  /** The slot's own SVG path element, without its shadow. */
  path: string;
  /** The shadow's path element, or "" without a shadow. */
  shadowPath: string;
}

const ATTRIBUTES = new Set([
  "data-slot", "data-font", "data-case", "x", "y", "font-size", "fill", "text-anchor", "letter-spacing", "transform", "stroke", "stroke-width", "data-shadow",
]);
const HEX = /^#[0-9a-f]{6}$/i;
const NUM = "(-?\\d+(?:\\.\\d+)?)";
const ROTATE = new RegExp("^rotate\\(" + NUM + "(?:[ ,]+" + NUM + "[ ,]+" + NUM + ")?\\)$");
const SHADOW = new RegExp("^" + NUM + " " + NUM + " (#[0-9a-f]{6})$", "i");
const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", "#39": "'" };

const decode = (s: string) => s.replace(/&(amp|lt|gt|quot|apos|#39);/g, (_, name: string) => ENTITIES[name]);
const withoutComments = (svg: string) => svg.replace(/<!--[\s\S]*?-->/g, "");

function parseSlot(attributes: string, content: string): Slot {
  const at = Object.fromEntries([...attributes.matchAll(/([\w:-]+)\s*=\s*"([^"]*)"/g)].map((m) => [m[1], m[2]]));
  const text = decode(content).trim();
  const fail = (message: string): never => {
    throw new Error('text slot "' + text + '": ' + message);
  };
  const number = (name: string, fallback?: number): number => {
    if (at[name] === undefined && fallback !== undefined) return fallback;
    const value = Number(at[name]);
    if (at[name] === undefined || at[name].trim() === "" || !Number.isFinite(value)) fail(name + " must be a number");
    return value;
  };

  for (const name of Object.keys(at)) if (!ATTRIBUTES.has(name)) fail('attribute "' + name + '" is not supported');
  if (!SLOT_ROLES.includes(at["data-slot"] as SlotRole)) fail('data-slot "' + at["data-slot"] + '" must be ' + SLOT_ROLES.join(", "));
  if (!text) fail("is empty");
  if (!HEX.test(at.fill ?? "")) fail("fill must be a #rrggbb colour");
  if (at.stroke !== undefined && !HEX.test(at.stroke)) fail("stroke must be a #rrggbb colour");
  if (at["data-case"] !== undefined && at["data-case"] !== "upper") fail('data-case must be "upper"');
  const anchor = at["text-anchor"] ?? "start";
  if (!["start", "middle", "end"].includes(anchor)) fail("text-anchor must be start, middle or end");
  const turn = at.transform === undefined ? null : ROTATE.exec(at.transform.trim());
  if (at.transform !== undefined && !turn) fail('transform "' + at.transform + '" must be rotate(angle) or rotate(angle x y)');

  const shadow = at["data-shadow"] === undefined ? null : SHADOW.exec(at["data-shadow"].trim());
  if (at["data-shadow"] !== undefined && !shadow) fail('data-shadow must be "dx dy #rrggbb"');

  return {
    role: at["data-slot"] as SlotRole,
    font: at["data-font"] ?? fail("needs data-font"),
    text,
    x: number("x"),
    y: number("y"),
    size: number("font-size"),
    fill: at.fill,
    anchor: anchor as Slot["anchor"],
    letterSpacing: number("letter-spacing", 0),
    upper: at["data-case"] === "upper",
    rotate: turn ? { angle: Number(turn[1]), cx: Number(turn[2] ?? 0), cy: Number(turn[3] ?? 0) } : null,
    stroke: at.stroke ?? null,
    strokeWidth: at.stroke === undefined ? 0 : number("stroke-width", 1),
    shadow: shadow ? { dx: Number(shadow[1]), dy: Number(shadow[2]), fill: shadow[3] } : null,
  };
}

/** Walks the elements outside comments and hands every text element to visit with its nesting depth. */
function replaceSlots(svg: string, visit: (slot: Slot) => string): string {
  const source = withoutComments(svg);
  const element = /<text\b([^>]*)>([^<]*)<\/text\s*>|<(\/?)([a-zA-Z][\w:-]*)\b[^>]*?(\/?)>/g;
  let depth = 0;
  return source.replace(element, (whole, attributes?: string, content?: string, closing?: string, name?: string, selfClosing?: string) => {
    if (attributes === undefined) {
      if (name === "text") throw new Error("a text element must hold plain text only, without tspan or other elements");
      if (closing) depth--;
      else if (!selfClosing) depth++;
      return whole;
    }
    const slot = parseSlot(attributes, content ?? "");
    if (depth !== 1) throw new Error('text slot "' + slot.text + '" must sit directly under <svg>, not inside a group');
    return visit(slot);
  });
}

export function parseSlots(svg: string): Slot[] {
  const slots: Slot[] = [];
  replaceSlots(svg, (slot) => {
    slots.push(slot);
    return "";
  });
  return slots;
}

function layout(font: opentype.Font, slot: Slot): { glyphs: { glyph: opentype.Glyph; x: number }[]; width: number } {
  const text = slot.upper ? slot.text.toLocaleUpperCase("id") : slot.text;
  const missing = [...text].filter((ch) => !/\s/.test(ch) && font.charToGlyph(ch).index === 0);
  if (missing.length > 0) throw new Error('text slot "' + slot.text + '": ' + slot.font + " cannot draw " + [...new Set(missing)].join(" "));
  const scale = slot.size / font.unitsPerEm;
  const glyphs = font.stringToGlyphs(text);
  let x = 0;
  const placed = glyphs.map((glyph, i) => {
    const at = { glyph, x };
    x += (glyph.advanceWidth ?? 0) * scale + slot.letterSpacing;
    if (glyphs[i + 1]) x += font.getKerningValue(glyph, glyphs[i + 1]) * scale;
    return at;
  });
  return { glyphs: placed, width: x - slot.letterSpacing };
}

function rotated(box: Box, turn: Slot["rotate"]): Box {
  if (!turn) return box;
  const rad = (turn.angle * Math.PI) / 180;
  const corners = [[box.left, box.top], [box.right, box.top], [box.left, box.bottom], [box.right, box.bottom]].map(([x, y]) => [
    turn.cx + (x - turn.cx) * Math.cos(rad) - (y - turn.cy) * Math.sin(rad),
    turn.cy + (x - turn.cx) * Math.sin(rad) + (y - turn.cy) * Math.cos(rad),
  ]);
  const xs = corners.map((c) => c[0]);
  const ys = corners.map((c) => c[1]);
  return { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) };
}

function outline(slot: Slot): OutlinedSlot {
  const { glyphs, width } = layout(loadCoverFont(slot.font), slot);
  const start = slot.x - (slot.anchor === "middle" ? width / 2 : slot.anchor === "end" ? width : 0);
  const box: Box = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  let data = "";
  for (const { glyph, x } of glyphs) {
    const drawn = glyph.getPath(start + x, slot.y, slot.size);
    if (drawn.commands.length === 0) continue;
    data += drawn.toPathData(1);
    const b = drawn.getBoundingBox();
    box.left = Math.min(box.left, b.x1);
    box.top = Math.min(box.top, b.y1);
    box.right = Math.max(box.right, b.x2);
    box.bottom = Math.max(box.bottom, b.y2);
  }
  const half = slot.strokeWidth / 2;
  const grown = { left: box.left - half, top: box.top - half, right: box.right + half, bottom: box.bottom + half };
  const turn = slot.rotate ? ' transform="rotate(' + [slot.rotate.angle, slot.rotate.cx, slot.rotate.cy].join(" ") + ')"' : "";
  const edge = slot.stroke ? ' stroke="' + slot.stroke + '" stroke-width="' + slot.strokeWidth + '" stroke-linejoin="round" paint-order="stroke"' : "";
  return { ...slot, box: rotated(grown, slot.rotate), shadowPath: "", path: '<path d="' + data + '" fill="' + slot.fill + '"' + edge + turn + "/>" };
}

/** The cover with every slot drawn as a path; throws on a slot that would not draw as written. */
export function outlineSlots(svg: string): { svg: string; slots: OutlinedSlot[] } {
  const slots: OutlinedSlot[] = [];
  const drawn = replaceSlots(svg, (slot) => {
    const done = outline(slot);
    slots.push(done);
    if (!slot.shadow) return done.path;
    const { dx, dy, fill } = slot.shadow;
    const below = outline({ ...slot, x: slot.x + dx, y: slot.y + dy, fill, stroke: null, strokeWidth: 0 });
    done.shadowPath = below.path;
    done.box = {
      left: Math.min(done.box.left, below.box.left),
      top: Math.min(done.box.top, below.box.top),
      right: Math.max(done.box.right, below.box.right),
      bottom: Math.max(done.box.bottom, below.box.bottom),
    };
    return below.path + done.path;
  });
  return { svg: drawn, slots };
}
