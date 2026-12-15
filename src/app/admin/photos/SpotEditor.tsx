"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition, type DragEvent } from "react";
import { photoPages, photoSpots, type SpotId } from "@/config/photo-spots";
import { isBlurry, originalPhotos, toSitePhoto, type SavedPhoto } from "@/lib/site-photo-types";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ExternalLinkIcon,
  ImageIcon,
  TrashIcon,
} from "../_components/icons";
import { PHOTO_TYPES, uploadPhoto } from "../_components/uploadPhoto";
import { moveItem, useReorder } from "../_components/useReorder";
import { restorePhotos, savePhotos, startPhotoUpload, type SaveResult } from "./actions";
import { PhotoDetails } from "./PhotoDetails";
import styles from "../admin.module.css";
import css from "./photos.module.css";

type Props = { id: SpotId; photos: SavedPhoto[]; updatedAt: string | null };

const same = (a: SavedPhoto[], b: SavedPhoto[]) => a === b || JSON.stringify(a) === JSON.stringify(b);

/** Changes the photos in one spot on the website. */
export function SpotEditor({ id, photos: current, updatedAt }: Props) {
  const spot = photoSpots[id];
  const page = photoPages.find((p) => p.id === spot.page)!;
  const single = spot.max === 1;

  // `saved` is the version the edits started from.
  const [saved, setSaved] = useState({ photos: current, updatedAt });
  const [photos, setPhotos] = useState(current);
  const [selected, setSelected] = useState(current[0]?.photo ?? null);
  const [uploading, setUploading] = useState(0);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const [message, setMessage] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [saving, startSaving] = useTransition();
  const details = useRef<HTMLDivElement>(null);
  const dirty = !same(photos, saved.photos);

  // After a save (here or elsewhere) the page sends the new version. Take it
  // on unless there are unsaved edits, which would be lost; saving those then
  // reports that someone else changed the photos.
  if (updatedAt !== saved.updatedAt && !dirty && !saving) {
    setSaved({ photos: current, updatedAt });
    setPhotos(current);
  }

  // Warn before closing the tab with unsaved edits.
  useEffect(() => {
    if (!dirty && uploading === 0) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, uploading]);

  const change = (update: (photos: SavedPhoto[]) => SavedPhoto[]) => {
    setPhotos(update);
    setMessage(null);
  };

  // The photo being replaced keeps its place; without one, photos are added.
  const upload = async (files: File[], replacing?: string) => {
    const room = replacing ? 1 : spot.max - photos.length - uploading;
    const accepted = files.slice(0, Math.max(0, room));
    setUploadErrors(
      files.length > accepted.length
        ? [single || replacing ? "Only the first photo was used." : `This can have ${spot.max} photos at most. The extra ones weren't added.`]
        : [],
    );
    setUploading((count) => count + accepted.length);
    // One at a time, so they stay in the order they were picked.
    for (const file of accepted) {
      try {
        const { path, width, height } = await uploadPhoto(file, startPhotoUpload);
        const added: SavedPhoto = { photo: path, width, height, alt: "", focus: [50, 50] };
        change((list) =>
          replacing ? list.map((photo) => (photo.photo === replacing ? added : photo)) : [...list, added],
        );
        setSelected(path);
      } catch (err) {
        setUploadErrors((errors) => [...errors, err instanceof Error ? err.message : `${file.name} didn't upload.`]);
      } finally {
        setUploading((count) => count - 1);
      }
    }
  };

  const run = (action: () => Promise<SaveResult>, result: SavedPhoto[], success: string) => {
    setMessage(null);
    startSaving(async () => {
      let outcome: SaveResult;
      try {
        outcome = await action();
      } catch {
        outcome = { ok: false, error: "Couldn't reach the server. Check your connection and try again." };
      }
      if (!outcome.ok) {
        setMessage({ kind: "error", text: outcome.error });
        return;
      }
      // Counts as unedited, so the new version is taken on when it arrives.
      setPhotos(result);
      setSaved((before) => ({ ...before, photos: result }));
      setMessage({ kind: "success", text: success });
    });
  };
  const save = () => run(() => savePhotos(id, photos, saved.updatedAt), photos, "Saved. It's live on the website.");
  const restore = () => {
    const many = spot.originals.length > 1;
    if (!window.confirm(`Go back to the original ${many ? "photos" : "photo"}? Any photos you added here will be deleted.`)) {
      return;
    }
    run(() => restorePhotos(id), originalPhotos(id), `The original ${many ? "photos are" : "photo is"} back on the website.`);
  };

  const busy = saving || uploading > 0;
  const active = photos.find((photo) => photo.photo === selected) ?? photos[0];
  const activeIndex = photos.indexOf(active);

  return (
    <div className={css.editor}>
      <Link
        href={page.id === photoPages[0].id ? "/admin/photos" : `/admin/photos?page=${page.id}`}
        className={styles.backLink}
      >
        <ArrowLeftIcon />
        {page.label} photos
      </Link>

      <header className={css.bar}>
        <div>
          <h1 className={styles.title}>{spot.label}</h1>
          <p className={styles.secondaryText} role="status">
            {saving ? "Saving…" : uploading > 0 ? "Uploading…" : dirty ? "Unsaved changes" : "All changes saved"}
          </p>
        </div>
        <div className={styles.messageActions}>
          {updatedAt !== null && (
            <button type="button" className={styles.outlineButton} onClick={restore} disabled={busy}>
              {spot.originals.length === 0
                ? "Empty this spot"
                : spot.originals.length === 1 && single
                  ? "Use original photo"
                  : "Use original photos"}
            </button>
          )}
          <a href={page.href} target="_blank" rel="noopener" className={styles.outlineButton}>
            <ExternalLinkIcon />
            View page
          </a>
          <button
            type="button"
            className={`${styles.primaryButton} ${css.save}`}
            onClick={save}
            disabled={busy || !dirty || photos.length < spot.min}
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </header>

      {message && (
        <p
          className={message.kind === "error" ? styles.formError : styles.formSuccess}
          role={message.kind === "error" ? "alert" : "status"}
        >
          {message.text}
        </p>
      )}
      {uploadErrors.map((error) => (
        <p key={error} className={styles.formError} role="alert">
          {error}
        </p>
      ))}

      <p className={css.where}>{spot.where}</p>

      {!single && (
        <PhotoGrid
          id={id}
          photos={photos}
          selected={active?.photo ?? null}
          uploading={uploading}
          onSelect={(photo) => {
            setSelected(photo);
            // On a phone it's a long way below the photos.
            details.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
          }}
          onMove={(from, to) => change((list) => moveItem(list, from, to))}
          onRemove={(photo) => change((list) => list.filter((other) => other.photo !== photo))}
          onAdd={(files) => void upload(files)}
        />
      )}

      {active ? (
        <div ref={details} className={css.detailsAnchor}>
          <FileDrop onFiles={(files) => void upload(files, active.photo)}>
            <PhotoDetails
              key={active.photo}
              id={id}
              photo={active}
              index={activeIndex}
              heading={single ? null : `Photo ${activeIndex + 1}`}
              uploading={uploading > 0}
              onChange={(update) =>
                change((list) => list.map((photo) => (photo.photo === active.photo ? { ...photo, ...update } : photo)))
              }
              onReplace={(files) => void upload(files, active.photo)}
            />
          </FileDrop>
        </div>
      ) : (
        single && (
          <FileDrop onFiles={(files) => void upload(files)}>
            <div className={css.addSingle}>
              <AddPhotos uploading={uploading} onFiles={(files) => void upload(files)} />
            </div>
          </FileDrop>
        )
      )}
    </div>
  );
}

/** Takes photos dragged in from the computer. */
function FileDrop({ onFiles, children }: { onFiles: (files: File[]) => void; children: React.ReactNode }) {
  const [dropping, setDropping] = useState(false);
  // Moving photos around within the page is handled by the grid.
  const hasFiles = (event: DragEvent) => event.dataTransfer.types.includes("Files");

  return (
    <div
      className={`${styles.card} ${css.panel}`}
      data-dropping={dropping || undefined}
      onDragOver={(event) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        setDropping(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropping(false);
      }}
      onDrop={(event) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        setDropping(false);
        const files = [...event.dataTransfer.files];
        if (files.length > 0) onFiles(files);
      }}
    >
      {children}
    </div>
  );
}

function AddPhotos({
  uploading,
  multiple = false,
  onFiles,
}: {
  uploading: number;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" className={css.add} onClick={() => input.current?.click()}>
        <ImageIcon />
        {uploading > 0 ? `Uploading ${uploading}…` : multiple ? "Add photos" : "Add a photo"}
        <span>or drop {multiple ? "them" : "it"} here</span>
      </button>
      <input
        ref={input}
        type="file"
        accept={PHOTO_TYPES}
        multiple={multiple}
        hidden
        onChange={(event) => {
          onFiles([...(event.target.files ?? [])]);
          // So picking the same file again still counts as a change.
          event.target.value = "";
        }}
      />
    </>
  );
}

type GridProps = {
  id: SpotId;
  photos: SavedPhoto[];
  selected: string | null;
  uploading: number;
  onSelect: (photo: string) => void;
  onMove: (from: number, to: number) => void;
  onRemove: (photo: string) => void;
  onAdd: (files: File[]) => void;
};

function PhotoGrid({ id, photos, selected, uploading, onSelect, onMove, onRemove, onAdd }: GridProps) {
  const spot = photoSpots[id];
  const dragProps = useReorder(onMove);

  return (
    <FileDrop onFiles={onAdd}>
      <ul className={css.grid}>
        {photos.map((photo, i) => {
          const { src, alt, focus } = toSitePhoto(id, photo);
          return (
            <li key={photo.photo} className={css.item} {...dragProps(i)}>
              <button
                type="button"
                className={css.frame}
                aria-pressed={photo.photo === selected}
                aria-label={`Edit photo ${i + 1}: ${alt}`}
                onClick={() => onSelect(photo.photo)}
              >
                <Image src={src} alt="" fill sizes="10rem" draggable={false} style={{ objectPosition: focus }} />
                {spot.crop === "gallery" && i === 0 && <span className={css.tag}>Large photo</span>}
                {isBlurry(spot, photo, i) && <span className={css.tag} data-warn="">May look blurry</span>}
              </button>
              <div className={css.itemActions}>
                <button
                  type="button"
                  className={styles.iconButton}
                  disabled={i === 0}
                  onClick={() => onMove(i, i - 1)}
                  aria-label={`Move photo ${i + 1} earlier`}
                >
                  <ArrowLeftIcon />
                </button>
                <button
                  type="button"
                  className={styles.iconButton}
                  disabled={i === photos.length - 1}
                  onClick={() => onMove(i, i + 1)}
                  aria-label={`Move photo ${i + 1} later`}
                >
                  <ArrowRightIcon />
                </button>
                <button
                  type="button"
                  className={`${styles.iconButton} ${styles.danger}`}
                  disabled={photos.length <= spot.min}
                  onClick={() => onRemove(photo.photo)}
                  aria-label={`Remove photo ${i + 1}`}
                >
                  <TrashIcon />
                </button>
              </div>
            </li>
          );
        })}
        {photos.length < spot.max && (
          <li>
            <AddPhotos multiple uploading={uploading} onFiles={onAdd} />
          </li>
        )}
      </ul>
      <p className={css.hint}>
        Click a photo to edit it below. Drag to reorder.{" "}
        {photos.length >= spot.max
          ? `This can have ${spot.max} photos at most, so remove or replace one to add another.`
          : photos.length <= spot.min
            ? `This needs at least ${spot.min} ${spot.min === 1 ? "photo" : "photos"}.`
            : `Up to ${spot.max} photos.`}
      </p>
    </FileDrop>
  );
}
