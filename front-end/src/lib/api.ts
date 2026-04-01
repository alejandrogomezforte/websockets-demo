import type { Email, NewEmail } from "@/types";

const API_BASE = "http://localhost:3000/api";

export async function healthCheck(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  return res.json();
}

export async function getEmails(): Promise<Email[]> {
  const res = await fetch(`${API_BASE}/emails`);
  return res.json();
}

export async function getEmail(id: number): Promise<Email> {
  const res = await fetch(`${API_BASE}/emails/${id}`);
  if (!res.ok) throw new Error("Email not found");
  return res.json();
}

export async function sendEmail(data: NewEmail): Promise<Email> {
  const res = await fetch(`${API_BASE}/emails`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to send email");
  return res.json();
}

export async function updateEmail(
  id: number,
  data: Partial<Email>
): Promise<Email> {
  const res = await fetch(`${API_BASE}/emails/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update email");
  return res.json();
}

export async function deleteEmail(id: number): Promise<void> {
  const res = await fetch(`${API_BASE}/emails/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("Failed to delete email");
}
