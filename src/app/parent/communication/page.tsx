"use client";

import { ConversationInbox } from "@/components/operations/class-inbox";

export default function FamilyCommunication() {
  return (
    <ConversationInbox side="parent" contactsPath="/api/parent/contacts" basePath="/api/parent/messages" />
  );
}
