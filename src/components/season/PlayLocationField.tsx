import { useEffect, useId, useRef, useState } from "react";
import { CheckCircle2, Loader2, MapPin, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { searchVenues, venueFieldValue, type VenueOption } from "@/lib/venue-search";

const MIN_GAP_MS = 1200; // OpenStreetMap's free service allows at most one request per second.

/**
 * Venue entry backed by free OpenStreetMap search. Requests happen only on a deliberate
 * action (Search button or Enter), never per keystroke, so the free service stays within
 * its usage policy. Players can always type the venue and full address themselves.
 */
export default function PlayLocationField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [places, setPlaces] = useState<VenueOption[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [verified, setVerified] = useState(false);
  const [active, setActive] = useState(-1);
  const version = useRef(0);
  const lastRequest = useRef(0);
  const cache = useRef(new Map<string, VenueOption[]>());
  const wrap = useRef<HTMLDivElement>(null);

  // Close the suggestion list on a click outside the field. Focus-based closing is unreliable
  // inside a modal, which can move focus back to its own container.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const search = async () => {
    const query = value.trim();
    if (query.length < 2) {
      setError("Enter a venue, city or address.");
      return;
    }
    const current = ++version.current;
    const key = query.toLowerCase();
    setBusy(true);
    setError("");
    setVerified(false);
    setOpen(true);
    try {
      const cached = cache.current.get(key);
      if (cached) {
        setPlaces(cached);
        setActive(-1);
        return;
      }
      const wait = MIN_GAP_MS - (Date.now() - lastRequest.current);
      if (wait > 0) await new Promise(resolve => setTimeout(resolve, wait));
      if (current !== version.current) return;
      lastRequest.current = Date.now();
      const next = await searchVenues(query);
      if (current !== version.current) return;
      cache.current.set(key, next);
      setPlaces(next);
      setActive(-1);
      if (!next.length) setError("No matching venue found. You can still enter the full address manually.");
    } catch (e) {
      if (current === version.current) {
        setPlaces([]);
        setError(e instanceof Error ? e.message : "Location search could not be completed.");
      }
    } finally {
      if (current === version.current) setBusy(false);
    }
  };

  const select = (place: VenueOption) => {
    const next = venueFieldValue(place);
    if (!next) {
      setError("This address is too long. Enter a shorter venue name with its full address.");
      return;
    }
    ++version.current;
    onChange(next);
    setVerified(true);
    setPlaces([]);
    setOpen(false);
    setError("");
  };

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="flex items-center gap-2 text-sm font-medium">
        <MapPin size={15} className="text-primary" />
        Location
      </label>
      <div className="relative" ref={wrap}>
        <Input
          id={id}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open && places.length > 0}
          aria-controls={`${id}-places`}
          aria-activedescendant={active >= 0 ? `${id}-place-${active}` : undefined}
          placeholder="Venue, street, city"
          value={value}
          maxLength={200}
          className="h-11 pr-20"
          onChange={e => {
            ++version.current;
            onChange(e.target.value);
            setVerified(false);
            setError("");
            setPlaces([]);
            setActive(-1);
          }}
          onKeyDown={e => {
            if (e.key === "ArrowDown" && places.length) {
              e.preventDefault();
              setActive(a => (a + 1) % places.length);
            }
            if (e.key === "ArrowUp" && places.length) {
              e.preventDefault();
              setActive(a => (a - 1 + places.length) % places.length);
            }
            if (e.key === "Escape") {
              setOpen(false);
              ++version.current;
            }
            if (e.key === "Enter") {
              e.preventDefault();
              const place = places[active];
              if (place) select(place);
              else void search();
            }
          }}
        />
        <div className="absolute right-1 top-1 flex items-center">
          {value && (
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-8"
              aria-label="Clear Location"
              title="Clear Location"
              onClick={() => {
                ++version.current;
                onChange("");
                setPlaces([]);
                setVerified(false);
                setError("");
              }}
            >
              <X size={14} />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-8"
            disabled={busy || value.trim().length < 2}
            aria-label="Search Locations"
            title="Search Locations"
            onClick={() => void search()}
          >
            {busy ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
          </Button>
        </div>
        {open && places.length > 0 && (
          <div
            id={`${id}-places`}
            role="listbox"
            aria-label="Locations"
            className="absolute z-50 mt-1 max-h-72 w-full overflow-y-auto rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-md"
          >
            {places.map((place, i) => (
              <Button
                key={place.id}
                id={`${id}-place-${i}`}
                role="option"
                aria-selected={active === i}
                variant="ghost"
                className={`h-auto w-full justify-start gap-3 whitespace-normal px-3 py-3 text-left ${active === i ? "bg-accent" : ""}`}
                onMouseDown={e => e.preventDefault()}
                onClick={() => select(place)}
              >
                <MapPin size={15} className="shrink-0 text-primary" />
                <span className="min-w-0 break-words">
                  <span className="block text-sm font-medium normal-case">{place.name}</span>
                  <span className="mt-1 block text-xs font-normal text-muted-foreground normal-case">{place.address}</span>
                </span>
              </Button>
            ))}
            <div className="border-t border-border px-3 py-2 text-right text-xs text-muted-foreground">
              Data © OpenStreetMap contributors
            </div>
          </div>
        )}
      </div>
      {verified && (
        <p className="flex items-center gap-1.5 text-xs text-primary">
          <CheckCircle2 size={13} />
          Full Address Selected
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        Include the venue name and full address so everyone knows where to meet. Search data © OpenStreetMap contributors.
      </p>
    </div>
  );
}
