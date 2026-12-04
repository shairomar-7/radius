// Small presentational pieces shared across app screens (Make design system).
import type { ReactNode } from "react";
import { initials } from "@/lib/app/profile-shape";

export function Icon({ name, size = 20, strokeWidth = 1.8 }: { name: string; size?: number; strokeWidth?: number }) {
  const paths: Record<string, ReactNode> = {
    search: (<><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>),
    pin: (<><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>),
    plus: (<><path d="M12 5v14M5 12h14" /></>),
    home: (<><path d="m3 11 9-8 9 8" /><path d="M5 10v10h14V10M9 20v-6h6v6" /></>),
    calendar: (<><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 3v4M16 3v4M3 10h18" /></>),
    users: (<><path d="M16 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 20v-2a4 4 0 0 0-3-3.8M16 3.2a4 4 0 0 1 0 7.6" /></>),
    user: (<><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>),
    arrow: (<><path d="m15 18-6-6 6-6" /></>),
    chevron: (<><path d="m9 18 6-6-6-6" /></>),
    check: (<><path d="m5 12 4 4L19 6" /></>),
    star: (<><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z" /></>),
    logout: (<><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5M21 12H9" /></>),
    host: (<><path d="M12 2l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 14.4 7.2 16.9l.9-5.4L4.2 7.7l5.4-.8Z" /><path d="M8 21h8" /></>),
    repeat: (<><path d="M17 2l4 4-4 4" /><path d="M3 11V9a3 3 0 0 1 3-3h15" /><path d="M7 22l-4-4 4-4" /><path d="M21 13v2a3 3 0 0 1-3 3H3" /></>),
    lock: (<><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>),
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

/** Generated avatar: initials on a soft tint of the user's hue. */
export function Avatar({ name, hue, size = 34, className = "" }: { name: string; hue: number; size?: number; className?: string }) {
  return (
    <span
      className={`gen-avatar ${className}`}
      aria-label={name}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36), background: `hsl(${hue} 42% 86%)`, color: `hsl(${hue} 38% 27%)` }}
    >
      {initials(name)}
    </span>
  );
}

/** Five stars with partial fill, plus an accessible label. */
export function Stars({ value, size = 13 }: { value: number | null; size?: number }) {
  const v = value ?? 0;
  return (
    <span className="stars" role="img" aria-label={value === null ? "No ratings yet" : `${v.toFixed(1)} out of 5`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, v - i));
        return (
          <span key={i} className="star" style={{ width: size, height: size }}>
            <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
              <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z" fill="#e5e1d6" />
            </svg>
            <span className="star-fill" style={{ width: `${fill * 100}%` }}>
              <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
                <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z" fill="#e2a33b" />
              </svg>
            </span>
          </span>
        );
      })}
    </span>
  );
}
