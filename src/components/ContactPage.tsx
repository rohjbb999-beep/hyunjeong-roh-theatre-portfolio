import { CheckCircle2, Mail, Send } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { PortfolioData } from '../types/portfolio';
import { ThemeTokens } from '../utils/themeTokens';

interface ContactPageProps {
  data: PortfolioData;
  theme: ThemeTokens;
}

export function ContactPage({ data, theme }: ContactPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submittedData, setSubmittedData] = useState<{
    name: string;
    email: string;
    message: string;
  } | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError('Please complete your name, email address, and message.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    setError('');
    setSubmittedData({
      name: name.trim(),
      email: email.trim(),
      message: message.trim()
    });
    setName('');
    setEmail('');
    setMessage('');
  };

  const mailtoHref = submittedData
    ? `mailto:${encodeURIComponent(data.contactEmail)}?subject=${encodeURIComponent(
        `Portfolio Inquiry from ${submittedData.name}`
      )}&body=${encodeURIComponent(
        `${submittedData.message}\n\nFrom: ${submittedData.name} (${submittedData.email})`
      )}`
    : '';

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
        {submittedData ? (
          <div className="py-6 space-y-5">
            <div className={`flex items-center gap-3 ${theme.textPrimary}`}>
              <CheckCircle2 className={`w-6 h-6 ${theme.accentText}`} />
              <h2 className="font-sans font-medium text-xl">Message Prepared</h2>
            </div>
            <p className={`text-sm leading-relaxed ${theme.textSecondary}`}>
              Thank you, <span className={`font-medium ${theme.textPrimary}`}>{submittedData.name}</span>.
              Your message is ready.
            </p>

            <div
              className={`${theme.inputBg} border ${theme.border} p-4 rounded-md text-xs ${theme.textSecondary} space-y-1.5`}
            >
              <p>
                <span className={`font-medium ${theme.textPrimary}`}>From:</span> {submittedData.email}
              </p>
              <p>
                <span className={`font-medium ${theme.textPrimary}`}>Message:</span>{' '}
                {submittedData.message}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href={mailtoHref}
                className={`inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium rounded-md transition-colors ${theme.buttonBg} ${theme.buttonText}`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Open in Email Client</span>
              </a>
              <button
                type="button"
                onClick={() => setSubmittedData(null)}
                className={`text-xs font-medium ${theme.textSecondary} hover:${theme.textPrimary} underline underline-offset-4 cursor-pointer`}
              >
                Send Another Message
              </button>
            </div>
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
                rows={6}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your message here..."
                className={`w-full px-3.5 py-2.5 text-sm ${theme.inputBg} border ${theme.inputBorder} rounded-md ${theme.textPrimary} placeholder:opacity-45 focus:outline-none focus:border-white/60 resize-y`}
              />
            </div>

            {error && (
              <p role="alert" className="text-xs text-red-400 font-medium">
                {error}
              </p>
            )}

            <button
              type="submit"
              className={`inline-flex items-center gap-2 px-6 py-2.5 text-xs font-medium rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 ${theme.buttonBg} ${theme.buttonText}`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send Message</span>
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
