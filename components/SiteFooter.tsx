import { EVENT_NAME, LAST_UPDATED, ORGANIZERS } from "@/content/event.ts";
import { Logo } from "./Logo.tsx";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <ul className="footer-logos">
        {[ORGANIZERS.fsla, ORGANIZERS.chantilly, ORGANIZERS.arduino].map((o) => (
          <li key={o.id}><Logo organizer={o} size={104} decorative /><span>{o.name}</span></li>
        ))}
      </ul>
      <div className="footer-base">
        <p>{EVENT_NAME}</p>
        <p>Last updated {LAST_UPDATED}</p>
      </div>
    </footer>
  );
}
