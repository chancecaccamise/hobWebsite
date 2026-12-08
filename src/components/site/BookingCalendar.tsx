"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { bookingConfig } from "@/config/booking";
import {
  bookingWindow,
  dayKey,
  dayKeyToDate,
  formatBlock,
  formatDay,
  parseDayKey,
  todayKey,
  zonedParts,
  zoneName,
} from "@/lib/booking-time";
import styles from "./BookingCalendar.module.css";

type Props = {
  /** The chosen start (ISO), or "" for none. */
  value: string;
  onChange: (startsAt: string) => void;
  /** Bump to throw away loaded availability and fetch it again. */
  refreshKey: number;
};

type MonthData = { status: "loaded"; days: Record<string, string[]> } | { status: "error" };

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const monthLabel = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

const noSubscribe = () => () => {};

/** "YYYY-MM" for the month `offset` months after the one containing `key`. */
function shiftMonth(key: string, offset: number) {
  const { year, month } = parseDayKey(key)!;
  const date = new Date(Date.UTC(year, month - 1 + offset, 1));
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 };
}

function daysInMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Day key of an ISO instant, in the house's time zone. */
function dayOf(iso: string) {
  const p = zonedParts(new Date(iso));
  return dayKey(p.year, p.month, p.day);
}

// Month calendar of open days, then the open start times for the chosen day.
// Availability comes from /api/availability one month at a time.
export function BookingCalendar({ value, onChange, refreshKey }: Props) {
  // "Today" only exists in the browser; the server render shows a placeholder.
  const today = useSyncExternalStore(noSubscribe, () => todayKey(), () => null);
  const range = today ? bookingWindow() : null;

  const [offset, setOffset] = useState(() => {
    if (!value || !today) return 0;
    const first = parseDayKey(bookingWindow().first)!;
    const chosen = parseDayKey(dayOf(value))!;
    return Math.max(0, (chosen.year - first.year) * 12 + chosen.month - first.month);
  });
  const [selectedDay, setSelectedDay] = useState(() => (value ? dayOf(value) : ""));
  // Loaded months by "refreshKey:YYYY-MM", so a refresh starts clean.
  const [months, setMonths] = useState<Record<string, MonthData>>({});

  const current = range ? shiftMonth(range.first, offset) : null;
  const monthKey = current ? `${refreshKey}:${current.year}-${current.month}` : "";
  const data = months[monthKey];
  const lastMonth = range ? parseDayKey(range.last)! : null;
  const canGoBack = offset > 0;
  const canGoForward =
    !!current && !!lastMonth && (current.year < lastMonth.year || (current.year === lastMonth.year && current.month < lastMonth.month));

  useEffect(() => {
    if (!current || months[monthKey]) return;
    const from = dayKey(current.year, current.month, 1);
    const to = dayKey(current.year, current.month, daysInMonth(current.year, current.month));
    const controller = new AbortController();
    fetch(`/api/availability?from=${from}&to=${to}`, { signal: controller.signal, cache: "no-store" })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((json: { days: Record<string, string[]> }) =>
        setMonths((prev) => ({ ...prev, [monthKey]: { status: "loaded", days: json.days } })),
      )
      .catch((err) => {
        if (controller.signal.aborted) return;
        console.error("Failed to load availability", err);
        setMonths((prev) => ({ ...prev, [monthKey]: { status: "error" } }));
      });
    return () => controller.abort();
    // current is derived from monthKey.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monthKey]);

  if (!current || !range) {
    return <div className={styles.calendar} aria-busy="true" />;
  }

  const days = data?.status === "loaded" ? data.days : {};
  const times = selectedDay ? (days[selectedDay] ?? []) : [];
  const firstWeekday = new Date(Date.UTC(current.year, current.month - 1, 1)).getUTCDay();
  const count = daysInMonth(current.year, current.month);
  const cells: (string | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: count }, (_, i) => dayKey(current.year, current.month, i + 1)),
  ];

  const pickDay = (key: string) => {
    setSelectedDay(key);
    // Keep the time only if it's on the newly picked day.
    if (value && dayOf(value) !== key) onChange("");
  };

  return (
    <div className={styles.calendar}>
      <div className={styles.month}>
        <div className={styles.monthHead}>
          <button
            type="button"
            className={styles.monthNav}
            onClick={() => setOffset((o) => o - 1)}
            disabled={!canGoBack}
            aria-label="Previous month"
          >
            ←
          </button>
          <p className={styles.monthLabel} aria-live="polite">
            {monthLabel.format(new Date(Date.UTC(current.year, current.month - 1, 1)))}
          </p>
          <button
            type="button"
            className={styles.monthNav}
            onClick={() => setOffset((o) => o + 1)}
            disabled={!canGoForward}
            aria-label="Next month"
          >
            →
          </button>
        </div>

        <div className={styles.grid} aria-busy={!data}>
          <div className={styles.weekdays} aria-hidden="true">
            {WEEKDAYS.map((d) => (
              <span key={d}>{d.slice(0, 2)}</span>
            ))}
          </div>
          <div className={styles.days}>
            {cells.map((key, i) => {
              if (!key) return <span key={`blank-${i}`} />;
              const open = days[key]?.length ?? 0;
              const label = `${formatDay(dayKeyToDate(key))}, ${open ? `${open} open ${open === 1 ? "time" : "times"}` : "unavailable"}`;
              return (
                <span key={key}>
                  <button
                    type="button"
                    className={styles.day}
                    onClick={() => pickDay(key)}
                    disabled={!open}
                    aria-pressed={key === selectedDay}
                    aria-label={label}
                    data-today={key === today || undefined}
                  >
                    {Number(key.slice(8))}
                  </button>
                </span>
              );
            })}
          </div>
        </div>
        {data?.status === "error" && (
          <p className={styles.notice} role="alert">
            We couldn&rsquo;t load open times.{" "}
            <button
              type="button"
              className={styles.retry}
              onClick={() =>
                setMonths((prev) => {
                  const next = { ...prev };
                  delete next[monthKey];
                  return next;
                })
              }
            >
              Try again
            </button>
          </p>
        )}
        {data?.status === "loaded" && Object.keys(days).length === 0 && (
          <p className={styles.notice}>Nothing open this month. Try the next one.</p>
        )}
      </div>

      <div className={styles.times}>
        {selectedDay ? (
          <>
            <p className={styles.timesHead}>{formatDay(dayKeyToDate(selectedDay))}</p>
            {times.length === 0 ? (
              <p className={styles.notice}>Nothing open this day anymore. Pick another.</p>
            ) : (
              <ul className={styles.timeList} aria-label="Open start times">
                {times.map((start) => (
                  <li key={start}>
                    <button
                      type="button"
                      className={styles.time}
                      onClick={() => onChange(start)}
                      aria-pressed={start === value}
                    >
                      {formatBlock(start)}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <p className={styles.placeholder}>
            {data ? "Pick a day to see open times." : "Loading open days…"}
          </p>
        )}
        <p className={styles.zone}>
          Every booking is {bookingConfig.blockHours} hours, and we keep the{" "}
          {bookingConfig.cleanupHours} hours after it free to reset the house. Times are Savannah time (
          {zoneName(selectedDay ? dayKeyToDate(selectedDay) : dayKeyToDate(range.first))}).
        </p>
      </div>
    </div>
  );
}
