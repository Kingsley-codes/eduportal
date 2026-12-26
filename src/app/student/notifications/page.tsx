import { Notices } from "@/components/operations/class-inbox";
import { Heading } from "@/components/operations/shared";

export default function StudentNotificationsPage() {
  return <div className="space-y-5"><Heading title="Notifications" /><Notices path="/api/student/notices" /></div>;
}
