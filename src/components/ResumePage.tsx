import { Download } from 'lucide-react';
import { useState } from 'react';
import { PortfolioData, ResumeCredit } from '../types/portfolio';
import { downloadResumePdf } from '../utils/generateResumePdf';
import { ThemeTokens } from '../utils/themeTokens';

interface ResumePageProps {
  data: PortfolioData;
  theme: ThemeTokens;
}

function CreditGroup({
  title,
  credits,
  showYears,
  theme
}: {
  title: string;
  credits: ResumeCredit[];
  showYears: boolean;
  theme: ThemeTokens;
}) {
  if (credits.length === 0) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8">
      <div className="md:col-span-3">
        <h2
          className={`font-[family-name:var(--font-display)] text-[12px] font-medium uppercase tracking-[0.18em] ${theme.accentText}`}
        >
          {title}
        </h2>
      </div>
      <div className={`md:col-span-9 divide-y ${theme.divider}`}>
        {credits.map((credit) => (
          <div
            key={credit.id}
            className="py-3 first:pt-0 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 items-baseline"
          >
            <div className="sm:col-span-4 space-y-0.5">
              <p className={`font-sans font-medium text-[15px] ${theme.textPrimary}`}>
                {credit.production}
              </p>
              {credit.playwright && (
                <p className={`text-xs ${theme.textMuted}`}>{credit.playwright}</p>
              )}
            </div>
            <div className={`sm:col-span-4 text-sm ${theme.textSecondary} space-y-0.5`}>
              <p className="whitespace-pre-line">{credit.role}</p>
              {credit.director && <p className={`text-xs ${theme.textMuted}`}>{credit.director}</p>}
            </div>
            <div className={`sm:col-span-4 text-sm ${theme.textSecondary} sm:text-right`}>
              {credit.company}
              {showYears && credit.year && !credit.company.includes(`(${credit.year})`) ? (
                <span className={`font-mono text-xs ${theme.textMuted} tabular-nums`}>
                  {' '}
                  ({credit.year})
                </span>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ResumePage({ data, theme }: ResumePageProps) {
  const [downloadedNotice, setDownloadedNotice] = useState(false);
  const showYears = Boolean(data.showResumeYears);

  const handleDownloadPdf = () => {
    if (data.resumePdfUrl) {
      const link = document.createElement('a');
      link.href = data.resumePdfUrl;
      link.download = data.resumePdfName || `${data.name.replace(/\s+/g, '_')}_Resume.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      downloadResumePdf(data);
    }
    setDownloadedNotice(true);
    setTimeout(() => setDownloadedNotice(false), 3000);
  };

  return (
    <section className="py-6 md:py-12 max-w-[1000px] mx-auto space-y-10">
      {/* Resume Header: Name on line 1, Stage Director & Theatre Maker on line 2 */}
      <div
        className={`flex flex-col sm:flex-row sm:items-end justify-between gap-6 border-b ${theme.border} pb-6`}
      >
        <div className="space-y-1.5">
          <h1
            className={`font-[family-name:var(--font-display)] font-normal text-2xl md:text-3xl uppercase tracking-[0.16em] ${theme.textPrimary}`}
          >
            Resume
          </h1>
          <p className={`text-sm ${theme.textPrimary} leading-snug`}>
            {data.name}
            <span className={`block mt-0.5 ${theme.textSecondary}`}>{data.discipline}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {data.resumePdfUrl && !data.resumePdfUrl.startsWith('data:') && (
            <a
              href={data.resumePdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`px-4 py-2.5 text-xs font-medium rounded-md border ${theme.border} ${theme.textPrimary}`}
            >
              Open PDF
            </a>
          )}
          <button
            type="button"
            onClick={handleDownloadPdf}
            className={`inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 ${theme.buttonBg} ${theme.buttonText}`}
          >
            <Download className="w-4 h-4" />
            <span>{downloadedNotice ? 'PDF Downloaded' : 'Download PDF'}</span>
          </button>
        </div>
      </div>

      <CreditGroup
        title="Directing"
        credits={data.directingCredits}
        showYears={showYears}
        theme={theme}
      />

      <div className={`border-t ${theme.divider}`} />

      <CreditGroup
        title="Associate & Assistant"
        credits={data.assistantCredits}
        showYears={showYears}
        theme={theme}
      />

      <div className={`border-t ${theme.divider}`} />

      <CreditGroup
        title="Selected Devised Work"
        credits={data.devisedCredits}
        showYears={showYears}
        theme={theme}
      />

      <div className={`border-t ${theme.divider}`} />

      <CreditGroup
        title="Selected Theatre Credits"
        credits={data.otherTheatreCredits}
        showYears={showYears}
        theme={theme}
      />

      {/* Global footnote clearly applying to all credit sections above */}
      <div className={`border-t ${theme.divider} pt-4 flex justify-end`}>
        <p className={`text-xs ${theme.textMuted}`}>* World premiere (all sections above)</p>
      </div>

      {/* Education & Training */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8">
        <div className="md:col-span-3">
          <h2
            className={`font-[family-name:var(--font-display)] text-[12px] font-medium uppercase tracking-[0.18em] ${theme.accentText}`}
          >
            Education &amp; Training
          </h2>
        </div>
        <div className="md:col-span-9 space-y-6">
          {data.education.map((edu) => (
            <div key={edu.id} className="space-y-1">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className={`font-sans font-medium text-base ${theme.textPrimary}`}>
                  {edu.institution}
                </h3>
                <span className={`font-mono text-xs ${theme.textMuted} tabular-nums shrink-0`}>
                  {edu.year}
                </span>
              </div>
              <p className={`text-sm ${theme.textSecondary}`}>{edu.degree}</p>
              {edu.details && <p className={`text-sm ${theme.textMuted}`}>{edu.details}</p>}
            </div>
          ))}

          <div className={`pt-2 divide-y ${theme.divider}`}>
            {data.training.map((trn) => (
              <div
                key={trn.id}
                className="py-2.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 text-sm"
              >
                <span className={`sm:col-span-5 ${theme.textPrimary}`}>{trn.program}</span>
                <span className={`sm:col-span-7 whitespace-pre-line ${theme.textSecondary}`}>
                  {trn.instructor}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={`border-t ${theme.divider}`} />

      {/* Skills: Clean 3-column list */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8">
        <div className="md:col-span-3">
          <h2
            className={`font-[family-name:var(--font-display)] text-[12px] font-medium uppercase tracking-[0.18em] ${theme.accentText}`}
          >
            Skills
          </h2>
        </div>
        <div className="md:col-span-9">
          <ul className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2 text-sm ${theme.textSecondary}`}>
            {data.skills.map((skill, idx) => (
              <li key={idx} className="leading-relaxed">
                {skill}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
