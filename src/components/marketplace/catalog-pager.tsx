"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

import {
  catalogHref,
  type CatalogQuery,
} from "@/features/marketplace/equipment";

export function CatalogPager({
  query,
  current,
  count,
}: {
  query: CatalogQuery;
  current: number;
  count: number;
}) {
  if (count < 2) return null;
  const first = Math.max(1, Math.min(current - 1, count - 2));
  const pages = Array.from(
    { length: Math.min(count, 3) },
    (_, index) => first + index,
  );
  const destination = (page: number) =>
    `${catalogHref({ ...query, page })}#catalog-results`;
  const focusResults = () =>
    window.setTimeout(() => {
      document.getElementById("catalog-results")?.focus();
    }, 0);

  return (
    <nav className="catalog-pager" aria-label="Catalog pages">
      {current > 1 ? (
        <Link
          className="button button-secondary"
          aria-label="Previous page"
          href={destination(current - 1)}
          onNavigate={focusResults}
        >
          <ChevronLeft aria-hidden="true" />
          <span className="compact-text">Previous</span>
        </Link>
      ) : (
        <button
          className="button button-secondary"
          aria-label="Previous page"
          disabled
        >
          <ChevronLeft aria-hidden="true" />
          <span className="compact-text">Previous</span>
        </button>
      )}
      <span className="compact-page">
        Page {current} of {count}
      </span>
      {pages.map((page) =>
        page === current ? (
          <span
            className="button button-primary page-number"
            aria-current="page"
            aria-label={`Page ${page}`}
            key={page}
          >
            {page}
          </span>
        ) : (
          <Link
            className="button button-secondary page-number"
            aria-label={`Page ${page}`}
            href={destination(page)}
            key={page}
            onNavigate={focusResults}
          >
            {page}
          </Link>
        ),
      )}
      {current < count ? (
        <Link
          className="button button-secondary"
          aria-label="Next page"
          href={destination(current + 1)}
          onNavigate={focusResults}
        >
          <span className="compact-text">Next</span>
          <ChevronRight aria-hidden="true" />
        </Link>
      ) : (
        <button
          className="button button-secondary"
          aria-label="Next page"
          disabled
        >
          <span className="compact-text">Next</span>
          <ChevronRight aria-hidden="true" />
        </button>
      )}
    </nav>
  );
}
