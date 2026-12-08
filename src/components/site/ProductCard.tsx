import Link from "next/link";
import { formatPrice } from "@/config/packages";
import { categoryLabel, type Product } from "@/config/products";
import { Photo } from "./Photo";
import styles from "./Shop.module.css";

export function productPrice(product: Pick<Product, "price">) {
  return product.price === null ? "Price soon" : formatPrice(product.price);
}

// One product in a grid: photo, badge, name and price, linking to its page.
export function ProductCard({ product }: { product: Product }) {
  const image = product.images[0];
  return (
    <article className={styles.card} data-sold-out={product.soldOut || undefined}>
      <Link href={`/shop/${product.slug}`} className={styles.cardLink}>
        <div className={styles.cardMedia}>
          <Photo
            label={image.label}
            src={image.src}
            alt={image.alt}
            tone={product.tone}
            ratio="4 / 5"
            sizes="(min-width: 64rem) 25vw, (min-width: 40rem) 33vw, 50vw"
          />
          {product.soldOut ? (
            <span className={styles.badge} data-kind="sold-out">
              Sold out
            </span>
          ) : (
            product.badge && <span className={styles.badge}>{product.badge}</span>
          )}
        </div>
        <span className={styles.cardCategory}>{categoryLabel(product.category)}</span>
        <h3 className={styles.cardName}>{product.name}</h3>
        <span className={styles.cardPrice}>{productPrice(product)}</span>
      </Link>
    </article>
  );
}
