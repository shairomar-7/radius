// Visual identity per category (used instead of photos so nothing ever shows a broken image).
import type { Category } from "../seed/templates";
import { CATEGORIES } from "../seed/templates";

export interface CategoryStyle {
  hue: number; // HSL hue for tints
  emoji: string; // big glyph on covers/thumbnails
}

export const CATEGORY_STYLE: Record<Category, CategoryStyle> = {
  Sports: { hue: 145, emoji: "⚽" },
  Outdoors: { hue: 95, emoji: "🌿" },
  Fitness: { hue: 15, emoji: "🏃" },
  "Food & Drink": { hue: 30, emoji: "🍜" },
  "Arts & Crafts": { hue: 330, emoji: "🎨" },
  Games: { hue: 250, emoji: "♟️" },
  "Books & Learning": { hue: 200, emoji: "📚" },
  Pets: { hue: 45, emoji: "🐕" },
};

export function categoryStyle(category: string): CategoryStyle {
  return CATEGORY_STYLE[category as Category] ?? { hue: 150, emoji: "✨" };
}

export { CATEGORIES };
