// opentype.js 1.3.4 ships no types; this covers only the members scripts/og and scripts/covers use.
declare module "opentype.js" {
  namespace opentype {
    interface Path {
      commands: object[];
      toPathData(decimalPlaces?: number): string;
      getBoundingBox(): { x1: number; y1: number; x2: number; y2: number };
    }
    interface Glyph {
      index: number;
      advanceWidth?: number;
      getPath(x: number, y: number, fontSize: number): Path;
    }
    interface Font {
      unitsPerEm: number;
      stringToGlyphs(text: string): Glyph[];
      getKerningValue(left: Glyph, right: Glyph): number;
      charToGlyph(char: string): Glyph;
      getAdvanceWidth(text: string, fontSize?: number, options?: object): number;
    }
    function parse(buffer: ArrayBuffer, opt?: object): Font;
  }
  export default opentype;
}
