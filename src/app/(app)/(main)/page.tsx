import { redirect } from "next/navigation";

// Discover arrives in Step 2. Until then, home goes to your profile.
export default function Home() {
  redirect("/profile");
}
