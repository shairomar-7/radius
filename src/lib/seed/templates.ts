// Activity templates. `kinds` is the whitelist of places each activity makes sense at —
// this is what keeps "Pickup Soccer" on a field and "Chess Club" in a library or café.

import type { PlaceKind } from "./places";

export type Category =
  | "Sports"
  | "Outdoors"
  | "Fitness"
  | "Food & Drink"
  | "Arts & Crafts"
  | "Games"
  | "Books & Learning"
  | "Pets";

export const CATEGORIES: Category[] = ["Sports", "Outdoors", "Fitness", "Food & Drink", "Arts & Crafts", "Games", "Books & Learning", "Pets"];

export interface Template {
  key: string;
  title: string;
  category: Category;
  kinds: PlaceKind[];
  durationMin: number;
  description: string;
}

export const TEMPLATES: Template[] = [
  // Sports
  { key: "pickup-soccer", title: "Pickup Soccer", category: "Sports", kinds: ["field"], durationMin: 90,
    description: "Friendly 7v7 with mostly the same crew every week. Teams get shuffled so you meet everyone. Bring a light and a dark shirt." },
  { key: "ultimate", title: "Ultimate Frisbee", category: "Sports", kinds: ["field"], durationMin: 90,
    description: "Casual ultimate, all levels. We spend five minutes teaching the rules to anyone new, then play." },
  { key: "kickball", title: "Kickball & Snacks", category: "Sports", kinds: ["field"], durationMin: 90,
    description: "The least serious ball game there is. Snacks after, at the picnic tables." },
  { key: "bowling", title: "Bowling League Night", category: "Sports", kinds: ["bowling"], durationMin: 120,
    description: "Same lanes, same teams, every week. Terrible scores celebrated. Shoe rental at the desk." },
  // Fitness
  { key: "run-club", title: "Sunday Morning Run Club", category: "Fitness", kinds: ["track", "waterfront"], durationMin: 75,
    description: "An easy, chatty 5K at conversation pace. Nobody gets left behind, and we finish with coffee." },
  { key: "sunset-run", title: "Sunset Run", category: "Fitness", kinds: ["waterfront", "bridge"], durationMin: 60,
    description: "Golden-hour 4 miles along the water with skyline views. Two pace groups." },
  { key: "bridge-run", title: "Bridge Run", category: "Fitness", kinds: ["bridge"], durationMin: 60,
    description: "Over the Williamsburg Bridge and back. Hills are optional; high-fives are not." },
  { key: "intervals", title: "Track Intervals", category: "Fitness", kinds: ["track"], durationMin: 60,
    description: "Coached interval session: warm-up lap, 8x400m, cool-down. Every pace welcome." },
  { key: "park-yoga", title: "Morning Yoga in the Park", category: "Fitness", kinds: ["lawn", "waterfront"], durationMin: 60,
    description: "All-levels flow on the grass, then a slow walk for coffee. Bring a mat or a towel." },
  { key: "studio-yoga", title: "Slow Flow Yoga", category: "Fitness", kinds: ["yoga_studio"], durationMin: 60,
    description: "A gentle evening class with the same small group. Mats provided." },
  { key: "bouldering", title: "Bouldering Crew", category: "Fitness", kinds: ["climbing_gym"], durationMin: 120,
    description: "We swap beta, cheer each other on, and grab food after. Beginners welcome; shoes rent at the desk." },
  // Outdoors
  { key: "park-walk", title: "Walk in the Park", category: "Outdoors", kinds: ["lawn", "waterfront"], durationMin: 60,
    description: "A relaxed loop and good conversation. Strollers, slow walkers and talkers welcome." },
  { key: "photo-walk", title: "Sunset Photo Walk", category: "Outdoors", kinds: ["waterfront", "bridge"], durationMin: 90,
    description: "Phones or cameras. We shoot the skyline at golden hour and share our favorites at the end." },
  { key: "picnic", title: "Picnic & Frisbee", category: "Outdoors", kinds: ["lawn", "field"], durationMin: 120,
    description: "Bring something to share and a blanket. We'll have a frisbee and a speaker." },
  // Pets
  { key: "dog-walk", title: "Dog Walk & Coffee", category: "Pets", kinds: ["dog_run", "lawn"], durationMin: 60,
    description: "Meet at the dog run, loop the park, coffee after. Dogless dog lovers welcome." },
  { key: "puppy-social", title: "Puppy Social Hour", category: "Pets", kinds: ["dog_run"], durationMin: 60,
    description: "Off-leash play for pups under a year, and a chance for their humans to compare notes." },
  // Games
  { key: "board-games", title: "Board Game Night", category: "Games", kinds: ["game_cafe", "cafe"], durationMin: 150,
    description: "A standing table. We teach every game, so newcomers are always in." },
  { key: "chess", title: "Chess & Coffee", category: "Games", kinds: ["library", "cafe", "game_cafe", "plaza"], durationMin: 120,
    description: "Casual games and a puzzle of the week. Boards provided; all ratings welcome." },
  { key: "trivia", title: "Trivia Team Regulars", category: "Games", kinds: ["bar"], durationMin: 120,
    description: "Same team, every week. Great at movies, bad at sports. We always need a music person." },
  // Food & Drink
  { key: "supper-club", title: "Neighborhood Supper Club", category: "Food & Drink", kinds: ["kitchen"], durationMin: 150,
    description: "A long table of neighbors. Everyone cooks one part of the meal together." },
  { key: "dumplings", title: "Dumpling Making Night", category: "Food & Drink", kinds: ["kitchen"], durationMin: 120,
    description: "Fold, pleat, steam, eat. Ingredients covered by a small chip-in." },
  { key: "coffee-crawl", title: "Saturday Coffee Crawl", category: "Food & Drink", kinds: ["cafe"], durationMin: 120,
    description: "Three cafés, one morning. We rate the cortados and end at the waterfront." },
  // Arts & Crafts
  { key: "pottery", title: "Pottery Night", category: "Arts & Crafts", kinds: ["ceramics_studio"], durationMin: 150,
    description: "Hand-building with good music. Each session picks up where the last left off." },
  { key: "sketch", title: "Sketch & Sip", category: "Arts & Crafts", kinds: ["cafe", "lawn", "waterfront"], durationMin: 90,
    description: "Bring a sketchbook. We draw for an hour and compare pages over coffee." },
  // Books & Learning
  { key: "book-club", title: "Slow-Read Book Club", category: "Books & Learning", kinds: ["bookstore", "library", "cafe"], durationMin: 90,
    description: "We read a few chapters at a time, so it's easy to keep up and easy to jump in." },
  { key: "language", title: "Spanish–English Exchange", category: "Books & Learning", kinds: ["cafe", "library"], durationMin: 90,
    description: "Half the time in Spanish, half in English. All levels; we pair you up." },
  { key: "writing", title: "Quiet Writing Hour", category: "Books & Learning", kinds: ["library", "cafe"], durationMin: 90,
    description: "Phones down, laptops or notebooks out. 50 minutes of writing, then we share one line each." },
];

export const TEMPLATE_BY_KEY = new Map(TEMPLATES.map((t) => [t.key, t]));
