"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Synastry now lives at the bottom of the Chart page (Kat, 2026-12-18). Old links land there. */
export default function SynastryRedirect() {
  const router = useRouter();
  useEffect(() => {
    const person = new URLSearchParams(window.location.search).get("person");
    router.replace(person ? `/chart?person=${encodeURIComponent(person)}` : "/chart#synastry");
  }, [router]);
  return null;
}
