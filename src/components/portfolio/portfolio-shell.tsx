"use client";

import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Download,
  Github,
  Linkedin,
  Lock,
  Loader2,
  Mail,
  MapPin,
  Send,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { BrutalistCover, BrutalistIndex, GlassShowcase } from "@/components/portfolio/portfolio-editions";
import { Button } from "@/components/ui/button";
import { Turnstile, type TurnstileHandle } from "@/components/ui/turnstile";
import { caseStudyHref, defaultVisualMode, parseVisualMode, visualModeStorageKey } from "@/lib/portfolio-theme";
import { contactLimits } from "@/lib/security/contact-input";
import type { PortfolioData, Project, VisualMode } from "@/lib/types";
import { cn } from "@/lib/utils";

const modes = [
  { id: "studio", label: "Minimalist", description: "Warm tones, a personal introduction, and room to read." },
  { id: "kinetic", label: "Brutalism", description: "A monochrome cover and an expandable project index." },
  { id: "editorial", label: "Glassmorphism", description: "A glass-lit opening with an interactive project showcase." },
] as const;

const sectionLabels = {
  work: "Work",
  stack: "Skills",
  story: "Experience",
  proof: "Credentials",
  contact: "Contact",
} as const;

const sectionOrder: Record<VisualMode, readonly (keyof typeof sectionLabels)[]> = {
  studio: ["work", "story", "stack", "proof", "contact"],
  kinetic: ["work", "story", "stack", "proof", "contact"],
  editorial: ["work", "story", "stack", "proof", "contact"],
};

export function PortfolioShell({ data }: { data: PortfolioData }) {
  const [mode, setMode] = useState<VisualMode>(defaultVisualMode);
  const [showChooser, setShowChooser] = useState(false);
  const activeTransition = useRef<ViewTransition | null>(null);
  const portfolio = useRef<HTMLDivElement>(null);
  const header = useRef<HTMLElement>(null);

  useEffect(() => {
    const shell = portfolio.current;
    const nav = header.current;
    if (!shell || !nav) return;

    const syncHeight = () => shell.style.setProperty("--portfolio-header-height", `${nav.offsetHeight}px`);
    syncHeight();
    const observer = new ResizeObserver(syncHeight);
    observer.observe(nav);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const incoming = parseVisualMode(new URLSearchParams(window.location.search).get("theme"));
    const anchor = window.location.hash.slice(1);
    let saved: VisualMode | undefined;
    let seen = false;
    try {
      saved = parseVisualMode(window.localStorage.getItem(visualModeStorageKey));
      seen = window.localStorage.getItem("keanu-mode-chooser-seen") === "true";
    } catch {
      // The default theme works when local storage is unavailable.
    }
    queueMicrotask(() => {
      const preferredMode = incoming ?? saved ?? defaultVisualMode;
      if (anchor) {
        flushSync(() => setMode(preferredMode));
        document.getElementById(anchor)?.scrollIntoView({ behavior: "instant" });
      } else {
        setMode(preferredMode);
        setShowChooser(!seen && !incoming);
      }
    });
  }, []);

  function selectMode(nextMode: VisualMode) {
    setShowChooser(false);
    try {
      window.localStorage.setItem(visualModeStorageKey, nextMode);
      window.localStorage.setItem("keanu-mode-chooser-seen", "true");
    } catch {
      // Keep switching available even without persistent storage.
    }
    if (nextMode === mode && !activeTransition.current) return;

    activeTransition.current?.skipTransition();

    const updateMode = () => {
      const url = new URL(window.location.href);
      if (url.searchParams.has("theme")) url.searchParams.set("theme", nextMode);
      url.hash = "";
      if (url.href !== window.location.href) window.history.replaceState(null, "", url);
      flushSync(() => setMode(nextMode));
      window.scrollTo({ top: 0, behavior: "instant" });
    };

    if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      updateMode();
      return;
    }

    const transition = document.startViewTransition(updateMode);
    activeTransition.current = transition;
    void transition.finished.catch(() => {}).finally(() => {
      if (activeTransition.current === transition) activeTransition.current = null;
    });
  }

  const featured = data.projects.filter((project) => project.featured);
  const projects = featured.length ? featured : data.projects;

  return (
    <div ref={portfolio} className={`portfolio mode-${mode}`} data-theme={mode}>
      <SiteNav headerRef={header} name={data.profile.name} mode={mode} onModeChange={selectMode} />
      <ModeChooser open={showChooser} onSelect={selectMode} onSkip={() => selectMode(mode)} />
      <main>
        {mode === "kinetic" ? (
          <>
            <BrutalistCover profile={data.profile} />
            <BrutalistIndex projects={projects} />
            <TimelineSection data={data} />
            <div className="brutal-records">
              <SkillsSection data={data} />
              <ProofSection data={data} />
            </div>
          </>
        ) : mode === "editorial" ? (
          <>
            <GlassShowcase profile={data.profile} projects={projects} />
            <div className="glass-archive">
              <div className="glass-dossier portfolio-container">
                <TimelineSection data={data} />
                <SkillsSection data={data} />
              </div>
              <ProofSection data={data} />
            </div>
          </>
        ) : (
          <>
            <StudioHero profile={data.profile} />
            <WorkSection projects={projects} />
            <div className="studio-resume portfolio-container">
              <TimelineSection data={data} />
              <SkillsSection data={data} />
            </div>
            <ProofSection data={data} />
          </>
        )}
        <ContactSection data={data} mode={mode} />
      </main>
    </div>
  );
}

function SiteNav({
  headerRef,
  name,
  mode,
  onModeChange,
}: {
  headerRef: React.Ref<HTMLElement>;
  name: string;
  mode: VisualMode;
  onModeChange: (mode: VisualMode) => void;
}) {
  const dropdown = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);

  useEffect(() => {
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !dropdown.current?.contains(event.target)) {
        dropdown.current?.removeAttribute("open");
      }
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, []);

  return (
    <header ref={headerRef} className="portfolio-header">
      <nav className="portfolio-nav" aria-label="Portfolio">
        <div className="portfolio-nav-identity">
          <a className="portfolio-brand" href="#home" aria-label={`${name}, home`}>{name.split(" ")[0]}</a>
          <Link className="portfolio-admin-link" href="/admin" aria-label="Open admin" title="Open admin">
            <Lock size={17} aria-hidden="true" />
          </Link>
        </div>
        <div className="portfolio-nav-links">
          {sectionOrder[mode].map((id) => (
            <a key={id} href={`#${id}`}>{sectionLabels[id]}</a>
          ))}
        </div>
        <div className="portfolio-nav-actions">
          <details
            ref={dropdown}
            className="theme-dropdown"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape" && event.currentTarget.open) {
                event.currentTarget.open = false;
                trigger.current?.focus({ preventScroll: true });
              }
            }}
          >
            <summary ref={trigger}>Bored of this Theme? <ChevronDown size={15} aria-hidden="true" /></summary>
            <div className="theme-options" role="group" aria-label="Portfolio theme">
              {modes.map(({ id, label }) => (
                <button key={id} type="button" aria-pressed={mode === id} onClick={() => {
                  dropdown.current?.removeAttribute("open");
                  trigger.current?.focus({ preventScroll: true });
                  onModeChange(id);
                }}>
                  {label}
                  {mode === id && <Check size={16} aria-hidden="true" />}
                </button>
              ))}
            </div>
          </details>
        </div>
      </nav>
    </header>
  );
}

function ModeChooser({
  open,
  onSelect,
  onSkip,
}: {
  open: boolean;
  onSelect: (mode: VisualMode) => void;
  onSkip: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (open && element && !element.open) element.showModal();
    if (!open && element?.open) element.close();
  }, [open]);

  return (
    <dialog ref={dialog} className="theme-chooser" aria-labelledby="theme-chooser-title" onCancel={(event) => {
      event.preventDefault();
      onSkip();
    }}>
      <h2 id="theme-chooser-title">How would you like to meet Keanu?</h2>
      <div className="theme-chooser-options">
        {modes.map(({ id, label, description }) => (
          <button className={`theme-choice choice-${id}`} key={id} type="button" onClick={() => onSelect(id)}>
            <span className="theme-swatch" aria-hidden="true"><i /><i /><i /></span>
            <strong>{label}</strong>
            <span>{description}</span>
          </button>
        ))}
      </div>
      <button className="theme-skip" type="button" onClick={onSkip}>Skip</button>
    </dialog>
  );
}

function HeroActions({ resumeHref }: { resumeHref: string }) {
  return (
    <div className="hero-actions">
      <a className="portfolio-cta" href="#work">View my work <ArrowRight size={17} aria-hidden="true" /></a>
      <a className="portfolio-cta portfolio-cta-secondary" href={resumeHref} target="_blank" rel="noreferrer">
        <Download size={17} aria-hidden="true" /> Download resume
      </a>
    </div>
  );
}

function StudioHero({ profile }: { profile: PortfolioData["profile"] }) {
  return (
    <section id="home" className="studio-hero portfolio-container">
      <div className="studio-copy">
        <h1>{profile.name}</h1>
        <p className="hero-role">{profile.role}</p>
        <p className="hero-intro">{profile.intro}</p>
        <HeroActions resumeHref={profile.resumeHref} />
      </div>
      <figure className="studio-portrait">
        <Image src={profile.avatar.src} alt={profile.avatar.alt} width={480} height={560} priority sizes="(min-width: 768px) 280px, 85vw" />
        {profile.location && <figcaption><MapPin size={14} aria-hidden="true" />{profile.location}</figcaption>}
      </figure>
      {profile.availability && <p className="studio-availability">{profile.availability}</p>}
    </section>
  );
}

function WorkSection({ projects }: { projects: Project[] }) {
  return (
    <section id="work" className="portfolio-section">
      <div className="portfolio-container">
        <h2 className="portfolio-heading">Selected work</h2>
        {projects.length ? (
          <div className="portfolio-projects">
            {projects.map((project, index) => <ProjectCard key={project.slug} project={project} lead={index === 0} />)}
          </div>
        ) : <p className="portfolio-muted">New projects will appear here.</p>}
      </div>
    </section>
  );
}

function ProjectCard({ project, lead }: { project: Project; lead: boolean }) {
  const cover = lead ? (project.images[1] ?? project.images[0]) : project.images[0];
  const href = caseStudyHref(project.slug, "studio");

  return (
    <article className={cn("portfolio-project", lead && "studio-lead-project", !cover && "portfolio-project-text")}>
      {cover && (
        <Link href={href} className="portfolio-project-image" aria-label={`View ${project.title}`}>
          <Image src={cover.src} alt={cover.alt} fill sizes={lead ? "(min-width: 1120px) 1040px, 95vw" : "(min-width: 768px) 180px, 95vw"} />
        </Link>
      )}
      <div className="portfolio-project-details">
        <h3>{project.title}</h3>
        <p className="portfolio-project-tag">{project.eyebrow}</p>
        <p className="portfolio-muted">{project.summary}</p>
        <Link href={href} className="portfolio-text-link">
          Open case study <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

function SkillsSection({ data }: { data: PortfolioData }) {
  return (
    <section id="stack" className="portfolio-section">
      <div className="portfolio-container">
        <h2 className="portfolio-heading">Skills</h2>
        <div className="portfolio-skills">
          {data.skills.map((group) => (
            <div key={group.group} className="portfolio-skill-group">
              <h3>{group.group}</h3>
              <ul>
                {group.items.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function TimelineSection({ data }: { data: PortfolioData }) {
  return (
    <section id="story" className="portfolio-section">
      <div className="portfolio-container">
        <h2 className="portfolio-heading">Experience</h2>
        <div className="portfolio-timeline">
          {data.experience.map((item) => (
            <article key={`${item.title}-${item.date}`} className="portfolio-timeline-item">
              <p className="portfolio-muted tabular-nums">{item.date}</p>
              <div>
                <h3>{item.title}</h3>
                <p className="portfolio-timeline-organization">{item.organization}</p>
                <p className="portfolio-muted">{item.description}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function ProofSection({ data }: { data: PortfolioData }) {
  return (
    <section id="proof" className="portfolio-section">
      <div className="portfolio-container">
        <h2 className="portfolio-heading">Credentials</h2>
        <div className="portfolio-credentials">
          <div className="portfolio-awards">
            {data.achievements.map((item) => (
              <article key={item.title}>
                <p className="portfolio-muted tabular-nums">{item.date}</p>
                <h3>{item.title}</h3>
                <p className="portfolio-muted">{item.description}</p>
              </article>
            ))}
          </div>
          <div className="portfolio-certificates">
            {data.certificates.slice(0, 4).map((cert) => (
              <article key={cert.title}>
                <Image src={cert.image.src} alt={cert.image.alt} width={500} height={360} sizes="(min-width: 768px) 280px, 46vw" />
                <h3>{cert.title}</h3>
                <p className="portfolio-muted">{cert.issuer}</p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function ContactSection({ data, mode }: { data: PortfolioData; mode: VisualMode }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [toast, setToast] = useState<{ ok: boolean; message: string } | null>(null);
  const [challengeToken, setChallengeToken] = useState("");
  const challenge = useRef<TurnstileHandle>(null);

  useEffect(() => {
    if (!toast) {
      return;
    }

    const timeout = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!challengeToken || state === "sending") {
      return;
    }

    setState("sending");
    const form = new FormData(event.currentTarget);
    const currentTarget = event.currentTarget;

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        body: JSON.stringify(Object.fromEntries(form)),
        headers: { "Content-Type": "application/json" },
      });

      const result = (await response.json()) as {
        ok?: boolean;
        error?: string;
      };

      if (!response.ok || !result.ok) {
        setState("error");
        setToast({ ok: false, message: result.error ?? "Could not send. Please email me directly." });
        return;
      }

      setState("sent");
      setToast({ ok: true, message: "Message sent." });
      currentTarget.reset();
    } catch {
      setState("error");
      setToast({ ok: false, message: "Could not send. Please email me directly." });
    } finally {
      challenge.current?.reset();
    }
  }

  return (
    <section id="contact" className="portfolio-section">
      <div className="portfolio-container portfolio-contact">
        <div>
          <h2 className="portfolio-heading">Get in touch</h2>
          <p className="mt-4 max-w-xl leading-7 portfolio-muted">
            {data.profile.bio}
          </p>
          <div className="mt-8 flex gap-3">
            <Button asChild variant="secondary" size="icon">
              <a href="https://github.com/Keanu-Tibule" aria-label="GitHub">
                <Github className="h-4 w-4" />
              </a>
            </Button>
            <Button asChild variant="secondary" size="icon">
              <a href="https://www.linkedin.com/in/keanu-dane-tibule-4b4009281/" aria-label="LinkedIn">
                <Linkedin className="h-4 w-4" />
              </a>
            </Button>
            <Button asChild variant="secondary" size="icon">
              <a href={`mailto:${data.profile.email}`} aria-label="Email">
                <Mail className="h-4 w-4" />
              </a>
            </Button>
          </div>
        </div>
        <div className="portfolio-contact-form">
          <form className="grid gap-4" onSubmit={onSubmit}>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Name" name="name" required />
              <Field label="Email" name="email" type="email" required />
            </div>
            <Field label="Subject" name="subject" required />
            <label className="grid gap-2 text-sm font-semibold">
              Message
              <textarea name="message" required minLength={10} maxLength={contactLimits.message} rows={6} className="portfolio-field" />
            </label>
            <input type="hidden" name="cf-turnstile-response" value={challengeToken} />
            <Turnstile
              ref={challenge}
              action="contact"
              theme={mode === "editorial" ? "dark" : "light"}
              onToken={setChallengeToken}
            />
            <Button className="portfolio-cta shadow-none hover:shadow-none" type="submit" disabled={state === "sending" || !challengeToken}>
              {state === "sending" && <Loader2 className="h-4 w-4 animate-spin" />}
              {state === "sending" ? "Sending..." : "Send message"}
              {state !== "sending" && <Send className="h-4 w-4" />}
            </Button>
          </form>
        </div>
      </div>
      {toast && (
        <div
          className={`fixed bottom-5 left-5 right-5 z-50 max-w-sm rounded-lg border px-4 py-3 text-sm font-semibold shadow-soft backdrop-blur-xl sm:left-auto ${
            toast.ok
              ? "border-emerald-300 bg-emerald-50/95 text-emerald-800"
              : "border-red-300 bg-red-50/95 text-red-800"
          }`}
          role="status"
        >
          {toast.message}
        </div>
      )}
      <footer className="portfolio-container portfolio-footer">
        <span>{data.profile.name}</span>
        <a href="#home" className="portfolio-text-link">Back to top</a>
      </footer>
    </section>
  );
}

function Field({
  label,
  name,
  type = "text",
  required,
}: {
  label: string;
  name: Exclude<keyof typeof contactLimits, "message">;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="grid gap-2 text-sm font-semibold">
      {label}
      <input name={name} type={type} required={required} maxLength={contactLimits[name]} className="portfolio-field" />
    </label>
  );
}
