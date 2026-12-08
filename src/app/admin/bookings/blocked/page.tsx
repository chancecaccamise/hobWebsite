import { connection } from "next/server";
import { Suspense } from "react";
import { formatBlock, formatShortDay, todayKey } from "@/lib/booking-time";
import { listBlockedTimes } from "@/lib/bookings";
import { ConfirmButton } from "../../_components/ConfirmButton";
import { TrashIcon } from "../../_components/icons";
import { unblock } from "../actions";
import { BlockTimeForm } from "./BlockTimeForm";
import styles from "../../admin.module.css";

export default function BlockedTimesPage() {
  return (
    <>
      <header className={styles.pageHeader}>
        <div>
          <h1 className={styles.title}>Blocked times</h1>
          <p className={styles.subtitle}>
            Days or hours customers can&apos;t book: private events, maintenance, days off.
          </p>
        </div>
      </header>

      <section className={`${styles.card} ${styles.formCard}`}>
        <h2 className={styles.formCardTitle}>Block off time</h2>
        <Suspense>
          <BlockForm />
        </Suspense>
      </section>

      <Suspense fallback={<p className={styles.muted}>Loading…</p>}>
        <BlockedList />
      </Suspense>
    </>
  );
}

// "Today" depends on when the page is viewed, so it renders at request time.
async function BlockForm() {
  await connection();
  return <BlockTimeForm today={todayKey()} />;
}

async function BlockedList() {
  const blocked = await listBlockedTimes();

  return (
    <div className={styles.card}>
      {blocked.length === 0 ? (
        <p className={styles.empty}>Nothing blocked. Every open hour can be booked.</p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Day</th>
                <th scope="col">Hours</th>
                <th scope="col">Reason</th>
                <th scope="col" className={styles.actionsCol}>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {blocked.map((b) => (
                <tr key={b.id}>
                  <td className={styles.nowrap}>
                    <span className={styles.primaryText}>{formatShortDay(b.startsAt)}</span>
                  </td>
                  <td className={styles.nowrap}>{describeHours(b.startsAt, b.endsAt)}</td>
                  <td>{b.reason ?? "—"}</td>
                  <td>
                    <div className={styles.rowActions}>
                      <form action={unblock.bind(null, b.id)}>
                        <ConfirmButton
                          confirmMessage="Unblock this time? Customers will be able to book it."
                          className={`${styles.iconButton} ${styles.danger}`}
                          title="Unblock"
                          aria-label="Unblock"
                        >
                          <TrashIcon />
                        </ConfirmButton>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function describeHours(startsAt: string, endsAt: string) {
  const hours = (new Date(endsAt).getTime() - new Date(startsAt).getTime()) / 3_600_000;
  if (hours >= 23 && formatBlock(startsAt, endsAt).startsWith("12:00 AM")) {
    return hours > 25 ? `All day, until ${formatShortDay(endsAt)}` : "All day";
  }
  return formatBlock(startsAt, endsAt);
}
