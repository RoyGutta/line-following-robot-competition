/** The robot from above, facing down the page. Used on the tape and in the starting grids. */
export function RobotMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 40 48" aria-hidden="true">
      <rect x="1" y="10" width="8" height="17" rx="2.5" fill="#0b1033" />
      <rect x="31" y="10" width="8" height="17" rx="2.5" fill="#0b1033" />
      <rect x="7" y="2" width="26" height="33" rx="5" fill="#4b2e83" />
      <rect x="12" y="7" width="16" height="17" rx="1.5" fill="#4a5cf0" />
      <rect x="14" y="9.5" width="2" height="11" fill="#0b1033" />
      <circle cx="15" cy="30" r="3.2" fill="#e6e8f7" /><circle cx="25" cy="30" r="3.2" fill="#e6e8f7" />
      <rect x="4" y="39" width="32" height="6" rx="2" fill="#1b2ba0" />
      <g fill="#7fe3ee"><circle cx="8.5" cy="42" r="1.6" /><circle cx="14.2" cy="42" r="1.6" /><circle cx="20" cy="42" r="1.6" /><circle cx="25.8" cy="42" r="1.6" /><circle cx="31.5" cy="42" r="1.6" /></g>
    </svg>
  );
}
