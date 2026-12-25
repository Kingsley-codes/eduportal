import type { ReactNode } from "react";

export const scrollTableClass =
  "w-full min-w-max text-left text-sm [&_td]:px-4 [&_td]:py-3 [&_th]:px-4 [&_th]:py-3 [&_tbody_tr]:border-t [&_tbody_tr]:border-border";

export function ResponsiveTable({
  label,
  className,
  children,
}: {
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`table-container ${className ?? ""}`}>
      <table role="table" className="responsive-table w-full text-left text-sm">
        {label && <caption className="sr-only">{label}</caption>}
        {children}
      </table>
    </div>
  );
}

export function TableCell({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <td role="cell" className={`labeled-table-cell ${className ?? ""}`}>
      <span aria-hidden="true" className="table-cell-label">{label}</span>
      <div className="table-cell-value">{children}</div>
    </td>
  );
}
