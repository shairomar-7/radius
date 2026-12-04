/** Median point of the pins. */
export function mapCenter(items: { lat: number; lng: number }[]): { lat: number; lng: number } {
  const med = (xs: number[]) => {
    const v = [...xs].sort((a, b) => a - b);
    const m = Math.floor(v.length / 2);
    return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
  };
  return { lat: med(items.map((i) => i.lat)), lng: med(items.map((i) => i.lng)) };
}
