"use client";

import { useEffect } from "react";
import { markViewed } from "@/app/actions";

/** Runs only in a real browser, so WhatsApp/Slack link previews don't count as views. */
export function ViewPing({ slug }: { slug: string }) {
  useEffect(() => {
    markViewed(slug);
  }, [slug]);
  return null;
}
