import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductCard } from "@/components/site/ProductCard";
import { ProductView } from "@/components/site/ProductView";
import { SectionHeading } from "@/components/site/SectionHeading";
import { shareImage, siteConfig } from "@/config/site";
import { getShop, relatedProducts } from "@/lib/products";
import inner from "../../inner.module.css";
import styles from "@/components/site/Shop.module.css";

// Products added later are rendered the first time someone visits them.
export async function generateStaticParams() {
  const { products } = await getShop();
  // Next.js needs at least one; this one is a "not found" page.
  return products.length > 0 ? products.map((p) => ({ slug: p.slug })) : [{ slug: "none-yet" }];
}

export async function generateMetadata({ params }: PageProps<"/shop/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = (await getShop()).products.find((p) => p.slug === slug);
  if (!product) return {};
  return {
    title: product.name,
    description: [product.tagline, product.description[0]].filter(Boolean).join(" ").slice(0, 300),
    alternates: { canonical: `/shop/${product.slug}` },
    // The photo shown when the link is shared.
    openGraph: { siteName: siteConfig.name, type: "website", images: [product.image?.src ?? shareImage] },
  };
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
  const { slug } = await params;
  const { products, settings } = await getShop();
  const product = products.find((p) => p.slug === slug);
  if (!product) notFound();
  const related = relatedProducts(products, product);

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
              {product.category && (
                <li>
                  <Link href={`/shop?category=${product.category.slug}`}>{product.category.name}</Link>
                </li>
              )}
              <li aria-current="page">{product.name}</li>
            </ol>
          </nav>
        </div>
      </div>

      <ProductView product={product} shippingReturns={settings.shippingReturns} />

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
