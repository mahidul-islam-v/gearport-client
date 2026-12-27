"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";

import { RecordConfirmation } from "@/components/marketplace/record-confirmation";
import {
  changeFavorite,
  removeEquipment,
  reviewEquipment,
} from "@/features/marketplace/actions";
import type { Listing, ListingRole } from "@/features/marketplace/workspace";
import { useWorkspaceFeedback } from "./feedback";

type ListingKey = Pick<Listing, "id" | "name" | "owner" | "revision">;

export function WorkspaceRecordAction({
  record,
  role,
  kind,
  back,
}: {
  record: { id: string; name: string } | ListingKey;
  role: ListingRole | "customer";
  kind: "remove" | "delete" | "approve" | "reject";
  back?: string;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const favoriteRemoved = useRef(false);
  const announce = useWorkspaceFeedback();
  const currentPath = usePathname();
  const router = useRouter();
  const restoreFavoriteFocus = useCallback(() => {
    if (
      !favoriteRemoved.current ||
      trigger.current ||
      window.location.pathname !== currentPath
    )
      return;
    favoriteRemoved.current = false;
    document
      .getElementById("dashboard-heading")
      ?.focus({ preventScroll: true });
  }, [currentPath]);
  const setTrigger = useCallback(
    (button: HTMLButtonElement | null) => {
      trigger.current = button;
      if (!button && favoriteRemoved.current) {
        // Wait for the commit to remove the row and close its modal.
        queueMicrotask(restoreFavoriteFocus);
      }
    },
    [restoreFavoriteFocus],
  );
  const label = {
    remove: "Remove",
    delete: "Delete",
    approve: "Approve",
    reject: "Reject",
  }[kind];
  const action = kind === "remove" ? label : `${label} listing`;
  const title = {
    remove: "Remove from favorites?",
    delete: "Delete this listing?",
    approve: "Approve this listing?",
    reject: "Reject listing?",
  }[kind];
  const effect = {
    remove: "will be removed from your favorites.",
    delete: "will be removed from inventory. This action cannot be undone.",
    approve: "will be published in the catalog.",
    reject: "will stay out of the catalog. The owner will see the reason.",
  }[kind];
  const success = {
    remove: "Removed from favorites.",
    delete: "Listing deleted.",
    approve: "Listing approved.",
    reject: "Listing rejected.",
  }[kind];
  const subject =
    kind === "reject" && "owner" in record
      ? `${record.name} (${record.id}, ${record.owner})`
      : record.name;

  function complete() {
    if (back) router.push(back);
    announce(success, back ?? currentPath);
    if (kind === "remove") {
      favoriteRemoved.current = true;
      restoreFavoriteFocus();
    } else if (kind === "delete")
      requestAnimationFrame(() =>
        document
          .getElementById("dashboard-heading")
          ?.focus({ preventScroll: true }),
      );
  }

  return (
    <>
      <button
        ref={kind === "remove" ? setTrigger : trigger}
        className={`button ${kind === "approve" ? "button-primary" : "button-secondary"}`}
        type="button"
        aria-label={`${label} ${record.name}`}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        {label}
      </button>
      {open ? (
        <RecordConfirmation
          title={title}
          description={`${subject} ${effect}`}
          cancel={kind === "remove" ? "Keep it" : "Cancel"}
          action={action}
          busyLabel={
            {
              remove: "Removing…",
              delete: "Deleting…",
              approve: "Approving…",
              reject: "Rejecting…",
            }[kind]
          }
          destructive={kind !== "approve"}
          reasonRequired={kind === "reject"}
          trigger={trigger}
          onClose={() => setOpen(false)}
          onReload={() => router.refresh()}
          onConfirm={(reason) => {
            if (kind === "remove") return changeFavorite(record.id, false);
            if (role === "customer" || !("revision" in record))
              throw new Error("Missing listing revision.");
            return kind === "delete"
              ? removeEquipment(role, record.id, record.revision)
              : reviewEquipment(
                  record.id,
                  record.revision,
                  kind === "approve"
                    ? { status: "approved" }
                    : { status: "rejected", reason },
                );
          }}
          onSuccess={complete}
        />
      ) : null}
    </>
  );
}
