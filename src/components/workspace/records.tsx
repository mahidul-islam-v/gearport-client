import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { RetryListings } from "@/components/marketplace/retry-listings";
import type {
  EquipmentImage,
  Pagination,
} from "@/features/marketplace/equipment";
import type { MarketplaceError } from "@/features/marketplace/response";
import {
  listingStatuses,
  type ListingStatus,
} from "@/features/marketplace/workspace";

export function ListingStatusLabel({ status }: { status: ListingStatus }) {
  return (
    <span className="listing-status" data-status={status}>
      {listingStatuses[status]}
    </span>
  );
}

export function RecordName({
  image,
  name,
  id,
}: {
  image: EquipmentImage;
  name: string;
  id: string;
}) {
  return (
    <div className="record-name">
      <Image src={image.src} alt="" width={56} height={56} />
      <div>
        <strong>{name}</strong>
        <small>{id}</small>
      </div>
    </div>
  );
}

export function WorkspaceTable({
  label,
  columns,
  rows,
  sort,
}: {
  label: string;
  columns: string[];
  rows: { id: string; cells: ReactNode[] }[];
  sort?: { column: string; direction: "ascending" | "descending" };
}) {
  return (
    <div
      className="workspace-table-scroll"
      role="region"
      aria-label={label}
      tabIndex={0}
    >
      <table className="workspace-table" role="table" aria-label={label}>
        <thead role="rowgroup">
          <tr role="row">
            {columns.map((label) => (
              <th
                key={label}
                role="columnheader"
                scope="col"
                aria-sort={sort?.column === label ? sort.direction : undefined}
              >
                {label}
                {sort?.column === label && (
                  <span aria-hidden="true">
                    {sort.direction === "descending" ? " ↓" : " ↑"}
                  </span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {rows.map(({ id, cells }) => (
            <tr role="row" key={id} id={`record-${id}`} tabIndex={-1}>
              {cells.map((cell, index) => (
                <td role="cell" key={columns[index]}>
                  <span className="record-field-label" aria-hidden="true">
                    {columns[index]}
                  </span>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function WorkspacePager({
  pagination,
  href,
}: {
  pagination: Pagination;
  href: (page: number) => string;
}) {
  if (!pagination.totalItems) return null;
  const { page, pageSize, totalPages, totalItems } = pagination;
  const first = (page - 1) * pageSize + 1;
  return (
    <nav className="workspace-pager" aria-label="Results pages">
      <p role="status">
        {page <= totalPages
          ? `${first}–${Math.min(page * pageSize, totalItems)} of ${totalItems}`
          : `0 of ${totalItems} on this page`}
      </p>
      <div className="workspace-actions">
        {page > 1 ? (
          <Link
            className="button button-secondary"
            href={href(Math.min(page - 1, totalPages))}
            aria-label="Previous page"
          >
            Prev
          </Link>
        ) : (
          <button type="button" className="button button-secondary" disabled>
            Prev
          </button>
        )}
        {page < totalPages ? (
          <Link
            className="button button-secondary"
            href={href(page + 1)}
            aria-label="Next page"
          >
            Next
          </Link>
        ) : (
          <button type="button" className="button button-secondary" disabled>
            Next
          </button>
        )}
      </div>
    </nav>
  );
}

export function WorkspaceFailure({
  error,
  back,
}: {
  error: MarketplaceError;
  back?: string;
}) {
  const heading =
    error.status === 404
      ? "Listing unavailable"
      : error.status === 403
        ? "Access restricted"
        : "We couldn’t load this information";
  return (
    <section className="dashboard-panel">
      <h2>{heading}</h2>
      <p role="status">{error.message}</p>
      <div className="workspace-actions">
        {error.status !== 404 && error.status !== 403 ? (
          <RetryListings />
        ) : null}
        {back ? (
          <Link className="button button-secondary" href={back}>
            Back to list
          </Link>
        ) : null}
      </div>
    </section>
  );
}
