"use client";

import { Heart } from "lucide-react";
import { useRef, useState } from "react";

import { changeFavorite, readFavorite } from "@/features/marketplace/actions";
import {
  serviceError,
  type MarketplaceResult,
} from "@/features/marketplace/response";
import { RecordConfirmation } from "./record-confirmation";

export function FavoriteButton({
  id,
  name,
  initial,
}: {
  id: string;
  name: string;
  initial: MarketplaceResult<boolean>;
}) {
  const [localResult, setLocalResult] = useState<{
    source: MarketplaceResult<boolean>;
    value: boolean;
  }>();
  const [notice, setNotice] = useState<{ saved: boolean; text: string }>();
  const [failure, setFailure] = useState<{
    source: MarketplaceResult<boolean>;
    message: string;
  }>();
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const pending = useRef(false);
  // A local action can update the current snapshot until Next supplies fresh data.
  const state =
    localResult?.source === initial
      ? { ok: true as const, value: localResult.value }
      : initial;
  const actionError = failure?.source === initial ? failure.message : "";
  const matchingNotice = state.ok && notice?.saved === state.value;
  const status = matchingNotice ? notice.text : "";
  if (notice && !matchingNotice) setNotice(undefined);

  async function update() {
    if (pending.current) return;
    if (state.ok && state.value) {
      setConfirm(true);
      return;
    }
    pending.current = true;
    setBusy(true);
    setFailure(undefined);
    setNotice(undefined);
    const result = await (
      state.ok ? changeFavorite(id, true) : readFavorite(id)
    ).catch(() => serviceError());
    pending.current = false;
    setBusy(false);
    if (result.ok) {
      setLocalResult({ source: initial, value: result.value });
      if (state.ok)
        setNotice({ saved: result.value, text: "Saved to favorites." });
    } else {
      setFailure({ source: initial, message: result.error.message });
    }
  }

  return (
    <div className="detail-favorite-box" id="equipment-favorite">
      <button
        ref={trigger}
        type="button"
        className="button button-secondary detail-favorite"
        disabled={busy}
        aria-pressed={state.ok ? state.value : undefined}
        onClick={update}
      >
        <Heart
          aria-hidden="true"
          fill={state.ok && state.value ? "currentColor" : "none"}
        />
        {state.ok
          ? busy
            ? "Saving…"
            : state.value
              ? "Saved"
              : "Save to favorites"
          : busy
            ? "Checking favorites…"
            : "Retry favorites"}
      </button>
      {actionError || !state.ok ? (
        <p className="field-error" role="alert">
          {actionError || (!state.ok ? state.error.message : "")}
        </p>
      ) : null}
      <p className={status ? "detail-note" : "sr-only"} role="status">
        {status}
      </p>
      {confirm ? (
        <RecordConfirmation
          title="Remove from favorites?"
          description={`${name} will be removed from your favorites.`}
          cancel="Keep it"
          action="Remove"
          busyLabel="Removing…"
          trigger={trigger}
          onClose={() => setConfirm(false)}
          onConfirm={() => changeFavorite(id, false)}
          onSuccess={() => {
            setLocalResult({ source: initial, value: false });
            setNotice({ saved: false, text: "Removed from favorites." });
          }}
        />
      ) : null}
    </div>
  );
}
