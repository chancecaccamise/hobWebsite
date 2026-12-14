import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getProduct, listCategories } from "@/lib/products";
import { ProductEditor } from "../ProductEditor";
import { SetupNotice } from "../SetupNotice";
import styles from "../../admin.module.css";

type Props = Pick<PageProps<"/admin/products/[id]">, "params">;

export default function EditProductPage({ params }: Props) {
  return (
    <Suspense fallback={<p className={styles.muted}>Loading…</p>}>
      <EditProduct params={params} />
    </Suspense>
  );
}

async function EditProduct({ params }: Props) {
  const { id } = await params;
  const [product, categories] = await Promise.all([getProduct(id), listCategories()]);
  if (!categories) return <SetupNotice />;
  if (!product) notFound();
  return <ProductEditor key={product.id} product={product} categories={categories} />;
}
