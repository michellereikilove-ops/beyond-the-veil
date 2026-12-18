"use client";

import { useEffect } from "react";
import { runDueAlerts } from "@/lib/alerts";
import type { Tradition } from "@/lib/types";

/** While the app is open, check every ten minutes for alerts that are due. */
export function AlertsRunner() {
  useEffect(() => {
    const tick = () => {
      const t = (localStorage.getItem("bv-tradition") as Tradition) || "western";
      runDueAlerts(t).catch(() => { /* engine offline: try again later */ });
    };
    tick();
    const id = setInterval(tick, 10 * 60 * 1000);
    return () => clearInterval(id);
  }, []);
  return null;
}
