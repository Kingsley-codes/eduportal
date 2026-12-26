"use client";

import { useState } from "react";
import { Conversation, Notices } from "@/components/operations/class-inbox";
import {
  Feedback,
  Heading,
  Select,
  useResource,
} from "@/components/operations/shared";
import { ParentSupportTickets } from "@/components/operations/support-tickets";

export default function FamilyCommunication() {
  const resource = useResource<
    { studentId: string; student: string; name: string }[]
  >("/api/parent/contacts");
  const [studentId, setStudentId] = useState("");
  const contact =
    resource.data?.find((item) => item.studentId === studentId) ??
    resource.data?.[0];
  return (
    <div className="space-y-5">
      <Heading title="School communication" />
      <Feedback
        error={resource.error}
        loading={resource.loading}
        retry={resource.reload}
      />
      {resource.data && resource.data.length > 1 && (
        <div className="max-w-sm">
          <Select
            label="Child"
            value={contact?.studentId ?? ""}
            onChange={setStudentId}
          >
            {resource.data.map((item) => (
              <option key={item.studentId} value={item.studentId}>
                {item.student}
              </option>
            ))}
          </Select>
        </div>
      )}
      {contact && (
        <Conversation
          key={contact.studentId}
          path={`/api/parent/messages/${contact.studentId}`}
          side="parent"
          name={contact.name}
        />
      )}
      <Notices path="/api/parent/notices" />
      <ParentSupportTickets />
    </div>
  );
}
