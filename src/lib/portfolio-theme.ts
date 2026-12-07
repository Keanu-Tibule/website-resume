import type { VisualMode } from "@/lib/types";

export const defaultVisualMode: VisualMode = "studio";
export const visualModeStorageKey = "keanu-visual-mode";

export function parseVisualMode(value: unknown): VisualMode | undefined {
  return value === "studio" || value === "kinetic" || value === "editorial" ? value : undefined;
}

export function caseStudyHref(slug: string, mode: VisualMode) {
  return `/projects/${encodeURIComponent(slug)}?theme=${mode}`;
}
