import { describe, expect, it } from "vitest";
import { venueFieldValue, venueOptions } from "@/lib/venue-search";

const result = (over: Record<string, unknown> = {}) => ({
  place_id: 360495352,
  name: "Flushing Meadows-Corona Park",
  display_name: "Flushing Meadows-Corona Park, Queens County, New York, United States",
  addresstype: "park",
  ...over,
});

describe("venue search results", () => {
  it("keeps results that carry a venue name and a full address", () => {
    expect(venueOptions([result()])).toEqual([
      { id: "360495352", name: "Flushing Meadows-Corona Park", address: "Flushing Meadows-Corona Park, Queens County, New York, United States" },
    ]);
  });

  it("falls back to the place type when a result has no name", () => {
    expect(venueOptions([result({ name: "" })])[0].name).toBe("park");
  });

  it("drops results without a full address, without a usable title, or that are not objects", () => {
    expect(venueOptions([result({ display_name: "  " }), result({ name: "", addresstype: "" }), null, "x", result({ place_id: "nope" })])).toEqual([]);
  });

  it("shows at most five suggestions and ignores a payload that is not a list", () => {
    const six = Array.from({ length: 6 }, (_, i) => result({ place_id: i }));
    expect(venueOptions(six)).toHaveLength(5);
    expect(venueOptions(undefined)).toEqual([]);
    expect(venueOptions({ features: [] })).toEqual([]);
  });

  it("keeps the full address once when it already starts with the venue name", () => {
    expect(
      venueFieldValue({
        id: "360495352",
        name: "Flushing Meadows-Corona Park",
        address: "Flushing Meadows-Corona Park, Queens County, New York, United States",
      }),
    ).toBe("Flushing Meadows-Corona Park, Queens County, New York, United States");
  });

  it("adds the venue name in front of an address that does not mention it", () => {
    expect(
      venueFieldValue({
        id: "1",
        name: "Riverside Tennis Courts",
        address: "Riverside Drive, New York, NY 10025, United States",
      }),
    ).toBe("Riverside Tennis Courts · Riverside Drive, New York, NY 10025, United States");
  });

  it("refuses a location that would not fit the 200-character limit", () => {
    expect(venueFieldValue({ id: "1", name: "Court", address: "A".repeat(200) })).toBeNull();
  });
});
