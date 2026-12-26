"use client";

import { usePathname, useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";

import {
  profileForm,
  type AccountProfile,
  type ProfileFields,
} from "@/features/dashboard/profile";
import { authClient } from "@/lib/auth-client";
import { roleLabel } from "@/lib/identity";
import { WorkspaceAvatar } from "./workspace-avatar";
import { useWorkspaceFeedback } from "./feedback";

const labels = {
  name: "Full name",
  image: "Profile photo URL",
  phone: "Phone number",
  address: "Address",
} satisfies Record<keyof ProfileFields, string>;

function editableValues(profile: AccountProfile): ProfileFields {
  return {
    name: profile.name,
    image: profile.image ?? "",
    phone: profile.phone ?? "",
    address: profile.address ?? "",
  };
}

export function WorkspaceProfileForm({ profile }: { profile: AccountProfile }) {
  const router = useRouter();
  const path = usePathname();
  const announce = useWorkspaceFeedback();
  const form = useRef<HTMLFormElement>(null);
  const saving = useRef(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(() => editableValues(profile));
  const [draft, setDraft] = useState(saved);
  const [errors, setErrors] = useState<
    Partial<Record<keyof ProfileFields, string[]>>
  >({});
  const [failed, setFailed] = useState(false);
  const fields = Object.keys(labels) as (keyof ProfileFields)[];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving.current) return;
    setFailed(false);
    announce("", path);
    const parsed = profileForm.safeParse(draft);
    if (!parsed.success) {
      const nextErrors = parsed.error.flatten().fieldErrors;
      setErrors(nextErrors);
      const first = fields.find((name) => nextErrors[name]?.length);
      requestAnimationFrame(() => {
        const field = first && form.current?.elements.namedItem(first);
        if (field instanceof HTMLElement) field.focus();
      });
      return;
    }

    setErrors({});
    saving.current = true;
    setBusy(true);
    try {
      const { error } = await authClient.updateUser({
        ...parsed.data,
        image: parsed.data.image || null,
      });
      if (error) {
        setFailed(true);
        return;
      }
      setSaved(parsed.data);
      setDraft(parsed.data);
      announce("Changes saved.", path);
      router.refresh();
    } catch {
      setFailed(true);
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return (
    <section
      className="dashboard-panel dashboard-profile"
      aria-label="Account details"
    >
      <div className="dashboard-profile-identity">
        <WorkspaceAvatar name={saved.name} image={saved.image} />
        <div>
          <strong>{saved.name}</strong>
          <p>{roleLabel[profile.role]}</p>
        </div>
      </div>
      <form
        className="dashboard-profile-form"
        ref={form}
        onSubmit={submit}
        noValidate
      >
        <label className="form-field">
          Full name
          <input
            name="name"
            autoComplete="name"
            maxLength={100}
            required
            disabled={busy}
            value={draft.name}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "profile-name-error" : undefined}
            onChange={(event) =>
              setDraft({ ...draft, name: event.target.value })
            }
          />
          {errors.name ? (
            <span className="field-error" id="profile-name-error">
              {errors.name[0]}
            </span>
          ) : null}
        </label>
        <label className="form-field">
          Email
          <input
            type="email"
            autoComplete="email"
            readOnly
            value={profile.email}
          />
        </label>
        {fields
          .filter((name) => name !== "name")
          .map((name) => {
            const error = errors[name]?.[0];
            const props = {
              name,
              value: draft[name],
              disabled: busy,
              "aria-invalid": Boolean(error),
              "aria-describedby": error ? `profile-${name}-error` : undefined,
              onChange: (event: { target: { value: string } }) =>
                setDraft({ ...draft, [name]: event.target.value }),
            };
            return (
              <label className="form-field" key={name}>
                {labels[name]}
                {name === "address" ? (
                  <textarea
                    {...props}
                    autoComplete="street-address"
                    maxLength={300}
                    rows={3}
                  />
                ) : (
                  <input
                    {...props}
                    type={name === "image" ? "url" : "tel"}
                    autoComplete={name === "image" ? "photo" : "tel"}
                    maxLength={name === "image" ? 2048 : 32}
                  />
                )}
                {error ? (
                  <span className="field-error" id={`profile-${name}-error`}>
                    {error}
                  </span>
                ) : null}
              </label>
            );
          })}
        {failed ? (
          <p className="field-error" role="alert">
            We couldn’t save your profile. Your edits are still here.
          </p>
        ) : null}
        <div className="workspace-actions">
          <button
            className="button button-secondary"
            type="button"
            disabled={busy}
            onClick={() => {
              setDraft(saved);
              setErrors({});
              setFailed(false);
            }}
          >
            Cancel
          </button>
          <button
            className="button button-primary"
            type="submit"
            disabled={busy}
          >
            {busy ? "Saving…" : failed ? "Try again" : "Save changes"}
          </button>
        </div>
      </form>
    </section>
  );
}
