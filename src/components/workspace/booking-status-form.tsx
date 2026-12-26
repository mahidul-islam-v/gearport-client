"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { RecordConfirmation } from "@/components/marketplace/record-confirmation";
import { cancelBooking } from "@/features/transactions/actions";
import type { BookingStatus } from "@/features/transactions/booking";
import { useWorkspaceFeedback } from "./feedback";

export function BookingStatusForm({
  id,
  reference,
  current,
  allowed,
  back,
}: {
  id: string;
  reference: string;
  current: BookingStatus;
  allowed: BookingStatus[];
  back: string;
}) {
  const [selected, setSelected] = useState<BookingStatus>(current);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const router = useRouter();
  const showFeedback = useWorkspaceFeedback();
  if (!allowed.includes("cancelled")) return null;

  return (
    <div className="booking-admin-action">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (selected === "cancelled") setOpen(true);
        }}
      >
        <label className="form-field">
          Booking status
          <select
            value={selected}
            onChange={(event) =>
              setSelected(
                event.target.value === "cancelled" ? "cancelled" : current,
              )
            }
          >
            <option value={current}>Confirmed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </label>
        <p>
          Cancellation releases the reserved equipment. GearPort does not issue
          an automatic refund.
        </p>
        <button
          ref={trigger}
          type="submit"
          className="button button-primary"
          aria-haspopup="dialog"
          disabled={selected === current}
        >
          Save status
        </button>
      </form>
      {open && (
        <RecordConfirmation
          title="Cancel rental?"
          description={`Cancel ${reference} and release the reserved equipment. This action does not issue a refund.`}
          cancel="Keep rental"
          action="Cancel rental"
          busyLabel="Cancelling…"
          trigger={trigger}
          onClose={() => setOpen(false)}
          onConfirm={() => cancelBooking(id)}
          onSuccess={() => {
            showFeedback(
              `Rental ${reference} cancelled. Payment remains recorded.`,
              back,
            );
            router.push(back);
          }}
        />
      )}
    </div>
  );
}
