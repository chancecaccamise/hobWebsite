import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { NewsletterForm } from "@/components/site/NewsletterForm";
import { ProductCard, productPrice } from "@/components/site/ProductCard";
import { ProductGallery } from "@/components/site/ProductGallery";
import { ProductPurchase } from "@/components/site/ProductPurchase";
import { SectionHeading } from "@/components/site/SectionHeading";
import { categoryLabel, findProduct, products, relatedProducts } from "@/config/products";
import inner from "../../inner.module.css";
import styles from "@/components/site/Shop.module.css";

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/shop/[slug]">): Promise<Metadata> {
  const product = findProduct((await params).slug);
  if (!product) return {};
  return { title: product.name, description: `${product.tagline} ${product.description[0]}` };
}

// The product depends on the URL, so it renders inside Suspense; navigating
// here shows the band and a placeholder straight away.
export default function ProductPage({ params }: PageProps<"/shop/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductDetail params={params} />
    </Suspense>
  );
}

function ProductSkeleton() {
  return (
    <>
      <div className={styles.productBand}>
        <div className={inner.container}>
          <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
            <ol>
              <li>
                <Link href="/shop">Shop</Link>
              </li>
            </ol>
          </nav>
        </div>
      </div>
      <section className={styles.productSection} aria-busy="true">
        <div className={`${inner.container} ${styles.product}`}>
          <div className={styles.skeletonImage} />
        </div>
      </section>
    </>
  );
}

async function ProductDetail({ params }: Pick<PageProps<"/shop/[slug]">, "params">) {
  const product = findProduct((await params).slug);
  if (!product) notFound();
  const related = relatedProducts(product);

  return (
    <>
      {/* A slim dark band, so the see-through header has something to sit on. */}
      <div className={styles.productBand}>
        <div className={inner.container}>
          <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
            <ol>
              <li>
                <Link href="/shop">Shop</Link>
              </li>
              <li>
                <Link href={`/shop?category=${product.category}`}>{categoryLabel(product.category)}</Link>
              </li>
              <li aria-current="page">{product.name}</li>
            </ol>
          </nav>
        </div>
      </div>

      <section className={styles.productSection}>
        <div className={inner.container}>
          <div className={styles.product}>
            <ProductGallery product={product} />

            <div className={styles.productInfo}>
              <p className={styles.productCategory}>
                {categoryLabel(product.category)}
                {product.badge && !product.soldOut && <span className={styles.productBadge}>{product.badge}</span>}
                {product.soldOut && <span className={styles.productBadge} data-kind="sold-out">Sold out</span>}
              </p>
              <h1 className={styles.productName}>{product.name}</h1>
              <p className={styles.productPrice}>{productPrice(product)}</p>
              <p className={styles.productTagline}>{product.tagline}</p>
              <div className={styles.productDescription}>
                {product.description.map((para) => (
                  <p key={para}>{para}</p>
                ))}
              </div>

              <ProductPurchase product={product} />

              <div className={styles.notify}>
                <p>
                  <strong>Online checkout opens soon.</strong> Join the list and we&rsquo;ll tell you the
                  moment the shop opens.
                </p>
                <NewsletterForm tone="dark" button="Notify me" />
              </div>

              <div className={styles.accordions}>
                <details open>
                  <summary>The details</summary>
                  <ul>
                    {product.details.map((detail) => (
                      <li key={detail}>{detail}</li>
                    ))}
                  </ul>
                </details>
                <details>
                  <summary>Shipping &amp; returns</summary>
                  <p>
                    Shipping rates and our returns policy will be here when the shop opens. Questions
                    before then? <Link href="/contact">Get in touch</Link>.
                  </p>
                </details>
              </div>
            </div>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className={`${inner.section} ${inner.sectionAlt}`} aria-labelledby="related-heading">
          <div className={inner.container}>
            <SectionHeading id="related-heading" accent="you'd like.">
              We also think
            </SectionHeading>
            <ul className={`${styles.grid} ${styles.relatedGrid}`}>
              {related.map((p) => (
                <li key={p.slug}>
                  <ProductCard product={p} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
