import type { Organizer } from "@/content/event.ts";

/** Always the original file, never stretched. The uploaded logos were made for white, so each sits on its own white badge. */
export function Logo({ organizer, size, decorative = false }: { organizer: Organizer; size: number; decorative?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="logo" data-round={organizer.round || undefined} src={organizer.logo} width={size} height={size} alt={decorative ? "" : `${organizer.name} logo`} />
  );
}
