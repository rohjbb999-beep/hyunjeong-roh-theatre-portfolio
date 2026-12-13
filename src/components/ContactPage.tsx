import { CheckCircle2, Mail, Send } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { PortfolioData } from '../types/portfolio';
import { ThemeTokens } from '../utils/themeTokens';
import { sendPortfolioMessage } from '../utils/sendPortfolioMessage';

interface ContactPageProps {
  data: PortfolioData;
  theme: ThemeTokens;
}

export function ContactPage({ data, theme }: ContactPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const retry = useRef<{ fields: string; id: string } | null>(null);
  const emailHref = `mailto:${data.contactEmail}`;

  useEffect(() => () => pending.current?.abort(), []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending.current) return;

    const senderName = name.trim();
    const senderEmail = email.trim();
    const messageText = message.trim();
    if (!senderName || !senderEmail || !messageText) {
      setError('Please complete your name, email address, and message.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    const website = String(new FormData(event.currentTarget).get('website') || '');
    const fields = JSON.stringify([senderName, senderEmail, messageText, website]);
    if (retry.current?.fields !== fields) retry.current = { fields, id: crypto.randomUUID() };
    const controller = new AbortController();
    pending.current = controller;
    setError('');
    setSending(true);

    try {
      await sendPortfolioMessage({ senderName, senderEmail, message: messageText, website }, retry.current.id, controller.signal);
      if (controller.signal.aborted) return;
      retry.current = null;
      setSent(true);
      setName('');
      setEmail('');
      setMessage('');
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(err instanceof Error ? err.message : 'Your message could not be sent. Please try again.');
      }
    } finally {
      if (!controller.signal.aborted) {
        pending.current = null;
        setSending(false);
      }
    }
  };

  return (
    <section className="py-6 md:py-12 max-w-[760px] mx-auto space-y-10">
      {/* Connect Header aligned cleanly with the message card */}
      <div className={`border-b ${theme.border} pb-6 space-y-2`}>
        <h1
          className={`font-[family-name:var(--font-display)] font-normal text-2xl md:text-3xl uppercase tracking-[0.16em] ${theme.textPrimary}`}
        >
          Connect
        </h1>
        <p className={`text-sm leading-relaxed ${theme.textSecondary}`}>
          {data.websiteNote}
        </p>
      </div>

      {/* Contact Message Submission Form Only */}
      <div className={`w-full ${theme.surfaceBg} border ${theme.border} p-6 md:p-9 rounded-lg`}>
        {sent ? (
          <div className="py-6 space-y-5" role="status">
            <div className={`flex items-center gap-3 ${theme.textPrimary}`}>
              <CheckCircle2 className={`w-6 h-6 ${theme.accentText}`} />
              <h2 className="font-sans font-medium text-xl">Message sent</h2>
            </div>
            <button
              type="button"
              onClick={() => setSent(false)}
              className={`text-xs font-medium ${theme.textSecondary} underline underline-offset-4 cursor-pointer`}
            >
              Send another message
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label htmlFor="contact-name" className={`block text-xs font-medium ${theme.textSecondary}`}>
                  Name
                </label>
                <input
                  id="contact-name"
                  disabled={sending}
                  maxLength={100}
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className={`w-full px-3.5 py-2.5 text-sm ${theme.inputBg} border ${theme.inputBorder} rounded-md ${theme.textPrimary} placeholder:opacity-45 focus:outline-none focus:border-white/60`}
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="contact-email"
                  className={`block text-xs font-medium ${theme.textSecondary}`}
                >
                  Email
                </label>
                <input
                  id="contact-email"
                  disabled={sending}
                  maxLength={254}
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={`w-full px-3.5 py-2.5 text-sm ${theme.inputBg} border ${theme.inputBorder} rounded-md ${theme.textPrimary} placeholder:opacity-45 focus:outline-none focus:border-white/60`}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="contact-message"
                className={`block text-xs font-medium ${theme.textSecondary}`}
              >
                Message
              </label>
              <textarea
                id="contact-message"
                disabled={sending}
                maxLength={4000}
                rows={6}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your message here..."
                className={`w-full px-3.5 py-2.5 text-sm ${theme.inputBg} border ${theme.inputBorder} rounded-md ${theme.textPrimary} placeholder:opacity-45 focus:outline-none focus:border-white/60 resize-y`}
              />
            </div>

            <div hidden aria-hidden="true">
              <label htmlFor="contact-website">Website</label>
              <input id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
            </div>

            {error && (
              <p role="alert" className="text-xs text-red-400 font-medium">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={sending}
              className={`inline-flex items-center gap-2 px-6 py-2.5 text-xs font-medium rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 ${theme.buttonBg} ${theme.buttonText}`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>{sending ? 'Sending…' : 'Send Message'}</span>
            </button>
            <a href={emailHref} className={`ml-4 inline-flex items-center gap-1.5 text-xs ${theme.textSecondary} underline underline-offset-4`}>
              <Mail className="w-3.5 h-3.5" /> Email directly
            </a>
          </form>
        )}
      </div>
    </section>
  );
}
