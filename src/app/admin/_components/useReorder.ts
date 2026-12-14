"use client";

import { useState, type DragEvent } from "react";

export function moveItem<T>(items: T[], from: number, to: number) {
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/**
 * Drag and drop for a list. Spread `dragProps(index)` on each item, and give
 * people without a mouse buttons that call the same `onMove`.
 */
export function useReorder(onMove: (from: number, to: number) => void) {
  const [dragging, setDragging] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const stop = () => {
    setDragging(null);
    setOver(null);
  };

  return (index: number) => ({
    draggable: true,
    "data-dragging": dragging === index || undefined,
    "data-drop": (over === index && dragging !== null && dragging !== index) || undefined,
    onDragStart: (event: DragEvent) => {
      event.dataTransfer.effectAllowed = "move";
      // Firefox only starts a drag that carries data.
      event.dataTransfer.setData("text/plain", "");
      setDragging(index);
    },
    onDragOver: (event: DragEvent) => {
      if (dragging === null) return;
      event.preventDefault();
      if (over !== index) setOver(index);
    },
    onDrop: (event: DragEvent) => {
      if (dragging === null) return;
      event.preventDefault();
      if (dragging !== index) onMove(dragging, index);
      stop();
    },
    onDragEnd: stop,
  });
}
