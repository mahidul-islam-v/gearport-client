"use client";

import { X } from "lucide-react";
import {
  useId,
  useLayoutEffect,
  useRef,
  type ReactNode,
  type RefObject,
} from "react";

type DialogProps = {
  title: string;
  onClose: () => void;
  trigger: RefObject<HTMLElement | null>;
  children: ReactNode;
  variant?: "menu" | "dates" | "filters" | "center" | "booking";
  initialFocus?: RefObject<HTMLElement | null>;
  dismissible?: boolean;
};

export function Dialog({
  title,
  onClose,
  trigger,
  children,
  variant = "center",
  initialFocus,
  dismissible = true,
}: DialogProps) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    const panel = dialog.current;
    const anchor = trigger.current;
    if (!panel) return;

    function position() {
      if (!panel || !anchor || (variant !== "dates" && variant !== "filters"))
        return;

      const breakpoint = variant === "dates" ? 768 : 1280;
      if (window.innerWidth < breakpoint) {
        panel.style.removeProperty("--panel-left");
        panel.style.removeProperty("--panel-top");
        return;
      }

      const origin = anchor.getBoundingClientRect();
      const height = panel.offsetHeight;
      const width = panel.offsetWidth;
      const gap = 8;
      const left = Math.min(
        Math.max(origin.left, gap),
        window.innerWidth - width - gap,
      );
      const roomBelow = window.innerHeight - origin.bottom;
      const preferredTop =
        roomBelow >= height + gap || roomBelow >= origin.top
          ? origin.bottom + gap
          : origin.top - height - gap;
      const top = Math.max(
        gap,
        Math.min(preferredTop, window.innerHeight - height - gap),
      );
      panel.style.setProperty("--panel-left", `${left}px`);
      panel.style.setProperty("--panel-top", `${top}px`);
    }

    panel.showModal();
    position();
    (initialFocus?.current ?? heading.current)?.focus({ preventScroll: true });
    window.addEventListener("resize", position);
    return () => {
      window.removeEventListener("resize", position);
      if (panel.open) panel.close();
      if (anchor?.isConnected) anchor.focus({ preventScroll: true });
    };
  }, [initialFocus, trigger, variant]);

  return (
    <dialog
      ref={dialog}
      className={`dialog dialog-${variant}`}
      aria-labelledby={titleId}
      onCancel={(event) => {
        if (!dismissible) event.preventDefault();
      }}
      onClose={onClose}
      onClick={(event) => {
        if (!dismissible || event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom
        )
          onClose();
      }}
    >
      <div className="dialog-heading">
        <h2 id={titleId} ref={heading} tabIndex={-1}>
          {title}
        </h2>
        <button
          className="icon-button"
          type="button"
          aria-label={`Close ${title.toLowerCase()}`}
          disabled={!dismissible}
          onClick={onClose}
        >
          <X aria-hidden="true" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
