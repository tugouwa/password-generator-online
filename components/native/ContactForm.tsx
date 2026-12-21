"use client";

// The contact form: the page's own action surface. It validates in place,
// posts to the site's own Worker (/api/_site/contact, which stores the message
// in D1), and writes whether the message was stored into the status line.
// Words come from lib/ui-strings via the page; no literals here.
import { useState, type FormEvent } from "react";
import type { UiStrings } from "@/lib/ui-strings";

type Status = "idle" | "working" | "success" | "error";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContactForm({ strings: t }: { strings: UiStrings }) {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const mail = email.trim();
    const text = message.trim();
    if (!EMAIL_RE.test(mail)) {
      setError(t.errorEmail);
      setStatus("error");
      return;
    }
    if (text.length < 10) {
      setError(t.errorMessage);
      setStatus("error");
      return;
    }
    setStatus("working");
    setError(null);
    try {
      const response = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: mail, message: text, path: "/contact/" }),
      });
      if (!response.ok) throw new Error(`status ${response.status}`);
      setStatus("success");
      setEmail("");
      setMessage("");
    } catch {
      setStatus("error");
      setError(t.errorSend);
    }
  }

  return (
    <section className="ss-section ss-lines ss-contact-section" aria-label={t.contactFormAria}>
      <div className="ss-container">
        <form
          className="ss-form"
          data-shipsite-contact
          data-capability="contact-message"
          data-operation="text-transform"
          data-state={status}
          onSubmit={onSubmit}
          noValidate
        >
          <div className="ss-form-field">
            <label htmlFor="contact-email">{t.emailLabel}</label>
            <input
              id="contact-email"
              name="email"
              type="email"
              className="ss-input"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <div className="ss-form-field">
            <label htmlFor="contact-message">{t.messageLabel}</label>
            <textarea
              id="contact-message"
              name="message"
              rows={6}
              placeholder={t.messagePlaceholder}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
            />
          </div>
          <div className="ss-form-foot">
            <button type="submit" className="ss-primary" disabled={status === "working"} aria-busy={status === "working"}>
              {status === "working" ? t.sending : t.submit}
            </button>
            <p className="ss-form-status" data-shipsite-status role="status" aria-live="polite">
              {status === "success" ? t.sent : error ?? ""}
            </p>
          </div>
        </form>
      </div>
    </section>
  );
}
