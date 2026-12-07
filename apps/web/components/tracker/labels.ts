import type { Status } from "@coldmail/shared";

export const LABEL: Record<Status, string> = {
  drafted: "Drafted",
  sent: "Sent",
  replied: "Replied",
  meeting: "Meeting",
  closed: "Closed",
  no_reply: "No reply",
};
