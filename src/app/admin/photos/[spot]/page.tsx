import { notFound } from "next/navigation";
import { Suspense } from "react";
import { isSpotId } from "@/config/photo-spots";
import { getSpotPhotos } from "@/lib/site-photos";
import { SetupNotice } from "../SetupNotice";
import { SpotEditor } from "../SpotEditor";
import styles from "../../admin.module.css";

type Props = Pick<PageProps<"/admin/photos/[spot]">, "params">;

export default function EditSpotPage({ params }: Props) {
  return (
    <Suspense fallback={<p className={styles.muted}>Loading…</p>}>
      <EditSpot params={params} />
    </Suspense>
  );
}

async function EditSpot({ params }: Props) {
  const { spot } = await params;
  if (!isSpotId(spot)) notFound();
  const current = await getSpotPhotos(spot);
  if (!current) return <SetupNotice />;
  return <SpotEditor key={spot} id={spot} {...current} />;
}
