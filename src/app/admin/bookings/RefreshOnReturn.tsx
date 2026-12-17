"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Reloads the page's information when the admin comes back to this tab, e.g.
 * after looking at an invoice, so a payment made meanwhile shows. Anything
 * typed in a form is kept.
 */
export function RefreshOnReturn() {
  const router = useRouter();
  useEffect(() => {
    const onChange = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, [router]);
  return null;
}
