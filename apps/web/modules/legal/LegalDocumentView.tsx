import {
  type LegalLanguage,
  legalLanguage,
} from "@calcom/features/bookings/lib/legal/bookingAcknowledgement";
import {
  backToBookingLabel,
  contentsLabel,
  type LegalDocumentKind,
  legalDocuments,
  legalNav,
} from "./content";

const languages: { code: LegalLanguage; label: string }[] = [
  { code: "en", label: "English" },
  { code: "es", label: "Español" },
  { code: "fr", label: "Français" },
];

function linkify(text: string) {
  const parts = text.split(/(https?:\/\/[^\s]+|jaimeganancia@gmail\.com)/g);
  return parts.map((part, index) => {
    if (part.startsWith("http")) {
      const href = part.replace(/[).,]+$/, "");
      const trailing = part.slice(href.length);
      return (
        <span key={index}>
          <a href={href}>{href}</a>
          {trailing}
        </span>
      );
    }
    if (part.includes("@")) {
      return (
        <a key={index} href={`mailto:${part}`}>
          {part}
        </a>
      );
    }
    return <span key={index}>{part}</span>;
  });
}

export function LegalDocumentView({ kind, lang }: { kind: LegalDocumentKind; lang?: string }) {
  const language = legalLanguage(lang);
  const document = legalDocuments[language][kind];
  const nav = legalNav(language);

  return (
    <main className="legal-document">
      <style>{`
        .legal-document {
          min-height: 100vh;
          background: var(--bl-bg);
          color: var(--bl-tx);
          font-family: var(--bl-sans);
          padding: 28px 20px 64px;
        }
        .legal-document a { color: var(--bl-tx2); text-underline-offset: 3px; }
        .legal-document a:hover { color: var(--bl-tx); }
        .legal-wrap { max-width: 42rem; margin: 0 auto; }
        .legal-top, .legal-langs, .legal-footer {
          display: flex; flex-wrap: wrap; gap: 12px 18px; align-items: center;
        }
        .legal-top { justify-content: space-between; margin-bottom: 28px; padding-right: 168px; }
        .legal-langs a, .legal-footer a, .legal-back {
          color: var(--bl-tx2); text-decoration: none; font-size: 0.92rem;
        }
        .legal-langs a[aria-current="true"] { color: var(--bl-tx); font-weight: 500; text-decoration: underline; }
        .legal-document h1 {
          font-size: clamp(1.8rem, 3vw, 2.35rem);
          line-height: 1.2; font-weight: 500; letter-spacing: -0.04em; margin: 0 0 8px;
        }
        .legal-updated { color: var(--bl-tx2); margin: 0 0 28px; }
        .legal-toc { margin: 0 0 36px; padding: 0; list-style: none; }
        .legal-toc a { text-decoration: none; }
        .legal-toc li { margin: 6px 0; }
        .legal-document section { margin: 0 0 32px; }
        .legal-document h2 { font-size: 1.15rem; line-height: 1.35; margin: 0 0 10px; font-weight: 500; }
        .legal-document p { margin: 0 0 12px; line-height: 1.65; color: var(--bl-tx2); }
        .legal-document ul { margin: 0 0 12px; padding-left: 1.2rem; }
        .legal-document li { margin: 4px 0; line-height: 1.55; color: var(--bl-tx2); }
        .legal-table-wrap { overflow-x: auto; margin: 8px 0 16px; }
        .legal-document table { width: 100%; border-collapse: collapse; font-size: 0.92rem; }
        .legal-document caption { text-align: left; font-weight: 500; margin-bottom: 8px; }
        .legal-document th, .legal-document td {
          border-bottom: 1px solid var(--bl-line); text-align: left; vertical-align: top;
          padding: 10px 12px 10px 0; line-height: 1.45; color: var(--bl-tx2);
        }
        .legal-footer { margin-top: 12px; padding-top: 18px; border-top: 1px solid var(--bl-line); }
        @media (prefers-reduced-motion: no-preference) {
          .legal-document a { transition: color 0.15s ease; }
        }
      `}</style>
      <div className="legal-wrap">
        <div className="legal-top">
          <a className="legal-back" href="/">
            {backToBookingLabel[language]}
          </a>
          <nav className="legal-langs" aria-label="Language">
            {languages.map((item) => (
              <a
                key={item.code}
                href={`?lang=${item.code}`}
                aria-current={item.code === language ? "true" : undefined}
                hrefLang={item.code}
                lang={item.code}>
                {item.label}
              </a>
            ))}
          </nav>
        </div>
        <article lang={language}>
          <h1>{document.title}</h1>
          <p className="legal-updated">
            {document.updatedLabel}: <time dateTime={document.version}>{document.updated}</time>
          </p>
          <nav aria-label={contentsLabel[language]}>
            <p className="legal-updated">{contentsLabel[language]}</p>
            <ol className="legal-toc">
              {document.sections.map((section, index) => (
                <li key={section.id}>
                  <a href={`#${section.id}`}>
                    {index + 1}. {section.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          {document.sections.map((section, index) => (
            <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`}>
              <h2 id={`${section.id}-title`}>
                {index + 1}. {section.title}
              </h2>
              {section.paragraphs?.map((paragraph) => (
                <p key={paragraph}>{linkify(paragraph)}</p>
              ))}
              {section.bullets ? (
                <ul>
                  {section.bullets.map((bullet) => (
                    <li key={bullet}>{linkify(bullet)}</li>
                  ))}
                </ul>
              ) : null}
              {section.table ? (
                <div className="legal-table-wrap">
                  <table>
                    <caption>{section.table.caption}</caption>
                    <thead>
                      <tr>
                        {section.table.headers.map((header) => (
                          <th key={header} scope="col">
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {section.table.rows.map((row) => (
                        <tr key={row[0]}>
                          {row.map((cell) => (
                            <td key={cell}>{cell}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </section>
          ))}
        </article>
        <nav className="legal-footer" aria-label="Legal">
          {nav.map((item) => (
            <a key={item.kind} href={item.href} aria-current={item.kind === kind ? "page" : undefined}>
              {item.label}
            </a>
          ))}
        </nav>
      </div>
    </main>
  );
}
