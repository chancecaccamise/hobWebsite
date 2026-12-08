"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import styles from "./PhotoStrip.module.css";

// A horizontally scrolling strip of photos with previous/next arrows and a
// progress rule. Pass the <li> items as children. Touch and trackpad scrolling
// still work; the arrows page through by however many photos fit on screen.
export function PhotoStrip({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  const stripRef = useRef<HTMLUListElement>(null);
  const [state, setState] = useState({ atStart: true, atEnd: false, progress: 0 });

  const update = useCallback(() => {
    const el = stripRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setState({
      atStart: el.scrollLeft <= 2,
      atEnd: el.scrollLeft >= max - 2,
      progress: max > 0 ? el.scrollLeft / max : 1,
    });
  }, []);

  useEffect(() => {
    const el = stripRef.current;
    if (!el) return;
    update();
    el.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [update]);

  const scroll = (direction: 1 | -1) => {
    const el = stripRef.current;
    const first = el?.firstElementChild as HTMLElement | null;
    if (!el || !first) return;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    const card = first.offsetWidth + gap;
    const perView = Math.max(1, Math.floor((el.clientWidth + gap) / card) - 1);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: direction * card * perView, behavior: reduceMotion ? "auto" : "smooth" });
  };

  return (
    <div>
      <ul id={id} ref={stripRef} className={styles.strip} aria-label={label}>
        {children}
      </ul>
      <div className={styles.controls}>
        <div className={styles.track} aria-hidden="true">
          <div className={styles.bar} style={{ transform: `scaleX(${Math.max(state.progress, 0.04)})` }} />
        </div>
        <button
          type="button"
          className={styles.arrow}
          onClick={() => scroll(-1)}
          disabled={state.atStart}
          aria-controls={id}
          aria-label="Previous photos"
        >
          <ArrowIcon flip />
        </button>
        <button
          type="button"
          className={styles.arrow}
          onClick={() => scroll(1)}
          disabled={state.atEnd}
          aria-controls={id}
          aria-label="Next photos"
        >
          <ArrowIcon />
        </button>
      </div>
    </div>
  );
}

function ArrowIcon({ flip }: { flip?: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={flip ? { transform: "scaleX(-1)" } : undefined}
    >
      <path d="M4 12h16M14 6l6 6-6 6" />
    </svg>
  );
}
