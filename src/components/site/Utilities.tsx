import { PaletteButton } from "./PaletteButton";

/**
 * A small button on desktop, above Dobby in the lower right: the command
 * palette. (The theme menu lives in the navigation, beside the résumé.)
 */
export function Utilities() {
  return (
    <div className="tone-paper fixed bottom-[calc(1.5rem+48px+12px+env(safe-area-inset-bottom))] right-[calc(1.5rem+4px+env(safe-area-inset-right))] z-40 hidden flex-col gap-2 bg-transparent! lg:flex">
      <PaletteButton />
    </div>
  );
}
