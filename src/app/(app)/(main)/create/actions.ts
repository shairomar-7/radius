"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/auth/session";
import { validateNewActivity, type FieldErrors } from "@/lib/app/create-shape";
import { insertActivity } from "@/lib/app/create";

export interface CreateState {
  errors?: FieldErrors;
  formError?: string;
}

export async function createAction(_prev: CreateState | undefined, form: FormData): Promise<CreateState> {
  const user = await currentUser();
  if (!user) redirect("/login");
  const get = (k: string) => String(form.get(k) ?? "");
  const r = validateNewActivity({
    title: get("title"),
    category: get("category"),
    description: get("description"),
    date: get("date"),
    time: get("time"),
    durationMin: get("durationMin"),
    capacity: get("capacity"),
    joinMode: get("joinMode"),
    weekly: get("weekly"),
    placeKey: get("placeKey"),
    customName: get("customName"),
    customAddress: get("customAddress"),
    customLat: get("customLat"),
    customLng: get("customLng"),
  });
  if (!r.ok) return { errors: r.errors };
  let id: string;
  try {
    id = await insertActivity(user.id, r.value); // host = the logged-in user, always
  } catch (e) {
    console.error("create failed", e);
    return { formError: "Couldn’t publish right now. Please try again." };
  }
  revalidatePath("/");
  revalidatePath("/activities");
  redirect(`/create/done/${id}`);
}
