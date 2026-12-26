import Form from "next/form";
import Image from "next/image";
import Link from "next/link";

import {
  privateMarketplaceRequest,
  publicUploadOrigin,
} from "@/features/marketplace/api";
import {
  bdt,
  categoryName,
  equipmentPath,
  locationLabel,
  queryString,
  rentalUnits,
  type Data,
  type EquipmentSummary,
  type Page,
} from "@/features/marketplace/equipment";
import {
  listingHref,
  listingStatuses,
  type Listing,
  type ListingQuery,
  type ListingRole,
} from "@/features/marketplace/workspace";
import { ListingForm } from "./listing-form";
import { WorkspaceRecordAction } from "./record-actions";
import {
  ListingStatusLabel,
  RecordName,
  WorkspaceFailure,
  WorkspacePager,
  WorkspaceTable,
} from "./records";

export async function WorkspaceListings({
  role,
  query,
}: {
  role: ListingRole;
  query: ListingQuery;
}) {
  const endpoint =
    `/api/${role}/equipment${queryString({ ...query, page: String(query.page), pageSize: "5" })}` as const;
  const admin = role === "admin";
  const [result, pending] = await Promise.all([
    privateMarketplaceRequest<Page<Listing>>(endpoint),
    admin
      ? privateMarketplaceRequest<Page<Listing>>(
          "/api/admin/equipment?status=pending&pageSize=1",
        )
      : null,
  ]);
  const path = `/dashboard/${role}/equipment`;
  const add = "/dashboard/owner/add-equipment";
  const filtered = Boolean(query.q || query.status);
  const nextReview = pending?.ok ? pending.value.data[0]?.id : undefined;

  return (
    <section
      className="dashboard-panel"
      aria-label={admin ? "Equipment inventory" : "Your equipment inventory"}
    >
      <div className="workspace-toolbar">
        <Form
          action={path}
          className="workspace-filters"
          scroll={false}
          key={`${query.q}:${query.status}`}
        >
          <label className="form-field">
            Search equipment
            <input
              name="q"
              type="search"
              maxLength={120}
              defaultValue={query.q}
            />
          </label>
          <label className="form-field">
            Listing status
            <select name="status" defaultValue={query.status}>
              <option value="">All statuses</option>
              {Object.entries(listingStatuses).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <button className="button button-secondary" type="submit">
            Search
          </button>
        </Form>
        {admin ? (
          <Link
            className="button button-secondary"
            href={
              nextReview
                ? listingHref(role, query, nextReview)
                : listingHref(role, { q: "", status: "pending", page: 1 })
            }
          >
            {nextReview ? "Review pending" : "Pending listings"}
          </Link>
        ) : (
          <Link className="button button-primary" href={add}>
            Add equipment
          </Link>
        )}
      </div>
      {result.ok && result.value.data.length ? (
        <p className="workspace-order">Newest first</p>
      ) : null}
      {!result.ok ? (
        <WorkspaceFailure error={result.error} />
      ) : result.value.data.length ? (
        <WorkspaceTable
          label={admin ? "All equipment records" : "My equipment records"}
          columns={
            admin
              ? [
                  "Equipment",
                  "Owner",
                  "Category",
                  "Rental rate",
                  "Qty",
                  "Status",
                  "Actions",
                ]
              : [
                  "Equipment",
                  "Category",
                  "Rental rate",
                  "Qty",
                  "Status",
                  "Actions",
                ]
          }
          rows={result.value.data.map((item) => ({
            id: item.id,
            cells: [
              <RecordName
                key="name"
                image={item.image}
                name={item.name}
                id={item.id}
              />,
              ...(admin ? [item.owner] : []),
              categoryName(item.category),
              <span key="rate" className="workspace-rate">
                {bdt(item.price)} / {rentalUnits[item.rentalType]}
              </span>,
              item.units,
              <ListingStatusLabel key="status" status={item.status} />,
              <div key="actions" className="workspace-actions">
                <Link
                  className="button button-secondary"
                  href={listingHref(role, query, item.id)}
                  prefetch={false}
                  aria-label={`${admin ? "Review" : "Details for"} ${item.name}`}
                >
                  {admin ? "Review" : "Details"}
                </Link>
                {!admin ? (
                  <Link
                    className="button button-secondary"
                    href={listingHref(role, query, item.id, true)}
                    prefetch={false}
                    aria-label={`Edit ${item.name}`}
                  >
                    Edit
                  </Link>
                ) : null}
                <WorkspaceRecordAction
                  role={role}
                  kind="delete"
                  record={{
                    id: item.id,
                    name: item.name,
                    owner: item.owner,
                    revision: item.revision,
                  }}
                />
              </div>,
            ],
          }))}
        />
      ) : (
        <div className="workspace-empty">
          <h2>
            {result.value.pagination.totalItems
              ? "No equipment on this page"
              : filtered
                ? "No matching equipment"
                : "No equipment yet"}
          </h2>
          {filtered ? (
            <Link href={path} className="button button-secondary">
              Clear filters
            </Link>
          ) : null}
        </div>
      )}
      {result.ok ? (
        <WorkspacePager
          pagination={result.value.pagination}
          href={(page) => listingHref(role, { ...query, page })}
        />
      ) : null}
    </section>
  );
}

export async function WorkspaceListing({
  role,
  id,
  query,
  edit,
}: {
  role: ListingRole;
  id: string;
  query: ListingQuery;
  edit: boolean;
}) {
  const path = listingHref(role, query);
  const result = await privateMarketplaceRequest<Data<Listing>>(
    `/api/${role}/equipment/${id}`,
  );
  if (!result.ok) return <WorkspaceFailure error={result.error} back={path} />;
  const { data: listing } = result.value;
  if (edit)
    return (
      <ListingForm
        key={`${id}:${listing.revision}`}
        listing={listing}
        role={role}
        owner={listing.owner}
        uploadOrigin={publicUploadOrigin()}
        back={path}
      />
    );
  const { name, owner, revision } = listing;
  const record = { id, name, owner, revision };
  const admin = role === "admin";

  return (
    <section className="dashboard-panel workspace-detail">
      <Link className="text-link" href={`${path}#record-${id}`}>
        Back to {admin ? "all equipment" : "my equipment"}
      </Link>
      <div className="workspace-detail-grid">
        <div className="workspace-large-photo">
          <Image
            src={listing.image.src}
            alt={listing.image.alt}
            fill
            sizes="(min-width: 1280px) 36vw, (min-width: 768px) 44vw, 90vw"
          />
        </div>
        <div className="workspace-detail-copy">
          <p className="workspace-reference">{id}</p>
          <h2>{name}</h2>
          <ListingStatusLabel status={listing.status} />
          <dl className="workspace-facts">
            <div>
              <dt>Category</dt>
              <dd>{categoryName(listing.category)}</dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd>
                {listing.area}, {listing.city}
              </dd>
            </div>
            <div>
              <dt>Rental rate</dt>
              <dd>
                {bdt(listing.price)} / {rentalUnits[listing.rentalType]}
              </dd>
            </div>
            <div>
              <dt>Quantity</dt>
              <dd>{listing.units}</dd>
            </div>
            <div>
              <dt>Brand</dt>
              <dd>{listing.brand}</dd>
            </div>
            <div>
              <dt>Model</dt>
              <dd>{listing.model}</dd>
            </div>
            <div>
              <dt>Condition</dt>
              <dd>{listing.condition}</dd>
            </div>
            <div>
              <dt>Owner</dt>
              <dd>{owner}</dd>
            </div>
          </dl>
          {listing.moderation?.reason ? (
            <div className="workspace-review-reason">
              <h3>Rejection reason</h3>
              <p>{listing.moderation.reason}</p>
            </div>
          ) : null}
          <div className="workspace-actions">
            {admin && listing.status !== "approved" ? (
              <WorkspaceRecordAction
                role={role}
                kind="approve"
                record={record}
              />
            ) : null}
            {admin ? (
              <WorkspaceRecordAction
                role={role}
                kind="reject"
                record={record}
              />
            ) : null}
            <Link
              className="button button-secondary"
              href={listingHref(role, query, id, true)}
            >
              Edit listing
            </Link>
            <WorkspaceRecordAction
              role={role}
              kind="delete"
              record={record}
              back={path}
            />
          </div>
        </div>
      </div>
      <div className="workspace-detail-text">
        <h3>Description</h3>
        <p>{listing.description}</p>
      </div>
      <div className="workspace-detail-text">
        <h3>Rental terms</h3>
        <p>{listing.terms}</p>
      </div>
    </section>
  );
}

function favoritesHref(page: number) {
  return `/dashboard/customer/favorites${queryString({ page: page > 1 ? String(page) : "" })}`;
}

export async function WorkspaceFavorites({ page }: { page: number }) {
  const result = await privateMarketplaceRequest<Page<EquipmentSummary>>(
    `/api/customer/favorites?page=${page}&pageSize=5`,
  );
  if (!result.ok) return <WorkspaceFailure error={result.error} />;
  const { data, pagination } = result.value;
  return (
    <section className="dashboard-panel" aria-label="Saved equipment">
      {data.length ? (
        <WorkspaceTable
          label="Favorite equipment"
          columns={["Equipment", "Location", "Daily rate", "Actions"]}
          rows={data.map((item) => ({
            id: item.id,
            cells: [
              <RecordName
                key="name"
                image={item.image}
                name={item.name}
                id={item.id}
              />,
              locationLabel(item),
              <span key="rate" className="workspace-rate">
                {bdt(item.dailyRate)} / day
              </span>,
              <div key="actions" className="workspace-actions">
                <Link
                  className="button button-secondary"
                  aria-label={`View details for ${item.name}`}
                  href={equipmentPath(item.id, undefined, favoritesHref(page))}
                  prefetch={false}
                >
                  View details
                </Link>
                <WorkspaceRecordAction
                  role="customer"
                  kind="remove"
                  record={{ id: item.id, name: item.name }}
                />
              </div>,
            ],
          }))}
        />
      ) : (
        <div className="workspace-empty">
          <h2>
            {pagination.totalItems
              ? "No favorites on this page"
              : "No favorites yet"}
          </h2>
          <Link className="button button-primary" href="/equipment">
            Browse equipment
          </Link>
        </div>
      )}
      <WorkspacePager pagination={pagination} href={favoritesHref} />
    </section>
  );
}
