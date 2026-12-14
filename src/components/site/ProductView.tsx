import Link from "next/link";
import { formatCents, productPrice, type Product } from "@/lib/product-types";
import { NewsletterForm } from "./NewsletterForm";
import { ProductGallery } from "./ProductGallery";
import { ProductPurchase } from "./ProductPurchase";
import inner from "@/app/(site)/inner.module.css";
import styles from "./Shop.module.css";

const paragraphs = (text: string) => text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

// A product's photos, wording and options. Used by its page in the shop and
// by the preview in the admin dashboard.
export function ProductView({ product, shippingReturns }: { product: Product; shippingReturns: string }) {
  return (
    <section className={styles.productSection}>
      <div className={inner.container}>
        <div className={styles.product}>
          <ProductGallery product={product} />

          <div className={styles.productInfo}>
            <p className={styles.productCategory}>
              {product.category?.name}
              {product.badge && !product.soldOut && <span className={styles.productBadge}>{product.badge}</span>}
              {product.soldOut && (
                <span className={styles.productBadge} data-kind="sold-out">
                  Sold out
                </span>
              )}
            </p>
            <h1 className={styles.productName}>{product.name}</h1>
            <p className={styles.productPrice}>
              {productPrice(product)}
              {product.compareAtCents && (
                <s className={styles.oldPrice}>
                  <span className={styles.srOnly}>Was </span>
                  {formatCents(product.compareAtCents)}
                </s>
              )}
            </p>
            {product.tagline && <p className={styles.productTagline}>{product.tagline}</p>}
            {product.description.length > 0 && (
              <div className={styles.productDescription}>
                {product.description.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            )}

            <ProductPurchase product={product} />

            <div className={styles.notify}>
              <p>
                <strong>Online checkout opens soon.</strong> Join the list and we&rsquo;ll tell you the
                moment the shop opens.
              </p>
              <NewsletterForm tone="dark" button="Notify me" />
            </div>

            <div className={styles.accordions}>
              {product.details.length > 0 && (
                <details open>
                  <summary>The details</summary>
                  <ul>
                    {product.details.map((detail, i) => (
                      <li key={i}>{detail}</li>
                    ))}
                  </ul>
                </details>
              )}
              <details>
                <summary>Shipping &amp; returns</summary>
                {paragraphs(shippingReturns).map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
                <p>
                  Questions? <Link href="/contact">Get in touch</Link>.
                </p>
              </details>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
