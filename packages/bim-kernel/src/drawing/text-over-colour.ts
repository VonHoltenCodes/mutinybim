import { paperTextWidth } from "../annotation/annotations";
import { pointInPolygon } from "./polygon-clip";
import type { Vec2 } from "../types";
import type { Primitive } from "./sheet";

/** The text among `prims[0..end)` that `colours` would paint over and that still shows. */
export function textUnderColour(prims: readonly Primitive[], end: number, colours: readonly Primitive[]): Set<Primitive> {
  const covered = new Set<Primitive>();
  const over = (fills: readonly Primitive[], from: number, to: number, at: Vec2, colour: boolean) => {
    for (let i = from; i < to; i++) {
      const q = fills[i]!;
      if (q.kind === "fill" && (colour ? q.color !== undefined : q.grey === 1) && pointInPolygon(at, q.points)) return true;
    }
    return false;
  };
  if (!colours.some((q) => q.kind === "fill" && q.color !== undefined)) return covered;
  for (let i = 0; i < end; i++) {
    const t = prims[i]!;
    if (t.kind !== "text") continue;
    const shift = t.anchor === "start" ? 0.5 : t.anchor === "end" ? -0.5 : 0;
    const middle = { x: t.at.x + shift * paperTextWidth(t.text, t.size), y: t.vAlign === "middle" ? t.at.y : t.at.y - t.size / 2 };
    if (over(colours, 0, colours.length, middle, true) && !over(prims, i + 1, end, middle, false)) covered.add(t);
  }
  return covered;
}

/**
 * For a view graphics row that colours what is already drawn: call it after painting
 * `prims[from..]`, and text those colours cover moves on top of them.
 */
export function liftTextOverColour(prims: Primitive[], from: number): void {
  const covered = textUnderColour(prims, from, prims.slice(from));
  if (covered.size === 0) return;
  const rest = prims.filter((q) => !covered.has(q));
  prims.length = 0;
  for (const q of rest) prims.push(q);
  for (const q of covered) prims.push(q);
}
