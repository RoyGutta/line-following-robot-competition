/** The moment a form closes when `lastDay` (like "2027-01-01") is its last full day in New York, and how to say it. */
export function closesAfter(lastDay: string): { closes: string; closesText: string } {
  const noon = new Date(`${lastDay}T12:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(lastDay) || Number.isNaN(noon.getTime()) || noon.toISOString().slice(0, 10) !== lastDay)
    throw new Error(`"${lastDay}" is not a real day. Write it like 2027-01-01.`);
  // Midnight in New York is 4 or 5 hours after midnight UTC, depending on daylight saving time.
  const nextDay = Date.parse(`${lastDay}T00:00:00Z`) + 24 * 3600_000;
  const hour = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", hourCycle: "h23" });
  const midnight = [4, 5].map((h) => nextDay + h * 3600_000).find((t) => Number(hour.format(t)) === 0)!;
  const day = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric" }).format(noon);
  return { closes: new Date(midnight).toISOString(), closesText: `${day} at 11:59 PM` };
}
