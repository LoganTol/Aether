import { useId } from "react";
import { MapPin } from "lucide-react";
import { Input } from "@/components/ui/input";

/** Manual venue entry: no external map or geocoding service, so nothing is billed. */
export default function PlayLocationField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const id = useId();
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="flex items-center gap-2 text-sm font-medium">
        <MapPin size={15} className="text-primary" />
        Location
      </label>
      <Input
        id={id}
        placeholder="Venue, street, city"
        value={value}
        maxLength={200}
        className="h-11"
        onChange={e => onChange(e.target.value)}
      />
      <p className="text-xs text-muted-foreground">Include the venue name and full address so everyone knows where to meet.</p>
    </div>
  );
}
