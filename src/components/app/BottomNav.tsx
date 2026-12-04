"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./ui";

export const NAV_ITEMS = [
  { href: "/", icon: "home", label: "Discover", match: (p: string) => p === "/" || p.startsWith("/activity") },
  { href: "/activities", icon: "calendar", label: "My Activities", match: (p: string) => p.startsWith("/activities") },
  { href: "/create", icon: "plus", label: "Host", match: (p: string) => p.startsWith("/create") },
  { href: "/profile", icon: "user", label: "Profile", match: (p: string) => p.startsWith("/profile") },
];

/** Full-screen flows (activity detail, hosting form) have their own action bar and back button instead of the nav. */
export const hideNavOn = (path: string) => path.startsWith("/activity/") || path.startsWith("/create");

export default function BottomNav() {
  const path = usePathname() ?? "/";
  if (hideNavOn(path)) return null;
  return (
    <nav className="bottom-nav" aria-label="Main">
      {NAV_ITEMS.map((item) => {
        const active = item.match(path);
        return (
          <Link key={item.href} href={item.href} className={`nav-item ${active ? "active" : ""}`} aria-current={active ? "page" : undefined}>
            <Icon name={item.icon} size={21} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
