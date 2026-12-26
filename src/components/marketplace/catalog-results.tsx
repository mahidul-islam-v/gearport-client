import {
  type CatalogQuery,
  type CatalogSource,
} from "@/features/marketplace/equipment";

import { CatalogPager } from "./catalog-pager";
import { CatalogFailure, EmptyCatalog } from "./catalog-states";
import { EquipmentCard } from "./equipment-card";

export async function CatalogResults({
  source,
  query,
}: {
  source: CatalogSource;
  query: CatalogQuery;
}) {
  const result = await source.list(query).catch(() => null);

  return (
    <section className="catalog-results" aria-labelledby="catalog-results">
      <h2 id="catalog-results" tabIndex={-1} className="catalog-count">
        <span role="status">
          {result?.total
            ? `Showing ${(result.page - 1) * result.pageSize + 1}–${Math.min(result.page * result.pageSize, result.total)} of ${result.total} ${result.total === 1 ? "listing" : "listings"}`
            : result
              ? "Showing 0 listings"
              : "Equipment results"}
          {query.q ? <> for “{query.q}”</> : null}
        </span>
        {result?.source === "fixture" ? (
          <span className="catalog-fixture">Sample listings</span>
        ) : null}
      </h2>
      {result ? (
        result.total ? (
          <>
            <div className="equipment-grid">
              {result.items.map((item) => (
                <EquipmentCard key={item.id} item={item} />
              ))}
            </div>
            <CatalogPager
              query={query}
              current={result.page}
              count={Math.ceil(result.total / result.pageSize)}
            />
          </>
        ) : (
          <EmptyCatalog query={query} />
        )
      ) : (
        <CatalogFailure />
      )}
    </section>
  );
}
