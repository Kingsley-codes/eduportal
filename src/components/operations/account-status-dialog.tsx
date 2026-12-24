"use client";

import Dialog from "@/components/dialog";
import { Feedback, useAction } from "@/components/operations/shared";
import {
  updateAccountStatus,
  type StaffStatusAction,
} from "@/app/admin/staff/staff-detail";
import {
  ApiError,
  buttonClass,
  inputClass,
  secondaryClass,
  type Account,
  type Category,
} from "@/lib/api";

export default function AccountStatusDialog({
  category,
  account,
  action,
  close,
  saved,
  refresh,
}: {
  category: Category;
  account: Account;
  action: StaffStatusAction;
  close: () => void;
  saved: () => void;
  refresh: () => void;
}) {
  const request = useAction();
  const title = `${action.label} ${account.firstName} ${account.lastName}`;
  return (
    <Dialog
      label={title}
      onClose={() => {
        if (!request.busy) close();
      }}
    >
      <h2 className="text-xl font-semibold">{title}</h2>
      <form
        className="mt-4 space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          const reason = String(
            new FormData(event.currentTarget).get("reason") ?? "",
          ).trim();
          void request.run(async () => {
            if (!reason)
              throw new Error("Enter a reason for the status change.");
            try {
              await updateAccountStatus(category, account, action.status, reason);
            } catch (error) {
              if (error instanceof ApiError && error.status === 409) refresh();
              throw error;
            }
            saved();
          });
        }}
      >
        <label className="grid gap-2 text-sm font-medium">
          Reason for the change
          <textarea
            name="reason"
            className={inputClass}
            autoFocus
            required
            maxLength={500}
            rows={3}
          />
        </label>
        <Feedback error={request.error} />
        <div className="flex justify-end gap-2">
          <button
            type="button"
            className={secondaryClass}
            onClick={close}
            disabled={request.busy}
          >
            Cancel
          </button>
          <button type="submit" className={buttonClass} disabled={request.busy}>
            {request.busy ? "Saving…" : `Confirm ${action.label.toLowerCase()}`}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
