"use client";

import { useEffect, useState } from "react";
import type { Tradition } from "./types";

const KEY = "bv-tradition";

/** Western or Vedic, remembered across screens on this device. */
export function useTradition(): [Tradition, (t: Tradition) => void] {
  const [t, setT] = useState<Tradition>("western");
  useEffect(() => {
    const saved = localStorage.getItem(KEY);
    if (saved === "western" || saved === "vedic") setT(saved);
  }, []);
  return [t, (next) => { setT(next); localStorage.setItem(KEY, next); }];
}
