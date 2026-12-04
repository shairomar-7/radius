import BottomNav from "@/components/app/BottomNav";
import { requireUser } from "@/lib/auth/require";

export const dynamic = "force-dynamic";

// Every screen inside (main) needs a logged-in user and gets the bottom nav.
export default async function MainLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await requireUser();
  return (
    <div className="app-shell">
      <div className="phone-frame">
        {children}
        <BottomNav />
      </div>
    </div>
  );
}
