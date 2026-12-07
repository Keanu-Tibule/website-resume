import { ArrowDown, ArrowRight, ArrowUpRight, Download, Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import glassImage from "@/app/images/glass-hero.webp";
import { caseStudyHref } from "@/lib/portfolio-theme";
import type { PortfolioData, Project, VisualMode } from "@/lib/types";

type Profile = PortfolioData["profile"];

export function BrutalistCover({ profile }: { profile: Profile }) {
  return (
    <section id="home" className="brutal-cover">
      <div className="brutal-cover-image">
        <Image src={profile.avatar.src} alt={profile.avatar.alt} fill priority sizes="(min-width: 40rem) 73vw, 100vw" />
      </div>
      <div className="portfolio-container brutal-cover-content">
        <h1>{profile.name}</h1>
        <div className="brutal-cover-note">
          <p>{profile.role}</p>
          <p>{profile.intro}</p>
        </div>
        <div className="brutal-cover-links">
          <a href="#work">Project index <ArrowDown size={17} aria-hidden="true" /></a>
          <a href={profile.resumeHref} target="_blank" rel="noreferrer">Resume <ArrowUpRight size={17} aria-hidden="true" /></a>
        </div>
      </div>
      <div className="brutal-cover-caption">
        <div className="portfolio-container"><span>{profile.location}</span><span>{profile.availability}</span></div>
      </div>
    </section>
  );
}

export function BrutalistIndex({ projects }: { projects: Project[] }) {
  return (
    <section id="work" className="brutal-index">
      <div className="portfolio-container brutal-index-grid">
        <header>
          <h2 className="portfolio-heading">Project index</h2>
          <p>{projects.length} {projects.length === 1 ? "case study" : "case studies"}</p>
        </header>
        <div className="brutal-index-list">
          {projects.length ? projects.map((project, index) => {
            const cover = project.images[1] ?? project.images[0];
            return (
              <details key={project.slug} name="portfolio-work" open={index === 0}>
                <summary>
                  <span className="brutal-index-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                  <span className="brutal-index-title">{project.title}</span>
                  <Plus size={19} aria-hidden="true" />
                </summary>
                <div className="brutal-index-entry">
                  <p className="brutal-index-role">{project.role}</p>
                  <p>{project.summary}</p>
                  {cover && (
                    <div className="brutal-index-media">
                      <Image src={cover.src} alt={cover.alt} fill sizes="(min-width: 52rem) 690px, 92vw" />
                    </div>
                  )}
                  <CaseStudyLink project={project} mode="kinetic" />
                </div>
              </details>
            );
          }) : <p className="portfolio-muted">New projects will appear here.</p>}
        </div>
      </div>
    </section>
  );
}

export function GlassShowcase({ profile, projects }: { profile: Profile; projects: Project[] }) {
  return (
    <div className="glass-opening">
      <section id="home" className="glass-hero">
        <div className="glass-atmosphere" aria-hidden="true">
          <Image src={glassImage} alt="" fill priority sizes="100vw" />
        </div>
        <div className="glass-intro portfolio-container">
          <h1>{profile.name}</h1>
          <p className="hero-role">{profile.role}</p>
          <p className="hero-intro">{profile.intro}</p>
          <div className="glass-hero-actions">
            <a className="portfolio-cta" href="#work">Explore projects <ArrowDown size={17} aria-hidden="true" /></a>
            <a className="glass-resume" href={profile.resumeHref} target="_blank" rel="noreferrer"><Download size={16} aria-hidden="true" /> Resume</a>
          </div>
        </div>
        {(profile.location || profile.availability) && (
          <div className="portfolio-container glass-profile-meta">
            {profile.location && <span>{profile.location}</span>}
            {profile.availability && <span>{profile.availability}</span>}
          </div>
        )}
      </section>
      <GlassProjectBrowser projects={projects} />
    </div>
  );
}

function GlassProjectBrowser({ projects }: { projects: Project[] }) {
  const [selectedSlug, setSelectedSlug] = useState(projects[0]?.slug);
  const selected = projects.find((project) => project.slug === selectedSlug) ?? projects[0];
  const cover = selected?.images[1] ?? selected?.images[0];

  return (
    <section id="work" className="portfolio-container glass-work" aria-labelledby="glass-work-title">
      <header className="glass-work-bar">
        <h2 id="glass-work-title">Selected work</h2>
        <span>{projects.length} {projects.length === 1 ? "project" : "projects"}</span>
      </header>
      {selected ? (
        <div className="glass-work-grid">
          <div className="glass-project-controls" role="group" aria-label="Choose a project">
            {projects.map((project) => (
              <button type="button" key={project.slug} aria-pressed={selected.slug === project.slug} aria-controls="glass-project-preview" onClick={() => setSelectedSlug(project.slug)}>
                {project.title}<ArrowRight size={16} aria-hidden="true" />
              </button>
            ))}
          </div>
          <div id="glass-project-preview" className="glass-project-preview" aria-live="polite">
            <div key={selected.slug} className="glass-preview-body">
              {cover && (
                <div className="glass-preview-media">
                  <Image src={cover.src} alt={cover.alt} fill sizes="(min-width: 52rem) 780px, 90vw" />
                </div>
              )}
              <div className="glass-preview-description">
                <h3>{selected.title}</h3>
                <p className="portfolio-muted">{selected.summary}</p>
                <ul className="glass-project-stack" aria-label="Technologies">
                  {selected.stack.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}
                </ul>
                <CaseStudyLink project={selected} mode="editorial" />
              </div>
            </div>
          </div>
        </div>
      ) : <p className="glass-preview-description portfolio-muted">New projects will appear here.</p>}
    </section>
  );
}

function CaseStudyLink({ project, mode }: { project: Project; mode: VisualMode }) {
  return (
    <Link href={caseStudyHref(project.slug, mode)} className="portfolio-text-link">
      Open case study <ArrowUpRight size={17} aria-hidden="true" />
    </Link>
  );
}
