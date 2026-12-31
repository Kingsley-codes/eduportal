"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { EllipsisVertical } from "lucide-react";
import Dialog from "@/components/dialog";
import { secondaryClass } from "@/lib/api";

type RowAction = {
  label: string;
  run: () => void;
  disabled?: boolean;
};

export function recordReference(prefix: string, id: string) {
  return /^[a-f\d]{24}$/i.test(id)
    ? `${prefix}-${BigInt(`0x${id}`).toString(36).toUpperCase()}`
    : id;
}

function RowActions({
  label,
  actions,
}: {
  label: string;
  actions: RowAction[];
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const popover = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function close(event: Event) {
      const menu = popover.current;
      if (event.target instanceof Node && menu?.contains(event.target)) return;
      if (menu?.matches(":popover-open")) menu.hidePopover();
    }
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [open]);

  function toggleMenu() {
    const button = trigger.current;
    const menu = popover.current;
    if (!button || !menu) return;
    if (menu.matches(":popover-open")) {
      menu.hidePopover();
      return;
    }

    const anchor = button.getBoundingClientRect();
    const { clientWidth, clientHeight } = document.documentElement;
    menu.showPopover();
    const { width, height } = menu.getBoundingClientRect();
    const below = anchor.bottom + 4;
    const above = anchor.top - height - 4;
    const top = below + height <= clientHeight - 8 || above < 8 ? below : above;
    menu.style.left = `${Math.max(8, Math.min(anchor.right - width, clientWidth - width - 8))}px`;
    menu.style.top = `${Math.max(8, Math.min(top, clientHeight - height - 8))}px`;
  }

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-label={`Actions for ${label}`}
        aria-controls={id}
        aria-expanded={open}
        popoverTarget={id}
        onClick={(event) => {
          event.preventDefault();
          toggleMenu();
        }}
        className="inline-flex size-11 items-center justify-center rounded-lg text-muted hover:bg-tint hover:text-foreground"
      >
        <EllipsisVertical size={19} aria-hidden="true" />
      </button>
      <div
        ref={popover}
        id={id}
        popover="auto"
        role="group"
        aria-label={`Actions for ${label}`}
        onToggle={() =>
          setOpen(Boolean(popover.current?.matches(":popover-open")))
        }
        className="fixed inset-auto m-0 max-h-[calc(100dvh-1rem)] w-44 max-w-[calc(100vw-1rem)] overflow-auto rounded-lg border border-border bg-surface p-1 text-foreground shadow-lg"
      >
        {actions.map(({ label, run, disabled }) => (
          <button
            key={label}
            type="button"
            disabled={disabled}
            onClick={() => {
              popover.current?.hidePopover();
              trigger.current?.focus();
              run();
            }}
            className="block min-h-11 w-full rounded-md px-3 py-2 text-left text-sm enabled:hover:bg-tint disabled:opacity-50"
          >
            {label}
          </button>
        ))}
      </div>
    </>
  );
}

export function RecordRow({
  id,
  heading,
  hideHeading = false,
  label,
  onView,
  actions = [],
  children,
}: {
  id?: string | null;
  heading?: string;
  hideHeading?: boolean;
  label: string;
  onView: () => void;
  actions?: RowAction[];
  children: ReactNode;
}) {
  return (
    <tr
      role="row"
      className="cursor-pointer hover:bg-tint/50"
      onClick={(event) => {
        if (
          event.target instanceof Element &&
          !event.target.closest("button, a, input, select, [popover]")
        ) {
          onView();
        }
      }}
    >
      {!hideHeading && <th
        role="rowheader"
        scope="row"
        className={
          heading === undefined
            ? "text-left font-mono text-xs font-bold"
            : "text-left font-medium"
        }
      >
        <button
          type="button"
          aria-haspopup="dialog"
          aria-label={`View details for ${label}${id ? `, ${id}` : ""}`}
          onClick={onView}
          className="min-h-11 text-left hover:underline"
        >
          {heading ?? id ?? "—"}
        </button>
      </th>}
      {children}
      <td role="cell" className="record-table-actions text-right">
        <RowActions
          label={label}
          actions={[{ label: "View details", run: onView }, ...actions]}
        />
      </td>
    </tr>
  );
}

export function PersonName({
  name,
  email,
}: {
  name: string;
  email?: string | null;
}) {
  return (
    <>
      <div className="font-semibold">{name}</div>
      {email && <div className="mt-1 text-xs text-muted">{email}</div>}
    </>
  );
}

export function RecordDetails({
  title,
  fields,
  close,
  children,
}: {
  title: string;
  fields: readonly (readonly [string, ReactNode])[];
  close: () => void;
  children?: ReactNode;
}) {
  return (
    <Dialog label={title} onClose={close}>
      <div className="space-y-5 p-5 sm:p-6">
        <h2 className="text-xl font-bold">{title}</h2>
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          {fields.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-muted">{label}</dt>
              <dd className="mt-1 break-words font-medium">{value ?? "—"}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap justify-end gap-2">
          {children}
          <button type="button" className={secondaryClass} onClick={close}>
            Close
          </button>
        </div>
      </div>
    </Dialog>
  );
}
