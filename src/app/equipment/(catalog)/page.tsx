import type { Metadata } from "next";
import { Suspense } from "react";

import { CatalogResults } from "@/components/marketplace/catalog-results";
import { CatalogSkeleton } from "@/components/marketplace/catalog-states";
import {
  readCatalogQuery,
  type QueryParams,
} from "@/features/marketplace/equipment";
import { CatalogScreen } from "./catalog-screen";

export const metadata: Metadata = { title: "All equipment" };

export default async function EquipmentCatalog({
  searchParams,
}: {
  searchParams: Promise<QueryParams>;
}) {
  const query = readCatalogQuery(await searchParams);

  return (
    <CatalogScreen query={query}>
      <Suspense fallback={<CatalogSkeleton />}>
        <CatalogResults query={query} />
      </Suspense>
    </CatalogScreen>
  );
}
