import { ThemeMenu } from "@/components/theme";
import { PaletteButton } from "./PaletteButton";

/**
 * Two small buttons on desktop, stacked above Dobby in the lower right: the
 * command palette and the theme menu (dark or light, and whether the cursor
 * leaves ink or water). Kept out of the navigation so it holds only places
 * to go, and out of the left margin, where the page's own content starts.
 * On phones the theme lives in the menu and both are in the footer.
 */
export function Utilities() {
  return (
    <div className="tone-paper fixed bottom-[calc(1.5rem+48px+12px+env(safe-area-inset-bottom))] right-[calc(1.5rem+4px+env(safe-area-inset-right))] z-40 hidden flex-col gap-2 bg-transparent! lg:flex">
      <PaletteButton />
      <ThemeMenu />
    </div>
  );
}
