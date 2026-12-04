// Williamsburg places used by the demo seed. Public places use their real names; businesses use
// descriptive names (no real brands). Coordinates are approximate but on the right block.

export type PlaceKind =
  | "field" // open grass / turf for ball games
  | "track" // running track
  | "dog_run"
  | "lawn" // park lawn / paths for walks, picnics, yoga
  | "waterfront"
  | "bridge"
  | "library"
  | "cafe"
  | "game_cafe"
  | "ceramics_studio"
  | "climbing_gym"
  | "yoga_studio"
  | "bowling"
  | "bar"
  | "kitchen"
  | "bookstore";

export interface Place {
  key: string;
  name: string;
  address: string;
  kind: PlaceKind;
  lat: number;
  lng: number;
}

export const PLACES: Place[] = [
  // Parks & outdoors
  { key: "mccarren-field", name: "McCarren Park Soccer Field", address: "Lorimer St & Driggs Ave", kind: "field", lat: 40.7216, lng: -73.9507 },
  { key: "mccarren-track", name: "McCarren Park Track", address: "Bedford Ave & N 12th St", kind: "track", lat: 40.7204, lng: -73.9524 },
  { key: "mccarren-dogrun", name: "McCarren Park Dog Run", address: "Bayard St & Union Ave", kind: "dog_run", lat: 40.7197, lng: -73.9493 },
  { key: "mccarren-lawn", name: "McCarren Park Great Lawn", address: "Driggs Ave & N 12th St", kind: "lawn", lat: 40.7210, lng: -73.9536 },
  { key: "domino-park", name: "Domino Park", address: "15 River St", kind: "waterfront", lat: 40.7143, lng: -73.9677 },
  { key: "mpj-park", name: "Marsha P. Johnson State Park", address: "90 Kent Ave", kind: "waterfront", lat: 40.7219, lng: -73.9621 },
  { key: "grand-ferry", name: "Grand Ferry Park", address: "Grand St & River St", kind: "waterfront", lat: 40.7128, lng: -73.9666 },
  { key: "bushwick-inlet", name: "Bushwick Inlet Park", address: "Kent Ave & N 9th St", kind: "field", lat: 40.7230, lng: -73.9590 },
  { key: "cooper-park", name: "Cooper Park", address: "Sharon St & Olive St", kind: "lawn", lat: 40.7158, lng: -73.9377 },
  { key: "cooper-dogrun", name: "Cooper Park Dog Run", address: "Maspeth Ave & Kingsland Ave", kind: "dog_run", lat: 40.7166, lng: -73.9369 },
  { key: "sternberg-park", name: "Sternberg Park", address: "Leonard St & Montrose Ave", kind: "lawn", lat: 40.7066, lng: -73.9475 },
  { key: "wburg-bridge", name: "Williamsburg Bridge Path (Brooklyn side)", address: "S 5th Pl & Bedford Ave", kind: "bridge", lat: 40.7106, lng: -73.9616 },
  // Public indoor
  { key: "leonard-library", name: "Leonard Library", address: "81 Devoe St", kind: "library", lat: 40.7133, lng: -73.9472 },
  { key: "wburg-library", name: "Williamsburgh Library", address: "240 Division Ave", kind: "library", lat: 40.7059, lng: -73.9566 },
  // Businesses (descriptive names)
  { key: "cafe-bedford", name: "Coffee shop on Bedford & N 7th", address: "Bedford Ave & N 7th St", kind: "cafe", lat: 40.7178, lng: -73.9576 },
  { key: "cafe-wythe", name: "Café on Wythe & N 6th", address: "Wythe Ave & N 6th St", kind: "cafe", lat: 40.7210, lng: -73.9594 },
  { key: "cafe-grand", name: "Corner café on Grand & Havemeyer", address: "Grand St & Havemeyer St", kind: "cafe", lat: 40.7128, lng: -73.9553 },
  { key: "games-grand", name: "Board game café on Grand St", address: "Grand St & Roebling St", kind: "game_cafe", lat: 40.7125, lng: -73.9583 },
  { key: "ceramics-n10", name: "Ceramics studio on N 10th", address: "N 10th St & Berry St", kind: "ceramics_studio", lat: 40.7208, lng: -73.9565 },
  { key: "climb-metro", name: "Bouldering gym off Metropolitan Ave", address: "Metropolitan Ave & Union Ave", kind: "climbing_gym", lat: 40.7141, lng: -73.9514 },
  { key: "yoga-driggs", name: "Yoga studio on Driggs Ave", address: "Driggs Ave & N 5th St", kind: "yoga_studio", lat: 40.7166, lng: -73.9561 },
  { key: "bowling-wythe", name: "Bowling alley on Wythe Ave", address: "Wythe Ave & N 11th St", kind: "bowling", lat: 40.7219, lng: -73.9573 },
  { key: "bar-bedford", name: "Bar on Bedford Ave (back room)", address: "Bedford Ave & S 1st St", kind: "bar", lat: 40.7135, lng: -73.9621 },
  { key: "bar-berry", name: "Pub on Berry St", address: "Berry St & N 4th St", kind: "bar", lat: 40.7172, lng: -73.9613 },
  { key: "kitchen-havemeyer", name: "Community kitchen on Havemeyer St", address: "Havemeyer St & S 2nd St", kind: "kitchen", lat: 40.7112, lng: -73.9576 },
  { key: "books-bedford", name: "Bookstore on Bedford Ave", address: "Bedford Ave & N 8th St", kind: "bookstore", lat: 40.7187, lng: -73.9569 },
];

export const PLACE_BY_KEY = new Map(PLACES.map((p) => [p.key, p]));

/** Rough Williamsburg bounding box (used by tests and the map). */
export const WILLIAMSBURG_BOUNDS = { south: 40.700, north: 40.727, west: -73.970, east: -73.934 };
