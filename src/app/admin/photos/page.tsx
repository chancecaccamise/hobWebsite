import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { photoPages, photoSpots, spotIds, type SpotId } from "@/config/photo-spots";
import { originalPhotos, toSitePhoto, type SavedPhoto } from "@/lib/site-photo-types";
import { listChanges } from "@/lib/site-photos";
import { ExternalLinkIcon, ImageIcon } from "../_components/icons";
import { SetupNotice } from "./SetupNotice";
import styles from "../admin.module.css";
import css from "./photos.module.css";

type Props = Pick<PageProps<"/admin/photos">, "searchParams">;

export default function PhotosPage({ searchParams }: Props) {
  return (
    <>
      <header className={styles.pageHeader}>
        <div>
          <h1 className={styles.title}>Website photos</h1>
          <p className={styles.subtitle}>Pick a photo to change it. Changes show on the website as soon as you save.</p>
        </div>
      </header>
      <Suspense fallback={<p className={styles.muted}>Loading…</p>}>
        <Spots searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Spots({ searchParams }: Props) {
  const [params, changes] = await Promise.all([searchParams, listChanges()]);
  if (!changes) return <SetupNotice />;
  const page = photoPages.find(({ id }) => id === params.page) ?? photoPages[0];

  return (
    <>
      <div className={css.toolbar}>
        <nav className={css.tabs} aria-label="Pages of the website">
          {photoPages.map(({ id, label }) => (
            <Link
              key={id}
              href={id === photoPages[0].id ? "/admin/photos" : `/admin/photos?page=${id}`}
              className={styles.filterChip}
              aria-current={id === page.id ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
        <a href={page.href} target="_blank" rel="noopener" className={styles.outlineButton}>
          <ExternalLinkIcon />
          View page
        </a>
      </div>
      <ul className={css.spots}>
        {spotIds
          .filter((id) => photoSpots[id].page === page.id)
          .map((id) => (
            <li key={id}>
              <SpotCard id={id} photos={changes[id] ?? originalPhotos(id)} />
            </li>
          ))}
      </ul>
      {page.id === "shop" && (
        <p className={css.hint}>
          Product photos are with each product, under <Link href="/admin/products">Products</Link>.
        </p>
      )}
    </>
  );
}

function SpotCard({ id, photos }: { id: SpotId; photos: SavedPhoto[] }) {
  const spot = photoSpots[id];
  const shown = photos.slice(0, photos.length >= 4 ? 4 : 1).map((photo) => toSitePhoto(id, photo));

  return (
    <Link href={`/admin/photos/${id}`} className={`${styles.card} ${css.spot}`}>
      <span className={css.thumbs} data-many={shown.length > 1 || undefined}>
        {shown.map((photo) => (
          <span key={photo.id} className={css.thumb}>
            <Image src={photo.src} alt="" fill sizes="20rem" style={{ objectPosition: photo.focus }} />
          </span>
        ))}
        {shown.length === 0 && (
          <span className={css.noPhoto}>
            <ImageIcon />
            No photo yet
          </span>
        )}
      </span>
      <span className={css.spotText}>
        <span className={styles.primaryText}>{spot.label}</span>
        <span className={styles.secondaryText}>{spot.where}</span>
        {spot.max > 1 && (
          <span className={styles.secondaryText}>
            {photos.length} {photos.length === 1 ? "photo" : "photos"}
          </span>
        )}
      </span>
    </Link>
  );
}
