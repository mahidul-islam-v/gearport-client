import Link from "next/link";

import { marketplaceRequest } from "@/features/marketplace/api";
import {
  catalogHref,
  equipmentPath,
  type CatalogQuery,
  type EquipmentSummary,
  type Page,
} from "@/features/marketplace/equipment";
import { readSession } from "@/lib/auth-server";

import { CatalogPager } from "./catalog-pager";
import { CatalogFailure, EmptyCatalog } from "./catalog-states";
import { EquipmentCard } from "./equipment-card";

export async function CatalogResults({ query }: { query: CatalogQuery }) {
  const path = catalogHref(query);
  const [result, session] = await Promise.all([
    marketplaceRequest<Page<EquipmentSummary>>(`/api${path}`),
    readSession(),
  ]);
  const { data, pagination } = result.ok
    ? result.value
    : { data: [], pagination: null };
  const total = pagination?.totalItems ?? 0;

  return (
    <section className="catalog-results" aria-labelledby="catalog-results">
      <h2 id="catalog-results" tabIndex={-1} className="catalog-count">
        <span role="status">
          {pagination
            ? data.length
              ? `Showing ${(pagination.page - 1) * pagination.pageSize + 1}–${Math.min(pagination.page * pagination.pageSize, total)} of ${total} ${total === 1 ? "listing" : "listings"}`
              : `Showing 0 of ${total} ${total === 1 ? "listing" : "listings"}`
            : "Equipment results"}
          {query.q ? <> for “{query.q}”</> : null}
        </span>
      </h2>
      {pagination ? (
        data.length ? (
          <>
            <div className="equipment-grid">
              {data.map((item) => (
                <EquipmentCard
                  key={item.id}
                  item={item}
                  destination={equipmentPath(item.id, query, path)}
                  account={session?.user.role ?? "guest"}
                />
              ))}
            </div>
            <CatalogPager
              query={query}
              current={pagination.page}
              count={pagination.totalPages}
            />
          </>
        ) : total ? (
          <div className="recovery catalog-recovery">
            <h3>This results page is empty</h3>
            <Link
              className="button button-primary"
              href={catalogHref({ ...query, page: pagination.totalPages })}
            >
              Go to page {pagination.totalPages}
            </Link>
          </div>
        ) : (
          <EmptyCatalog query={query} />
        )
      ) : (
        <CatalogFailure />
      )}
    </section>
  );
}
