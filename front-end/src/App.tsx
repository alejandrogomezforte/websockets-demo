import { Routes, Route, Link } from "react-router-dom";
import { InboxPage } from "@/pages/inbox-page";
import { EmailDetailPage } from "@/pages/email-detail-page";
import { ComposePage } from "@/pages/compose-page";

function App() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b px-6 py-4">
        <Link to="/" className="text-2xl font-semibold hover:opacity-80">
          Inbox
        </Link>
      </header>
      <Routes>
        <Route path="/" element={<InboxPage />} />
        <Route path="/email/:id" element={<EmailDetailPage />} />
        <Route path="/compose" element={<ComposePage />} />
      </Routes>
    </div>
  );
}

export default App;
