import type { ReactNode } from "react";

import { CatalogControls } from "@/components/marketplace/catalog-controls";
import { PublicShell } from "@/components/site/site-chrome";
import { ThemeToggle } from "@/components/site/theme";
import {
  readCatalogQuery,
  type CatalogQuery,
} from "@/features/marketplace/equipment";
import { businessToday } from "@/lib/dates";

const initialQuery = readCatalogQuery({});

export function CatalogScreen({
  query,
  children,
}: {
  query?: CatalogQuery;
  children: ReactNode;
}) {
  return (
    <PublicShell page="equipment">
      <div className="wrap catalog">
        <div className="catalog-title">
          <h1 id="equipment-heading" tabIndex={-1}>
            All equipment
          </h1>
          <ThemeToggle showLabel />
        </div>
        <CatalogControls
          query={query ?? initialQuery}
          earliest={businessToday()}
          loading={!query}
        />
        {children}
      </div>
    </PublicShell>
  );
}
