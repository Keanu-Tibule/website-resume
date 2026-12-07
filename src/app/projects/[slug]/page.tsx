import { ArrowLeft, ArrowUpRight, Check } from "lucide-react";
import Image from "next/image";
import { notFound } from "next/navigation";
import { cache } from "react";

import { fallbackPortfolioData, getProject } from "@/lib/portfolio-data";
import { defaultVisualMode, parseVisualMode } from "@/lib/portfolio-theme";

const readProject = cache(getProject);

export async function generateStaticParams() {
  return fallbackPortfolioData.projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = await readProject(slug);

  if (!project) {
    return {};
  }

  return {
    title: project.title,
    description: project.summary,
    alternates: { canonical: `/projects/${encodeURIComponent(project.slug)}` },
  };
}

export default async function ProjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ theme?: string | string[] }>;
}) {
  const [{ slug }, { theme }] = await Promise.all([params, searchParams]);
  const project = await readProject(slug);

  if (!project) {
    notFound();
  }

  const mode = parseVisualMode(theme) ?? defaultVisualMode;
  const cover = project.images[0];
  const gallery = project.images.slice(1);
  const backHref = `/?theme=${mode}#work`;

  return (
    <main className={`portfolio mode-${mode} case-study`} data-theme={mode}>
      <header className="case-header">
        <div className="portfolio-container case-width">
          <a className="case-back portfolio-text-link" href={backHref}>
            <ArrowLeft size={17} aria-hidden="true" /> Back to portfolio
          </a>
          <div className="case-title">
            <h1>{project.title}</h1>
            <p className="case-summary">{project.summary}</p>
            {project.eyebrow && <p className="case-label">{project.eyebrow}</p>}
          </div>
          {cover && (
            <figure className="case-cover">
              <Image src={cover.src} alt={cover.alt} width={1200} height={675} priority sizes="(min-width: 72rem) 1040px, 94vw" />
            </figure>
          )}
        </div>
      </header>
      <div className="portfolio-container case-width case-content">
        <div className="case-narrative">
          <h2>Overview</h2>
          <p>{project.description || project.summary}</p>
          {project.outcomes.length > 0 && (
            <>
              <h2>Outcomes</h2>
              <ul className="case-outcomes">
                {project.outcomes.map((outcome, index) => (
                  <li key={`${index}-${outcome}`}><Check size={17} aria-hidden="true" />{outcome}</li>
                ))}
              </ul>
            </>
          )}
        </div>
        <aside className="case-facts" aria-label="Project details">
          <dl>
            <div><dt>Role</dt><dd>{project.role}</dd></div>
            {project.stack.length > 0 && <div><dt>Technologies</dt><dd>{project.stack.join(", ")}</dd></div>}
          </dl>
          {project.links.map((link) => link.href.startsWith("/#") ? (
            <a key={link.href} className="portfolio-text-link" href={`/?theme=${mode}${link.href.slice(1)}`}>
              {link.label} <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          ) : (
            <a key={link.href} className="portfolio-text-link" href={link.href} target={link.href.startsWith("/") ? undefined : "_blank"} rel="noreferrer">
              {link.label} <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          ))}
        </aside>
      </div>
      {gallery.length > 0 && (
        <section className="portfolio-container case-width case-gallery">
          <h2>Project gallery</h2>
          <div>
            {gallery.map((image, index) => (
              <figure key={`${index}-${image.alt}`}>
                <Image src={image.src} alt={image.alt} width={1000} height={640} sizes="(min-width: 72rem) 520px, (min-width: 40rem) 46vw, 94vw" />
              </figure>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
