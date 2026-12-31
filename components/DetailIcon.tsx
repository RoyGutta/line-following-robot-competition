import type { DetailIcon as Name } from "@/content/event.ts";

const PATHS: Record<Name, string> = {
  date: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5",
  deadline: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.5 2",
  place: "M12 21c4-5 7-8.2 7-11.5A7 7 0 0 0 5 9.5C5 12.8 8 16 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  people: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6M16 4.5a3.5 3.5 0 0 1 0 6.3M18 14.5c2 .8 3.2 2.6 3.5 5.5",
  team: "M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 19c.4-3.4 2.6-5.2 6-5.2s5.6 1.8 6 5.2M5 11.5a2 2 0 1 0 0-4M19 11.5a2 2 0 1 1 0-4M1.8 17c.2-1.7 1-2.8 2.4-3.3M22.2 17c-.2-1.7-1-2.8-2.4-3.3",
  robot: "M5 9h14v9H5zM9 13h.01M15 13h.01M12 9V5M10 4h4M2.5 12v4M21.5 12v4M8 18v2.5M16 18v2.5",
  rules: "M6 3h12v18H6zM9.5 8h5M9.5 12h5M9.5 16h3",
  fee: "M3 7h18v10H3zM12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM6.5 12h.01M17.5 12h.01",
  bring: "M4 8h16v12H4zM9 8V5h6v3M4 13h16M12 11.5v3",
  contact: "M3 6h18v12H3zM3.5 6.5 12 13l8.5-6.5",
  auto: "M20 12a8 8 0 1 1-2.6-5.9M20 3.5V8h-4.5M10 9l5 3-5 3z",
  sensor: "M3 9h18v5H3zM7 11.5h.01M12 11.5h.01M17 11.5h.01M7 17v2.5M12 17v2.5M17 17v2.5",
  battery: "M3 8h15v8H3zM21 11v2M8.5 10v4M12.5 10v4M4 21 20 3",
  track: "M5 3v18M19 3v18M12 3v4M12 10v4M12 17v4",
  size: "M3 8h18v8H3zM7 8v3M11 8v4M15 8v3",
  tools: "M14.5 6.5a4 4 0 0 1 5-3l-2.6 2.6 1 2 2 1 .1-.1M14.7 9.3 5 19l-1.5-1.5 9.7-9.7",
  award: "M12 14a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM8.5 13 7 21l5-2.5L17 21l-1.5-8",
};

export function DetailIcon({ name }: { name: Name }) {
  return (
    <svg className="detail-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
