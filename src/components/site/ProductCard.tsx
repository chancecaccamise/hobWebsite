import Link from "next/link";
import { formatCents, productPrice, type ProductSummary } from "@/lib/product-types";
import { Photo } from "./Photo";
import styles from "./Shop.module.css";

// One product in a grid: photo, badge, name and price, linking to its page.
export function ProductCard({ product }: { product: ProductSummary }) {
  const badge = product.badge ?? (product.compareAtCents ? "Sale" : null);
  return (
    <article className={styles.card} data-sold-out={product.soldOut || undefined}>
      <Link href={`/shop/${product.slug}`} className={styles.cardLink}>
        <div className={styles.cardMedia}>
          <Photo
            label={product.name}
            src={product.image?.src}
            alt={product.image?.alt}
            tone={product.tone}
            ratio="4 / 5"
            sizes="(min-width: 64rem) 25vw, (min-width: 40rem) 33vw, 50vw"
          />
          {product.soldOut ? (
            <span className={styles.badge} data-kind="sold-out">
              Sold out
            </span>
          ) : (
            badge && <span className={styles.badge}>{badge}</span>
          )}
        </div>
        {product.category && <span className={styles.cardCategory}>{product.category.name}</span>}
        <h3 className={styles.cardName}>{product.name}</h3>
        <span className={styles.cardPrice}>
          {productPrice(product)}
          {product.compareAtCents && (
            <s className={styles.oldPrice}>
              <span className={styles.srOnly}>Was </span>
              {formatCents(product.compareAtCents)}
            </s>
          )}
        </span>
      </Link>
    </article>
  );
}
