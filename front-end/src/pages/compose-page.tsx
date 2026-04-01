import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { sendEmail } from "@/lib/api";

export function ComposePage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    from: "",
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
      navigate("/");
    } finally {
      setSending(false);
    }
  }

  const isValid = form.from && form.to && form.subject && form.body;

  return (
    <div className="p-6 max-w-2xl space-y-6">
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" asChild>
          <Link to="/">Back to Inbox</Link>
        </Button>
        <h2 className="text-lg font-medium">Compose Email</h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <label htmlFor="from" className="text-sm font-medium">
            From
          </label>
          <Input
            id="from"
            name="from"
            type="email"
            placeholder="you@example.com"
            value={form.from}
            onChange={handleChange}
            required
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
