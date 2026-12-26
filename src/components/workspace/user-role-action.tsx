"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";

import { rememberAccountNotice } from "@/components/site/account-notice";
import { Dialog } from "@/components/ui/dialog";
import { changeUserRole } from "@/features/dashboard/actions";
import type { RoleChange, WorkspaceUser } from "@/features/dashboard/users";
import {
  serviceError,
  type MarketplaceError,
} from "@/features/marketplace/response";
import { dashboardHref, isRole, roleLabel, roles } from "@/lib/identity";

const RoleFeedback = createContext<(result: RoleChange) => void>(
  () => undefined,
);

export function UserRoleFeedback({ children }: { children: ReactNode }) {
  const [changed, setChanged] = useState<RoleChange>();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (changed) heading.current?.focus();
  }, [changed]);

  return (
    <RoleFeedback.Provider value={setChanged}>
      {changed ? (
        <section className="role-result" aria-label="Role change result">
          <h2 ref={heading} tabIndex={-1}>
            {changed.user.name} now has the {roleLabel[changed.user.role]} role.
          </h2>
          <dl className="workspace-facts">
            <div>
              <dt>Previous role</dt>
              <dd>{roleLabel[changed.previousRole]}</dd>
            </div>
            <div>
              <dt>New role</dt>
              <dd>{roleLabel[changed.user.role]}</dd>
            </div>
            <div>
              <dt>Changed by</dt>
              <dd>{changed.changedBy.name}</dd>
            </div>
          </dl>
          <button
            className="button button-secondary"
            type="button"
            onClick={() => {
              setChanged(undefined);
              document.getElementById("dashboard-heading")?.focus();
            }}
          >
            Back to users
          </button>
        </section>
      ) : null}
      {children}
    </RoleFeedback.Provider>
  );
}

export function UserRoleAction({ user }: { user: WorkspaceUser }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        type="button"
        className="button button-secondary"
        aria-haspopup="dialog"
        aria-label={`Change role for ${user.name}`}
        ref={trigger}
        onClick={() => setOpen(true)}
      >
        Change role
      </button>
      {open ? (
        <RoleDialog
          user={user}
          trigger={trigger}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}

function RoleDialog({
  user,
  trigger,
  onClose,
}: {
  user: WorkspaceUser;
  trigger: React.RefObject<HTMLButtonElement | null>;
  onClose: () => void;
}) {
  const router = useRouter();
  const showResult = useContext(RoleFeedback);
  const safeAction = useRef<HTMLButtonElement>(null);
  const inFlight = useRef(false);
  const [original] = useState(user);
  const [role, setRole] = useState(original.role);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<MarketplaceError>();
  const stale =
    error?.code === "ROLE_CHANGED" ||
    error?.status === 404 ||
    user.roleVersion !== original.roleVersion;
  const denied = error?.status === 401 || error?.status === 403;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || stale || denied || role === original.role) return;
    inFlight.current = true;
    setBusy(true);
    setError(undefined);
    const result = await changeUserRole({
      id: original.id,
      role,
      expectedRoleVersion: original.roleVersion,
    }).catch(() => serviceError("We couldn’t change the role. Try again."));
    inFlight.current = false;
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onClose();
    const change = result.value.data;
    if (change.user.isCurrentUser && change.user.role !== "admin") {
      rememberAccountNotice("role");
      router.replace(dashboardHref(change.user.role));
      return;
    }
    if (change.changed) showResult(change);
    router.refresh();
  }

  return (
    <Dialog
      title="Change role"
      trigger={trigger}
      onClose={onClose}
      initialFocus={safeAction}
      dismissible={!busy}
    >
      <form className="record-confirmation" onSubmit={submit}>
        <p>
          <strong>{original.name}</strong>
          <br />
          {original.email}
        </p>
        <p>
          Current role is <strong>{roleLabel[original.role]}</strong>.
        </p>
        <label className="form-field">
          New role
          <select
            value={role}
            disabled={busy || stale || denied}
            onChange={(event) => {
              const value = event.target.value;
              if (isRole(value)) setRole(value);
              setError(undefined);
            }}
          >
            {roles.map((option) => (
              <option key={option} value={option}>
                {roleLabel[option]}
              </option>
            ))}
          </select>
        </label>
        {role !== original.role ? (
          <p className="role-warning">
            {original.isCurrentUser ? "You’ll" : `${original.name} will`} move
            to the {roleLabel[role]} workspace and lose access to the{" "}
            {roleLabel[original.role]} workspace. Existing listings, rentals,
            payments and reservations keep their owners and status. An Admin can
            restore the previous role.
          </p>
        ) : null}
        {error || stale ? (
          <p className="field-error" role="alert">
            {stale
              ? "This user’s role has changed or the account is unavailable. Reload the user and confirm again."
              : error?.message}
          </p>
        ) : null}
        <div className="dialog-actions">
          <button
            type="button"
            className="button button-secondary"
            ref={safeAction}
            onClick={onClose}
            disabled={busy}
          >
            Cancel
          </button>
          {stale || denied ? (
            <button
              type="button"
              className="button button-primary"
              onClick={() => {
                onClose();
                router.refresh();
              }}
            >
              Reload {denied ? "workspace" : "user"}
            </button>
          ) : (
            <button
              type="submit"
              className="button button-primary"
              disabled={busy || role === original.role}
            >
              {busy
                ? "Changing role…"
                : role === original.role
                  ? "Change role"
                  : `Change to ${roleLabel[role]}`}
            </button>
          )}
        </div>
      </form>
    </Dialog>
  );
}
