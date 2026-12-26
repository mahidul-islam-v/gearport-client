import { CatalogSkeleton } from "@/components/marketplace/catalog-states";
import { CatalogScreen } from "./catalog-screen";

export default function LoadingCatalog() {
  return (
    <CatalogScreen>
      <CatalogSkeleton />
    </CatalogScreen>
  );
}
