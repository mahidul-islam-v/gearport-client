import { CircleAlert, SearchX } from "lucide-react";
import Link from "next/link";

import {
  catalogHref,
  type CatalogQuery,
} from "@/features/marketplace/equipment";
import { RetryListings } from "./retry-listings";

export function CatalogSkeleton() {
  return (
    <section className="catalog-results" aria-busy="true">
      <p className="catalog-count" role="status">
        Loading equipment…
      </p>
      <div aria-hidden="true" className="equipment-grid">
        {[1, 2, 3, 4, 5, 6].map((slot) => (
          <div key={slot} className="gear-card gear-card-catalog skeleton-card">
            <div className="gear-card-photo" />
            <div className="gear-card-meta">
              <span className="skeleton-line" />
            </div>
            <h3>
              <span className="skeleton-line" />
            </h3>
            <div className="gear-card-actions">
              <span className="skeleton-line" />
              <span className="skeleton-line" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function EmptyCatalog({ query }: { query: CatalogQuery }) {
  return (
    <div className="recovery catalog-recovery">
      <SearchX aria-hidden="true" />
      <h3>No equipment matches these filters</h3>
      <p>Try another search or broaden your filters.</p>
      <div className="recovery-actions">
        <Link
          href={catalogHref({
            q: query.q,
            location: query.location,
            sort: query.sort,
          })}
          className="button button-secondary"
        >
          Clear filters
        </Link>
        <Link href="/equipment" className="button button-primary">
          Clear search
        </Link>
      </div>
    </div>
  );
}

export function CatalogFailure() {
  return (
    <div className="recovery catalog-recovery">
      <CircleAlert aria-hidden="true" />
      <h3>We couldn’t load the gear</h3>
      <p role="status">
        Your search and filters are still here. Try loading the equipment again.
      </p>
      <div className="recovery-actions">
        <RetryListings />
        <Link href="/" className="button button-secondary">
          Go home
        </Link>
      </div>
    </div>
  );
}
