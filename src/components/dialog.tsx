"use client";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";
export default function Dialog({
  children,
  label,
  onClose,
  drawer = false,
  wide = false,
}: {
  children: React.ReactNode;
  label: string;
  onClose: () => void;
  drawer?: boolean;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = ref.current;
    const previous = document.body.style.overflow;
    node?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      node?.close();
      document.body.style.overflow = previous;
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={
        drawer
          ? "fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-fit max-w-full overflow-visible border-0 bg-surface p-0 text-foreground backdrop:bg-black/50"
          : `relative m-auto max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-xl border border-border bg-surface text-foreground backdrop:bg-black/50 ${wide ? "max-w-5xl p-0 shadow-2xl" : "max-w-lg p-6 sm:p-8"}`
      }
    >
      <button
        type="button"
        aria-label={`Cancel ${label}`}
        onClick={onClose}
        className="absolute right-3 top-3 z-10 inline-flex min-h-10 items-center gap-1 rounded-lg border border-border bg-surface px-3 text-sm font-medium text-muted hover:bg-tint hover:text-foreground"
      >
        <X size={17} aria-hidden="true" /> Cancel
      </button>
      {children}
    </dialog>
  );
}
