import { Suspense } from "react";
import { listCategories } from "@/lib/products";
import { ProductEditor } from "../ProductEditor";
import { SetupNotice } from "../SetupNotice";
import styles from "../../admin.module.css";

export default function NewProductPage() {
  return (
    <Suspense fallback={<p className={styles.muted}>Loading…</p>}>
      <NewProduct />
    </Suspense>
  );
}

async function NewProduct() {
  const categories = await listCategories();
  return categories ? <ProductEditor product={null} categories={categories} /> : <SetupNotice />;
}
