import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/auth-context";
import { sendEmail } from "@/lib/api";

interface ComposeFormProps {
  onClose: () => void;
}

export function ComposeForm({ onClose }: ComposeFormProps) {
  const { user } = useAuth();
  const [form, setForm] = useState({
    from: user.email,
    to: "",
    subject: "",
    body: "",
  });
  const [sending, setSending] = useState(false);

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    try {
      await sendEmail(form);
      onClose();
    } finally {
      setSending(false);
    }
  }

  const isValid = form.from && form.to && form.subject && form.body;

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-medium">Compose Email</h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <label htmlFor="from" className="text-sm font-medium">
            From
          </label>
          <Input
            id="from"
            name="from"
            type="email"
            value={form.from}
            readOnly
            disabled
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="to" className="text-sm font-medium">
            To
          </label>
          <Input
            id="to"
            name="to"
            type="email"
            placeholder="recipient@example.com"
            value={form.to}
            onChange={handleChange}
            required
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="subject" className="text-sm font-medium">
            Subject
          </label>
          <Input
            id="subject"
            name="subject"
            placeholder="Email subject"
            value={form.subject}
            onChange={handleChange}
            required
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="body" className="text-sm font-medium">
            Body
          </label>
          <Textarea
            id="body"
            name="body"
            placeholder="Write your email..."
            rows={8}
            value={form.body}
            onChange={handleChange}
            required
          />
        </div>

        <Button type="submit" disabled={!isValid || sending}>
          {sending ? "Sending..." : "Send Email"}
        </Button>
      </form>
    </div>
  );
}
