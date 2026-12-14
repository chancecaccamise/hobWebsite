import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductView } from "@/components/site/ProductView";
import { getProductPreview, getShopSettings } from "@/lib/products";
import { ArrowLeftIcon } from "../../../_components/icons";
import styles from "../../../admin.module.css";
import shop from "../../products.module.css";

type Props = Pick<PageProps<"/admin/products/[id]/preview">, "params">;

export default function PreviewProductPage({ params }: Props) {
  return (
    <Suspense fallback={<p className={styles.muted}>Loading…</p>}>
      <Preview params={params} />
    </Suspense>
  );
}

// The last saved version, the way customers will see it. Works for drafts.
async function Preview({ params }: Props) {
  const { id } = await params;
  const [product, settings] = await Promise.all([getProductPreview(id), getShopSettings()]);
  if (!product) notFound();

  return (
    <>
      <Link href={`/admin/products/${id}`} className={styles.backLink}>
        <ArrowLeftIcon />
        Back to editing
      </Link>
      <div className={shop.preview}>
        <ProductView product={product} shippingReturns={settings?.shippingReturns ?? ""} />
      </div>
    </>
  );
}
