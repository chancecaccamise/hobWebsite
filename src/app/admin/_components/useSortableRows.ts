"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";

type Drag = { from: number; to: number; offset: number; height: number };

const START_AFTER = 4; // px, so a plain click on a row isn't a drag
const EDGE = 80; // px from the top or bottom of the window where it scrolls
const INTERACTIVE = "a, button, select, input, textarea, label";

/**
 * Sorting a vertical list by dragging, with a mouse, finger or pen. The row
 * follows the pointer and the others make room. Spread `rowProps(i)` on each
 * row (they have to be siblings) and `handleProps(i)` on a button inside it.
 * The button can be dragged on any device and moves the row with the arrow
 * keys; with a mouse, the empty parts of the row work too.
 */
export function useSortableRows(count: number, onMove: (from: number, to: number) => void) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const session = useRef<{
    from: number;
    startY: number;
    pointerY: number;
    /** Where the rows were on the page when the drag started. */
    rows: { top: number; height: number }[];
    started: boolean;
  } | null>(null);
  const dragging = drag !== null;

  const update = () => {
    const s = session.current;
    if (!s) return;
    const row = s.rows[s.from];
    const last = s.rows[s.rows.length - 1];
    // Keep the row inside the list.
    const offset = Math.min(
      last.top + last.height - row.top - row.height,
      Math.max(s.rows[0].top - row.top, s.pointerY + window.scrollY - s.startY),
    );
    // It takes the place of every row whose middle it has passed.
    const top = row.top + offset;
    let to = s.from;
    s.rows.forEach((other, i) => {
      const middle = other.top + other.height / 2;
      if (i > s.from && top + row.height > middle) to = Math.max(to, i);
      if (i < s.from && top < middle) to = Math.min(to, i);
    });
    setDrag({ from: s.from, to, offset, height: row.height });
  };

  const stop = () => {
    session.current = null;
    setDrag(null);
  };

  // Escape puts the row back.
  useEffect(() => {
    const cancel = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape" && session.current) stop();
    };
    window.addEventListener("keydown", cancel);
    return () => window.removeEventListener("keydown", cancel);
  }, []);

  // Scroll when the pointer is near the top or bottom of the window.
  useEffect(() => {
    if (!dragging) return;
    let frame = requestAnimationFrame(function tick() {
      const s = session.current;
      if (s) {
        const speed =
          s.pointerY < EDGE ? (s.pointerY - EDGE) / 6 : Math.max(0, s.pointerY - (window.innerHeight - EDGE)) / 6;
        if (speed !== 0) {
          window.scrollBy({ top: speed, behavior: "instant" });
          update();
        }
      }
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [dragging]);

  const rowProps = (index: number) => {
    let shift = 0;
    if (drag) {
      if (index === drag.from) shift = drag.offset;
      else if (index > drag.from && index <= drag.to) shift = -drag.height;
      else if (index < drag.from && index >= drag.to) shift = drag.height;
    }
    return {
      "data-sorting": drag ? (index === drag.from ? "dragged" : "other") : undefined,
      style: (shift ? { transform: `translateY(${shift}px)` } : undefined) as CSSProperties | undefined,
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        const target = event.target as HTMLElement;
        const onHandle = target.closest("[data-sort-handle]") !== null;
        if (event.button !== 0 || session.current) return;
        if (!onHandle && (event.pointerType !== "mouse" || target.closest(INTERACTIVE))) return;
        const row = event.currentTarget;
        row.setPointerCapture(event.pointerId);
        session.current = {
          from: index,
          startY: event.clientY + window.scrollY,
          pointerY: event.clientY,
          rows: [...row.parentElement!.children].slice(0, count).map((el) => {
            const rect = el.getBoundingClientRect();
            return { top: rect.top + window.scrollY, height: rect.height };
          }),
          started: false,
        };
      },
      onPointerMove: (event: PointerEvent<HTMLElement>) => {
        const s = session.current;
        if (!s || s.from !== index) return;
        s.pointerY = event.clientY;
        if (!s.started && Math.abs(event.clientY + window.scrollY - s.startY) < START_AFTER) return;
        s.started = true;
        update();
      },
      onPointerUp: () => {
        const moved = session.current?.started && drag && drag.to !== drag.from ? drag : null;
        stop();
        if (moved) onMove(moved.from, moved.to);
      },
      onPointerCancel: stop,
    };
  };

  const handleProps = (index: number) => ({
    type: "button" as const,
    "data-sort-handle": true,
    onKeyDown: (event: KeyboardEvent) => {
      const to = event.key === "ArrowUp" ? index - 1 : event.key === "ArrowDown" ? index + 1 : null;
      if (to === null) return;
      event.preventDefault();
      if (to >= 0 && to < count) onMove(index, to);
    },
  });

  return { rowProps, handleProps };
}
