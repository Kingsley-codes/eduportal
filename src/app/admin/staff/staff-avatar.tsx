"use client";

import { useState } from "react";
import Image from "next/image";
import type { Account } from "@/lib/api";

export default function StaffAvatar({
  account,
  photoUrl,
}: {
  account: Account;
  photoUrl?: string | null;
}) {
  const [failedUrl, setFailedUrl] = useState<string>();

  if (photoUrl && photoUrl !== failedUrl) {
    return (
      <Image
        src={photoUrl}
        alt=""
        width={64}
        height={64}
        loading="eager"
        unoptimized
        className="size-16 shrink-0 rounded-xl object-cover"
        onError={() => setFailedUrl(photoUrl)}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-tint text-xl font-bold text-primary"
    >
      {account.firstName[0]}
      {account.lastName[0]}
    </span>
  );
}
