"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  limits,
  PRODUCT_STATUSES,
  slugify,
  statusLabels,
  type AdminCategory,
  type AdminImage,
  type AdminProduct,
  type ProductInput,
  type ProductOption,
  type ProductStatus,
} from "@/lib/product-types";
import { ConfirmButton } from "../_components/ConfirmButton";
import { ArrowLeftIcon, CopyIcon, ExternalLinkIcon, EyeIcon, TrashIcon } from "../_components/icons";
import { duplicate, remove, save } from "./actions";
import { OptionsField } from "./OptionsField";
import { PhotosField } from "./PhotosField";
import { blankVariant, buildVariants, fromDraftVariant, toDraftVariant, type DraftVariant } from "./variants";
import styles from "../admin.module.css";
import shop from "./products.module.css";

type Draft = {
  name: string;
  slug: string;
  status: ProductStatus;
  categoryId: string;
  tagline: string;
  description: string;
  details: string;
  badge: string;
  options: ProductOption[];
  variants: DraftVariant[];
  images: AdminImage[];
};

const blankDraft: Draft = {
  name: "",
  slug: "",
  status: "draft",
  categoryId: "",
  tagline: "",
  description: "",
  details: "",
  badge: "",
  options: [],
  variants: [blankVariant],
  images: [],
};

const toDraft = (product: AdminProduct | null): Draft =>
  product
    ? {
        name: product.name,
        slug: product.slug,
        status: product.status,
        categoryId: product.categoryId ?? "",
        tagline: product.tagline,
        description: product.description,
        details: product.details.join("\n"),
        badge: product.badge ?? "",
        options: product.options,
        variants: product.variants.map(toDraftVariant),
        images: product.images,
      }
    : blankDraft;

const toInput = (draft: Draft): ProductInput => ({
  ...draft,
  slug: draft.slug || slugify(draft.name),
  categoryId: draft.categoryId || null,
  details: draft.details.split("\n"),
  badge: draft.badge || null,
  variants: draft.variants.map(fromDraftVariant),
});

type Message = { kind: "success"; text: string } | { kind: "error"; errors: string[] };

/** Creates a product (product null) or edits one. */
export function ProductEditor({ product, categories }: { product: AdminProduct | null; categories: AdminCategory[] }) {
  const router = useRouter();
  const top = useRef<HTMLDivElement>(null);
  // `saved` is the version the edits started from.
  const [saved, setSaved] = useState(() => ({ draft: toDraft(product), updatedAt: product?.updatedAt ?? null }));
  const [draft, setDraft] = useState(saved.draft);
  const [message, setMessage] = useState<Message | null>(null);
  const [uploading, setUploading] = useState(0);
  const [saving, startSaving] = useTransition();
  const dirty = draft !== saved.draft && JSON.stringify(draft) !== JSON.stringify(saved.draft);

  // After a save (here or elsewhere) the page sends the new version. Take it
  // on unless there are unsaved edits, which would be lost; saving those then
  // reports that someone else changed the product.
  if (product && product.updatedAt !== saved.updatedAt && !dirty && !saving) {
    const latest = toDraft(product);
    setSaved({ draft: latest, updatedAt: product.updatedAt });
    setDraft(latest);
  }

  // Warn before closing the tab with unsaved edits.
  useEffect(() => {
    if (!dirty && uploading === 0) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, uploading]);

  const set = (change: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...change }));
    if (message?.kind === "success") setMessage(null);
  };
  const setVariant = (index: number, change: Partial<DraftVariant>) =>
    set({ variants: draft.variants.map((v, i) => (i === index ? { ...v, ...change } : v)) });

  const submit = () => {
    setMessage(null);
    const submitted = draft;
    startSaving(async () => {
      let result;
      try {
        result = await save(product?.id ?? null, toInput(submitted), saved.updatedAt);
      } catch {
        result = { ok: false as const, errors: ["Couldn't reach the server. Check your connection and try again."] };
      }
      if (!result.ok) {
        setMessage({ kind: "error", errors: result.errors });
        top.current?.scrollIntoView({ block: "start" });
        return;
      }
      if (!product) {
        // The page is kept when you leave it, so clear it for the next product.
        setDraft(blankDraft);
        router.replace(`/admin/products/${result.id}`);
        return;
      }
      // Counts as unedited, so the new version is taken on when it arrives.
      setSaved((current) => ({ ...current, draft: submitted }));
      setMessage({
        kind: "success",
        text: submitted.status === "active" ? "Saved. It's live on the website." : "Saved. It's hidden from the website.",
      });
    });
  };

  const hasOptions = draft.options.some((option) => option.values.length > 0);
  const slug = draft.slug || slugify(draft.name);

  return (
    <div ref={top} className={shop.editor}>
      <Link href="/admin/products" className={styles.backLink}>
        <ArrowLeftIcon />
        All products
      </Link>

      <header className={shop.editorBar}>
        <div>
          <h1 className={styles.title}>{product ? draft.name || "Untitled product" : "Add product"}</h1>
          <p className={styles.secondaryText} role="status">
            {saving ? "Saving…" : uploading > 0 ? "Uploading photos…" : dirty ? "Unsaved changes" : product ? "All changes saved" : ""}
          </p>
        </div>
        <div className={styles.messageActions}>
          {product && (
            <Link href={`/admin/products/${product.id}/preview`} className={styles.outlineButton}>
              <EyeIcon />
              Preview
            </Link>
          )}
          {product && product.status === "active" && (
            <a href={`/shop/${product.slug}`} target="_blank" rel="noopener" className={styles.outlineButton}>
              <ExternalLinkIcon />
              View
            </a>
          )}
          <button
            type="button"
            className={`${styles.primaryButton} ${shop.save}`}
            onClick={submit}
            disabled={saving || uploading > 0 || (product !== null && !dirty)}
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </header>

      {message?.kind === "success" && (
        <p className={styles.formSuccess} role="status">
          {message.text}
        </p>
      )}
      {message?.kind === "error" && (
        <div className={styles.formError} role="alert">
          {message.errors.length === 1 ? (
            message.errors[0]
          ) : (
            <ul className={shop.errorList}>
              {message.errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className={shop.columns}>
        <div className={shop.column}>
          <section className={`${styles.card} ${shop.section}`}>
            <label className={styles.adminField}>
              <span>Name</span>
              <input
                type="text"
                value={draft.name}
                maxLength={limits.name}
                placeholder="e.g. Heart Logo Tote"
                onChange={(e) => set({ name: e.target.value })}
              />
            </label>
            <label className={styles.adminField}>
              <span>Tagline (one line under the price)</span>
              <input
                type="text"
                value={draft.tagline}
                maxLength={limits.tagline}
                placeholder="e.g. Carry your cheek with pride."
                onChange={(e) => set({ tagline: e.target.value })}
              />
            </label>
            <label className={styles.adminField}>
              <span>Description (leave a blank line between paragraphs)</span>
              <textarea
                rows={6}
                value={draft.description}
                maxLength={limits.description}
                onChange={(e) => set({ description: e.target.value })}
              />
            </label>
            <label className={styles.adminField}>
              <span>Details (one per line: material, size, care…)</span>
              <textarea
                rows={4}
                value={draft.details}
                placeholder={"Heavy cotton canvas\n15 × 16 in"}
                onChange={(e) => set({ details: e.target.value })}
              />
            </label>
          </section>

          <section className={`${styles.card} ${shop.section}`}>
            <h2 className={styles.formCardTitle}>Photos</h2>
            <PhotosField
              images={draft.images}
              onChange={(update) => setDraft((current) => ({ ...current, images: update(current.images) }))}
              uploading={uploading}
              onUploading={setUploading}
            />
          </section>

          <section className={`${styles.card} ${shop.section}`}>
            <h2 className={styles.formCardTitle}>Price and stock</h2>
            {hasOptions ? (
              <VariantTable
                variants={draft.variants}
                onChange={setVariant}
                onCopyPrice={() =>
                  set({
                    variants: draft.variants.map((v) => ({
                      ...v,
                      price: draft.variants[0].price,
                      compareAt: draft.variants[0].compareAt,
                    })),
                  })
                }
              />
            ) : (
              <div className={styles.adminFieldRow}>
                <VariantInputs variant={draft.variants[0]} onChange={(change) => setVariant(0, change)} />
              </div>
            )}
            <ul className={shop.hintList}>
              <li>
                <strong>Price:</strong> leave empty to show “Price soon”.
              </li>
              <li>
                <strong>Original price:</strong> only for sales. It shows crossed out next to the price.
              </li>
              <li>
                <strong>Stock:</strong> leave empty if you don&apos;t count it. 0 shows “Sold out”.
              </li>
            </ul>
            <OptionsField
              options={draft.options}
              onChange={(options) => set({ options, variants: buildVariants(options, draft.variants) })}
            />
          </section>
        </div>

        <div className={shop.column}>
          <section className={`${styles.card} ${shop.section}`}>
            <label className={styles.adminField}>
              <span>Status</span>
              <select value={draft.status} onChange={(e) => set({ status: e.target.value as ProductStatus })}>
                {PRODUCT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {statusLabels[status]}
                  </option>
                ))}
              </select>
            </label>
            <p className={shop.hint}>
              {draft.status === "active"
                ? "Customers can see it in the shop."
                : draft.status === "draft"
                  ? "Only admins can see it. Set it to Active when it's ready."
                  : "Hidden from the shop, but kept here."}
            </p>
            <label className={styles.adminField}>
              <span>Category</span>
              <select value={draft.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>
                <option value="">None</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.adminField}>
              <span>Badge on the photo (optional)</span>
              <input
                type="text"
                list="badge-ideas"
                value={draft.badge}
                maxLength={limits.badge}
                placeholder="e.g. New"
                onChange={(e) => set({ badge: e.target.value })}
              />
              <datalist id="badge-ideas">
                <option value="New" />
                <option value="Limited" />
                <option value="Bestseller" />
              </datalist>
            </label>
          </section>

          <section className={`${styles.card} ${shop.section}`}>
            <label className={styles.adminField}>
              <span>Web address</span>
              <input
                type="text"
                value={draft.slug}
                maxLength={limits.slug}
                placeholder={slugify(draft.name) || "made from the name"}
                spellCheck={false}
                onChange={(e) => set({ slug: e.target.value.toLowerCase().replace(/\s+/g, "-") })}
              />
            </label>
            <p className={shop.hint}>
              /shop/{slug || "…"}
              {product && draft.slug !== product.slug && " Links to the old address will stop working."}
            </p>
          </section>

          {product && (
            <section className={`${styles.card} ${shop.section}`}>
              <form action={duplicate.bind(null, product.id)}>
                <button type="submit" className={styles.outlineButton}>
                  <CopyIcon />
                  Duplicate
                </button>
              </form>
              <form action={remove.bind(null, product.id)}>
                <ConfirmButton
                  confirmMessage={`Delete ${product.name}? This can't be undone. To hide it instead, set it to Archived.`}
                  className={`${styles.outlineButton} ${styles.danger}`}
                >
                  <TrashIcon />
                  Delete product
                </ConfirmButton>
              </form>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

const VARIANT_FIELDS = [
  { name: "price", label: "Price ($)", mode: "decimal" },
  { name: "compareAt", label: "Original price ($)", mode: "decimal" },
  { name: "stock", label: "Stock", mode: "numeric" },
  { name: "sku", label: "SKU (optional)", mode: "text" },
] as const;

function VariantInputs({
  variant,
  onChange,
}: {
  variant: DraftVariant;
  onChange: (change: Partial<DraftVariant>) => void;
}) {
  return VARIANT_FIELDS.map((f) => (
    <label key={f.name} className={styles.adminField}>
      <span>{f.label}</span>
      <input
        type="text"
        inputMode={f.mode}
        value={variant[f.name]}
        maxLength={f.name === "sku" ? limits.sku : 12}
        onChange={(e) => onChange({ [f.name]: e.target.value })}
      />
    </label>
  ));
}

function VariantTable({
  variants,
  onChange,
  onCopyPrice,
}: {
  variants: DraftVariant[];
  onChange: (index: number, change: Partial<DraftVariant>) => void;
  onCopyPrice: () => void;
}) {
  return (
    <>
      <div className={styles.tableWrap}>
        <table className={shop.variants}>
          <thead>
            <tr>
              <th scope="col">Option</th>
              {VARIANT_FIELDS.map((f) => (
                <th key={f.name} scope="col">
                  {f.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {variants.map((variant, i) => (
              <tr key={JSON.stringify(variant.values)}>
                <th scope="row">{variant.values.join(" / ")}</th>
                {VARIANT_FIELDS.map((f) => (
                  <td key={f.name}>
                    <input
                      type="text"
                      inputMode={f.mode}
                      value={variant[f.name]}
                      maxLength={f.name === "sku" ? limits.sku : 12}
                      aria-label={`${f.label} for ${variant.values.join(" / ")}`}
                      onChange={(e) => onChange(i, { [f.name]: e.target.value })}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {variants.length > 1 && (
        <div>
          <button type="button" className={styles.outlineButton} onClick={onCopyPrice}>
            Use the first row&apos;s price for all
          </button>
        </div>
      )}
    </>
  );
}
