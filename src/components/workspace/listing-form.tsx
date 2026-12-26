"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { createEquipment, editEquipment } from "@/features/marketplace/actions";
import {
  categories,
  rentalTypes,
  type Category,
  type Data,
  type RentalType,
} from "@/features/marketplace/equipment";
import {
  marketplaceResponse,
  serviceError,
  type MarketplaceError,
} from "@/features/marketplace/response";
import {
  maxPhotoSize,
  photoTypes,
  listingStatuses,
  type Listing,
  type ListingFields,
  type ListingPhoto,
  type ListingRole,
} from "@/features/marketplace/workspace";
import { useWorkspaceFeedback } from "./feedback";
import { ListingStatusLabel } from "./records";

type PhotoDraft = { file: File; preview: string };
const textFields = [
  { key: "brand", label: "Brand", max: 100 },
  { key: "model", label: "Model", max: 100 },
  { key: "condition", label: "Condition", max: 100 },
] as const;

export function ListingForm({
  listing,
  role,
  owner,
  uploadOrigin,
  back,
}: {
  listing?: Listing;
  role: ListingRole;
  owner: string;
  uploadOrigin?: string;
  back: string;
}) {
  const router = useRouter();
  const announce = useWorkspaceFeedback();
  const [draft, setDraft] = useState<PhotoDraft>();
  const [photo, setPhoto] = useState<ListingPhoto>();
  const [photoError, setPhotoError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<MarketplaceError>();
  const photoInput = useRef<HTMLInputElement>(null);
  const working = useRef(false);
  const preview = draft?.preview;

  useEffect(() => {
    if (preview) return () => URL.revokeObjectURL(preview);
  }, [preview]);

  async function upload(candidate: PhotoDraft) {
    if (working.current) return;
    if (!uploadOrigin) {
      setPhotoError(
        "Photo uploads are temporarily unavailable. Try again later.",
      );
      return;
    }
    working.current = true;
    setUploading(true);
    setPhotoError("");
    try {
      const auth = await fetch("/api/auth/token", {
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(8000),
      });
      const token = auth.ok ? (await auth.json()).token : null;
      if (typeof token !== "string" || !token) {
        setPhotoError("Log in again to upload a photo.");
        return;
      }
      const response = await fetch(
        `${uploadOrigin}/api/${role}/equipment/photos`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": candidate.file.type,
          },
          body: candidate.file,
          credentials: "omit",
          redirect: "error",
          signal: AbortSignal.timeout(20000),
        },
      );
      const result = await marketplaceResponse<Data<ListingPhoto>>(response);
      if (result.ok) setPhoto(result.value.data);
      else setPhotoError(result.error.message);
    } catch {
      setPhotoError("We couldn’t upload the photo. Try again.");
    } finally {
      working.current = false;
      setUploading(false);
    }
  }

  function selectPhoto(file?: File) {
    if (!file || working.current) return;
    if (
      file.size > maxPhotoSize ||
      !file.size ||
      !photoTypes.includes(file.type)
    ) {
      setPhotoError("Choose a JPEG, PNG or WebP image up to 5 MB.");
      return;
    }
    const candidate = { file, preview: URL.createObjectURL(file) };
    setDraft(candidate);
    setPhoto(undefined);
    void upload(candidate);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (working.current) return;
    if (
      (!listing || draft) &&
      (!photo || Date.parse(photo.expiresAt) <= Date.now())
    ) {
      setPhotoError(
        draft
          ? "Upload the selected photo before saving."
          : "Choose an equipment photo.",
      );
      photoInput.current?.focus();
      return;
    }

    const form = event.currentTarget;
    const data = new FormData(form);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    const fields: ListingFields = {
      name: text("name"),
      category: text("category") as Category,
      area: text("area"),
      city: text("city"),
      brand: text("brand"),
      model: text("model"),
      condition: text("condition"),
      units: Number(text("units")),
      description: text("description"),
      price: Number(text("price")),
      rentalType: text("rentalType") as RentalType,
      terms: text("terms"),
    };
    working.current = true;
    setSaving(true);
    setSaveError(undefined);
    const result = await (
      listing
        ? editEquipment(role, listing.id, {
            ...fields,
            revision: listing.revision,
            ...(photo ? { photoId: photo.photoId } : {}),
          })
        : createEquipment({ ...fields, photoId: photo!.photoId })
    ).catch(() => serviceError());
    working.current = false;
    setSaving(false);

    if (result.ok) {
      const item = result.value.data;
      announce(
        listing
          ? `Changes saved. ${item.name} is ${listingStatuses[item.status].toLowerCase()}.`
          : "Listing submitted for review.",
        back,
      );
      router.push(back);
      return;
    }
    if (result.error.code === "PHOTO_UNAVAILABLE") {
      setPhoto(undefined);
      setPhotoError(result.error.message);
      requestAnimationFrame(() => photoInput.current?.focus());
      return;
    }
    setSaveError(result.error);
    const field = result.error.details[0]?.field;
    if (field)
      requestAnimationFrame(() => {
        const input = form.elements.namedItem(field);
        if (input instanceof HTMLElement) input.focus();
      });
  }

  function fieldError(name: string) {
    return saveError?.details.find(({ field }) => field === name)?.message;
  }

  function errorProps(name: string) {
    const message = fieldError(name);
    return {
      "aria-labelledby": `listing-${name}-label`,
      "aria-invalid": Boolean(message),
      "aria-describedby": message ? `listing-${name}-error` : undefined,
    };
  }

  function errorText(name: string) {
    const message = fieldError(name);
    return message ? (
      <span className="field-error" id={`listing-${name}-error`}>
        {message}
      </span>
    ) : null;
  }

  const picture = preview ?? listing?.image.src;
  return (
    <form className="dashboard-panel listing-form" onSubmit={save}>
      <div className="listing-form-grid">
        <fieldset className="listing-fields" disabled={saving}>
          <label className="form-field">
            <span id="listing-name-label">Equipment name</span>
            <input
              name="name"
              required
              maxLength={120}
              defaultValue={listing?.name}
              {...errorProps("name")}
            />
            {errorText("name")}
          </label>
          <label className="form-field">
            <span id="listing-category-label">Category</span>
            <select
              name="category"
              required
              defaultValue={listing?.category ?? ""}
              {...errorProps("category")}
            >
              <option value="" disabled>
                Select a category
              </option>
              {categories.map(({ key, name }) => (
                <option value={key} key={key}>
                  {name}
                </option>
              ))}
            </select>
            {errorText("category")}
          </label>
          <fieldset className="listing-location">
            <legend>Location</legend>
            <div className="listing-field-pair">
              <label className="form-field">
                <span id="listing-area-label">Area</span>
                <input
                  name="area"
                  required
                  maxLength={80}
                  defaultValue={listing?.area}
                  {...errorProps("area")}
                />
                {errorText("area")}
              </label>
              <label className="form-field">
                <span id="listing-city-label">City</span>
                <input
                  name="city"
                  required
                  maxLength={80}
                  defaultValue={listing?.city}
                  {...errorProps("city")}
                />
                {errorText("city")}
              </label>
            </div>
          </fieldset>
          <div className="listing-field-pair">
            {textFields.map(({ key, label, max }) => (
              <label className="form-field" key={key}>
                <span id={`listing-${key}-label`}>{label}</span>
                <input
                  name={key}
                  required
                  maxLength={max}
                  defaultValue={listing?.[key]}
                  {...errorProps(key)}
                />
                {errorText(key)}
              </label>
            ))}
            <label className="form-field">
              <span id="listing-units-label">Available quantity</span>
              <input
                name="units"
                type="number"
                min={0}
                max={999}
                required
                defaultValue={listing?.units ?? 1}
                {...errorProps("units")}
              />
              {errorText("units")}
            </label>
          </div>
          <label className="form-field">
            <span id="listing-description-label">Description</span>
            <textarea
              name="description"
              rows={4}
              maxLength={3000}
              required
              defaultValue={listing?.description}
              {...errorProps("description")}
            />
            {errorText("description")}
          </label>
          <div className="listing-field-pair">
            <label className="form-field">
              <span id="listing-price-label">Rental price (BDT)</span>
              <input
                name="price"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                max={9999999}
                required
                defaultValue={listing?.price}
                {...errorProps("price")}
              />
              {errorText("price")}
            </label>
            <label className="form-field">
              <span id="listing-rentalType-label">Rental type</span>
              <select
                name="rentalType"
                required
                defaultValue={listing?.rentalType ?? "daily"}
                {...errorProps("rentalType")}
              >
                {rentalTypes.map((type) => (
                  <option value={type} key={type}>
                    {type[0].toUpperCase() + type.slice(1)}
                  </option>
                ))}
              </select>
              {errorText("rentalType")}
            </label>
          </div>
          <label className="form-field">
            <span id="listing-terms-label">Rental terms</span>
            <textarea
              name="terms"
              rows={4}
              maxLength={3000}
              required
              defaultValue={listing?.terms}
              {...errorProps("terms")}
            />
            {errorText("terms")}
          </label>
        </fieldset>
        <section
          className="listing-photo"
          aria-labelledby="listing-photo-heading"
        >
          <h2 id="listing-photo-heading">Equipment photo</h2>
          <div className="workspace-large-photo">
            {picture ? (
              <Image
                src={picture}
                alt={
                  preview
                    ? "Selected equipment photo"
                    : (listing?.image.alt ?? "Equipment photo")
                }
                unoptimized={Boolean(preview)}
                fill
                sizes="(min-width: 1280px) 26vw, (min-width: 768px) 44vw, 90vw"
              />
            ) : (
              <p>Choose one clear photo of the equipment.</p>
            )}
          </div>
          <label className="listing-photo-picker">
            <input
              ref={photoInput}
              className="sr-only"
              type="file"
              accept={photoTypes.join(",")}
              aria-describedby={
                photoError ? "equipment-photo-error" : "equipment-photo-help"
              }
              aria-invalid={Boolean(photoError)}
              disabled={saving || uploading}
              onChange={(event) => {
                selectPhoto(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
            <span className="button button-secondary">
              {listing || draft ? "Replace photo" : "Choose photo"}
            </span>
          </label>
          <p id="equipment-photo-help">JPEG, PNG or WebP. Up to 5 MB.</p>
          {uploading || photo ? (
            <p role="status">
              {uploading ? "Uploading photo…" : "Photo uploaded."}
            </p>
          ) : null}
          {photoError ? (
            <p id="equipment-photo-error" className="field-error" role="alert">
              {photoError}
            </p>
          ) : null}
          {draft && !uploading && !photo && photoError ? (
            <button
              className="button button-secondary"
              type="button"
              onClick={() => void upload(draft)}
            >
              Retry upload
            </button>
          ) : null}
          {draft && listing && !uploading && !saving ? (
            <button
              className="button button-secondary"
              type="button"
              onClick={() => {
                setDraft(undefined);
                setPhoto(undefined);
                setPhotoError("");
              }}
            >
              Keep saved photo
            </button>
          ) : null}
          <dl className="workspace-facts">
            <div>
              <dt>Owner</dt>
              <dd>{owner}</dd>
            </div>
            <div>
              <dt>{listing ? "Listing status" : "Status after submission"}</dt>
              <dd>
                <ListingStatusLabel status={listing?.status ?? "pending"} />
              </dd>
            </div>
          </dl>
        </section>
      </div>
      {saveError ? (
        <p className="field-error" role="alert">
          {saveError.message}
        </p>
      ) : null}
      <div className="workspace-actions listing-form-actions">
        <Link className="button button-secondary" href={back}>
          Cancel
        </Link>
        {saveError?.code === "LISTING_CHANGED" ? (
          <button
            className="button button-secondary"
            type="button"
            onClick={() => router.refresh()}
          >
            Reload listing
          </button>
        ) : null}
        <button
          className="button button-primary"
          type="submit"
          disabled={saving || uploading}
        >
          {saving ? "Saving…" : listing ? "Save changes" : "Submit for review"}
        </button>
      </div>
    </form>
  );
}
