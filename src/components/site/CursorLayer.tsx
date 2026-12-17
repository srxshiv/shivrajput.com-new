"use client";

import { useCursorFx } from "@/lib/cursor-fx";
import { FluidCursor } from "./FluidCursor";
import { WaveCursor } from "./WaveCursor";

/**
 * The background's one moving thing, as the visitor chose it in the theme
 * menu: ink or water. Nothing is drawn until the choice is known on the
 * client, so the page never starts one and swaps to the other.
 */
export function CursorLayer() {
  const fx = useCursorFx();
  if (fx === "waves") return <WaveCursor />;
  if (fx === "ink") return <FluidCursor />;
  return null;
}
