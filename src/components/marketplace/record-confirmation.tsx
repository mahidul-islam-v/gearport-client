"use client";

import { useRef, useState, type FormEvent, type RefObject } from "react";

import { Dialog } from "@/components/ui/dialog";
import {
  serviceError,
  type MarketplaceError,
  type MarketplaceResult,
} from "@/features/marketplace/response";

export function RecordConfirmation({
  title,
  description,
  cancel = "Cancel",
  action,
  busyLabel,
  destructive = true,
  reasonRequired = false,
  trigger,
  onClose,
  onReload,
  onConfirm,
  onSuccess,
}: {
  title: string;
  description: string;
  cancel?: string;
  action: string;
  busyLabel: string;
  destructive?: boolean;
  reasonRequired?: boolean;
  trigger: RefObject<HTMLElement | null>;
  onClose: () => void;
  onReload?: () => void;
  onConfirm: (reason: string) => Promise<MarketplaceResult<unknown>>;
  onSuccess: () => void;
}) {
  const safeAction = useRef<HTMLButtonElement>(null);
  const reasonField = useRef<HTMLTextAreaElement>(null);
  const inFlight = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<MarketplaceError>();
  const [reason, setReason] = useState("");
  const reasonError = error?.details.find(
    ({ field }) => field === "reason",
  )?.message;
  const stale = error?.code === "LISTING_CHANGED";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    if (reasonRequired && !reason.trim()) {
      const message = "Enter a reason for rejection.";
      setError({
        status: 400,
        code: "INVALID_REQUEST",
        message,
        details: [{ field: "reason", message }],
      });
      reasonField.current?.focus();
      return;
    }
    inFlight.current = true;
    setBusy(true);
    setError(undefined);
    const result = await onConfirm(reason.trim()).catch(() => serviceError());
    inFlight.current = false;
    setBusy(false);
    if (result.ok) {
      onClose();
      onSuccess();
    } else {
      setError(result.error);
    }
  }

  return (
    <Dialog
      title={title}
      trigger={trigger}
      onClose={onClose}
      initialFocus={safeAction}
      dismissible={!busy}
    >
      <form className="record-confirmation" onSubmit={submit}>
        <p>{description}</p>
        {reasonRequired ? (
          <label className="form-field">
            Reason for rejection
            <textarea
              ref={reasonField}
              value={reason}
              rows={4}
              required
              maxLength={500}
              disabled={busy}
              aria-invalid={Boolean(reasonError)}
              aria-describedby={reasonError ? "rejection-error" : undefined}
              onChange={(event) => setReason(event.target.value)}
            />
            {reasonError ? (
              <span id="rejection-error" className="field-error">
                {reasonError}
              </span>
            ) : null}
          </label>
        ) : null}
        {error ? (
          <p className="field-error" role="alert">
            {error.message}
          </p>
        ) : null}
        <div className="dialog-actions">
          <button
            className="button button-secondary"
            type="button"
            ref={safeAction}
            onClick={onClose}
            disabled={busy}
          >
            {cancel}
          </button>
          {stale && onReload ? (
            <button
              className="button button-primary"
              type="button"
              onClick={() => {
                onClose();
                onReload();
              }}
            >
              Reload listing
            </button>
          ) : (
            <button
              className={`button ${destructive ? "button-danger" : "button-primary"}`}
              type="submit"
              disabled={busy}
            >
              {busy ? busyLabel : action}
            </button>
          )}
        </div>
      </form>
    </Dialog>
  );
}
