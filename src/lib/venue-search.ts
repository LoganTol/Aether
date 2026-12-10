import { venueAddress } from "@/lib/match-scheduling";

export type VenueOption = { id: string; name: string; address: string };

const NOMINATIM = "https://nominatim.openstreetmap.org/search";

/** Maps OpenStreetMap search results to venue suggestions carrying a full address. */
export function venueOptions(raw: unknown): VenueOption[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .flatMap((item): VenueOption[] => {
      if (!item || typeof item !== "object") return [];
      const { place_id, name, display_name, addresstype } = item as Record<string, unknown>;
      if (typeof place_id !== "number") return [];
      if (typeof display_name !== "string" || !display_name.trim()) return [];
      const title = typeof name === "string" && name.trim() ? name.trim() : typeof addresstype === "string" ? addresstype.trim() : "";
      if (!title) return [];
      return [{ id: String(place_id), name: title, address: display_name.trim() }];
    })
    .slice(0, 5);
}

/** Searches free OpenStreetMap data straight from the browser: no key, no billing, no account. */
export async function searchVenues(query: string): Promise<VenueOption[]> {
  const search = new URLSearchParams({
    q: query,
    format: "jsonv2",
    addressdetails: "1",
    limit: "5",
    "accept-language": "en",
  });
  const response = await fetch(`${NOMINATIM}?${search}`, { headers: { Accept: "application/json" } });
  if (!response.ok) {
    throw new Error("Location search could not be completed. You can still enter the full address manually.");
  }
  return venueOptions(await response.json());
}

/** Builds the stored location text, or null when it would not fit the 200-character limit. */
export function venueFieldValue(place: VenueOption): string | null {
  const value = venueAddress(place.name, place.address);
  return value.length > 200 ? null : value;
}
