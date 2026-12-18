"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Adding a person now opens in place at the bottom of the Chart page (Kat, 2026-12-18). */
export default function AddPersonRedirect() {
  const router = useRouter();
  useEffect(() => { router.replace("/chart?add=1"); }, [router]);
  return null;
}
