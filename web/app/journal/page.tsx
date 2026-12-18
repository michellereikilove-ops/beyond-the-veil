import { redirect } from "next/navigation";

/** The journal now lives on Reflect (Kat, 2026-12-18); old links land there. */
export default function JournalPage() {
  redirect("/reflect#past");
}
