import { redirect } from "next/navigation";

/** The sky card lives at the end of Reflect now (Kat, 2026-12-18). */
export default function SkyCardPage() {
  redirect("/reflect#sky");
}
