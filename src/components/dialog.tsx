"use client";
import { useEffect, useRef } from "react";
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
      {children}
    </dialog>
  );
}
