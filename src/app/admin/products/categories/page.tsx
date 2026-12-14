import { Suspense } from "react";
import { listCategories } from "@/lib/products";
import { SetupNotice } from "../SetupNotice";
import { CategoryList } from "./CategoryList";
import { NewCategoryForm } from "./NewCategoryForm";
import styles from "../../admin.module.css";

export default function CategoriesPage() {
  return (
    <>
      <header className={styles.pageHeader}>
        <div>
          <h1 className={styles.title}>Categories</h1>
          <p className={styles.subtitle}>
            The filters at the top of the shop. A category only shows once it has an active product.
          </p>
        </div>
      </header>
      <Suspense fallback={<p className={styles.muted}>Loading…</p>}>
        <Categories />
      </Suspense>
    </>
  );
}

async function Categories() {
  const categories = await listCategories();
  if (!categories) return <SetupNotice />;
  return (
    <>
      <section className={`${styles.card} ${styles.formCard}`}>
        <h2 className={styles.formCardTitle}>Add a category</h2>
        <NewCategoryForm />
      </section>
      <CategoryList categories={categories} />
    </>
  );
}
