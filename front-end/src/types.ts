export interface Email {
  id: number;
  from: string;
  to: string;
  subject: string;
  body: string;
  read: boolean;
  archived: boolean;
  timestamp: string;
}

export type NewEmail = Pick<Email, "from" | "to" | "subject" | "body">;
