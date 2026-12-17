import Link from "next/link";
import { Suspense } from "react";
import { payOnline } from "@/config/booking";
import { formatBlock, formatShortDay } from "@/lib/booking-time";
import { checkUnpaidInvoices, formatAmount, getBookingCounts, listBookings, type BookingFilter } from "@/lib/bookings";
import { formatDateTime, parsePage } from "../_components/format";
import { CalendarOffIcon, PlusIcon } from "../_components/icons";
import { Pagination } from "../_components/Pagination";
import { RefreshOnReturn } from "./RefreshOnReturn";
import { BookingStatusBadge } from "./StatusBadge";
import styles from "../admin.module.css";

const PAGE_SIZE = 25;
const FILTERS: { value: BookingFilter; label: string; empty: string }[] = [
  { value: "requests", label: "Requests", empty: "No requests waiting. You're all caught up." },
  { value: "awaiting", label: "Awaiting payment", empty: "Nobody owes anything right now." },
  { value: "upcoming", label: "Upcoming", empty: "No upcoming bookings yet." },
  { value: "past", label: "Past", empty: "No past bookings yet." },
  { value: "declined", label: "Declined", empty: "No declined requests." },
  { value: "cancelled", label: "Cancelled", empty: "No cancelled bookings." },
  { value: "unpaid", label: "Never paid", empty: "No unpaid bookings." },
];
const DEFAULT_FILTER: BookingFilter = "requests";

export default function BookingsPage({ searchParams }: PageProps<"/admin/bookings">) {
  return (
    <Suspense fallback={<p className={styles.muted}>Loading…</p>}>
      <Bookings searchParams={searchParams} />
    </Suspense>
  );
}

async function Bookings({ searchParams }: Pick<PageProps<"/admin/bookings">, "searchParams">) {
  const params = await searchParams;
  const filter = FILTERS.find((f) => f.value === params.filter) ?? FILTERS[0];
  const page = parsePage(params.page);

  await checkUnpaidInvoices();
  const [counts, { bookings, total }] = await Promise.all([
    getBookingCounts(),
    listBookings(filter.value, page, PAGE_SIZE),
  ]);
  const filterHref = (value: BookingFilter) =>
    value === DEFAULT_FILTER ? "/admin/bookings" : `/admin/bookings?filter=${value}`;
  // Invoices not paid in time, and checkouts left unfinished when customers
  // pay online. Hidden until there's one.
  const shown = FILTERS.filter((f) => f.value !== "unpaid" || payOnline || counts.unpaid > 0);

  return (
    <>
      {counts.awaiting > 0 && <RefreshOnReturn />}
      <header className={styles.pageHeader}>
        <div>
          <h1 className={styles.title}>Bookings</h1>
          <p className={styles.subtitle}>
            Bookings and requests, from the website or added by you. Each one holds the whole house for its time.
          </p>
        </div>
        <div className={styles.messageActions}>
          <Link href="/admin/bookings/new" className={styles.primaryButton}>
            <PlusIcon />
            Add a booking
          </Link>
          <Link href="/admin/bookings/blocked" className={styles.outlineButton}>
            <CalendarOffIcon />
            Block off time
          </Link>
        </div>
      </header>

      <div className={styles.filters}>
        <span className={styles.filtersLabel}>Show</span>
        {shown.map((f) => (
          <Link
            key={f.value}
            href={filterHref(f.value)}
            className={styles.filterChip}
            aria-current={f.value === filter.value ? "page" : undefined}
          >
            {f.label} <span className={styles.filterCount}>{counts[f.value]}</span>
          </Link>
        ))}
      </div>

      <div className={styles.card}>
        {bookings.length === 0 ? (
          <p className={styles.empty}>{page > 1 ? "No bookings on this page." : filter.empty}</p>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">When</th>
                  <th scope="col">Customer</th>
                  <th scope="col">Package</th>
                  <th scope="col">Amount</th>
                  <th scope="col">Status</th>
                  <th scope="col">{filter.value === "unpaid" ? "Started" : "Requested"}</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((booking) => (
                  <tr key={booking.id}>
                    <td className={styles.nowrap}>
                      <Link href={`/admin/bookings/${booking.id}`} className={styles.rowLink}>
                        <div className={styles.primaryText}>{formatShortDay(booking.startsAt)}</div>
                        <div className={styles.secondaryText}>{formatBlock(booking.startsAt, booking.endsAt)}</div>
                      </Link>
                    </td>
                    <td>
                      <div className={styles.primaryText}>{booking.name}</div>
                      <div className={styles.secondaryText}>{booking.email}</div>
                    </td>
                    <td>{booking.packageName}</td>
                    <td className={styles.nowrap}>{formatAmount(booking.amountCents, booking.currency)}</td>
                    <td>
                      <BookingStatusBadge booking={booking} />
                    </td>
                    <td className={styles.nowrap}>{formatDateTime(booking.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Pagination
        page={page}
        total={total}
        pageSize={PAGE_SIZE}
        href={(p) => `${filterHref(filter.value)}${filter.value === DEFAULT_FILTER ? "?" : "&"}page=${p}`}
      />
    </>
  );
}
