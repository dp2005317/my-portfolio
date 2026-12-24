"use client";

import React, { useEffect, useRef } from "react";
import { ArrowUpRight, X } from "lucide-react";
import { SITE } from "@/data/portfolio";
import { HalftoneRepulsion } from "@/components/ui/halftone-repulsion";

interface AboutDialogProps {
  open: boolean;
  onClose: () => void;
}

export function AboutDialog({ open, onClose }: AboutDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Fallback light-dismiss for browsers lacking closedby="any" (Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    };
    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, []);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (dialog) dialog.returnValue = "";
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby="about-dialog-title"
      onClose={handleClose}
      className="editorial-dialog w-[min(92vw,54rem)] max-h-[88svh] m-auto"
    >
      <div className="paper-surface relative w-full max-h-[88svh] overflow-y-auto rounded-2xl text-[var(--ink)] shadow-2xl border border-black/10 p-6 sm:p-10">
        <div className="flex items-start justify-between gap-4 border-b border-black/10 pb-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
              About · Diganta Pal
            </p>
            <h1
              id="about-dialog-title"
              className="mt-2 font-serif text-4xl sm:text-5xl leading-[0.98] tracking-[-0.03em]"
            >
              Student, builder &amp; <em className="italic">founder.</em>
            </h1>
          </div>

          <form method="dialog">
            <button
              type="submit"
              autoFocus
              aria-label="Close about panel"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-black/15 bg-white/75 text-[var(--ink)] transition-colors hover:bg-[var(--ink)] hover:text-[var(--paper)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-5">
            <div className="relative overflow-hidden rounded-xl bg-[#0b0d13] aspect-[4/3]">
              <HalftoneRepulsion
                mode="image"
                imageSrc={SITE.portrait.webp}
                accentColor="#EE753E"
                gap={5}
                radius={70}
                objectPositionY={0.18}
                ariaLabel={SITE.portrait.alt}
              />
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3 text-xs font-mono uppercase tracking-[0.08em] text-[var(--ink-muted)]">
              <span>UIT Burdwan</span>
              <span aria-hidden="true">·</span>
              <span>West Bengal, India</span>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href={SITE.cvUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cobalt)] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1232ad]"
              >
                Résumé (PDF)
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <a
                href={`mailto:${SITE.email}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-black/15 px-4 py-2 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-black/5"
              >
                {SITE.email}
              </a>
            </div>
          </div>

          <div className="md:col-span-7 space-y-8">
            <div className="space-y-4 text-base leading-relaxed text-[var(--ink)]/90">
              <p>
                I’m Diganta Pal, a B.E. Information Technology student at UIT
                Burdwan and founder of <strong>HONEST.</strong>, a creative
                digital studio. I work across web development, UI/UX, branding,
                and AI products.
              </p>
              <p>
                I care about clear structure, restrained visual systems, and
                real engineering — turning rough ideas into sharp, responsive
                websites and digital tools.
              </p>
            </div>

            <div>
              <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-muted)] mb-4">
                Journey
              </h2>
              <ol className="divide-y divide-black/10 border-y border-black/10">
                {SITE.timeline.map((item) => (
                  <li
                    key={item.year}
                    className="grid grid-cols-12 gap-3 py-3.5 text-sm"
                  >
                    <span className="col-span-3 font-mono text-xs text-[var(--cobalt)]">
                      {item.year}
                    </span>
                    <div className="col-span-9">
                      <p className="font-medium text-[var(--ink)]">{item.label}</p>
                      <p className="mt-0.5 text-[var(--ink-muted)]">
                        {item.detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div>
              <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-muted)] mb-4">
                Experience
              </h2>
              <ol className="divide-y divide-black/10 border-y border-black/10">
                {SITE.experience.map((item) => (
                  <li key={item.org} className="py-3.5 text-sm">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-medium text-[var(--ink)]">{item.role}</p>
                      <span className="font-mono text-xs text-[var(--cobalt)]">
                        {item.org}
                      </span>
                    </div>
                    <p className="mt-1 text-[var(--ink-muted)]">{item.summary}</p>
                  </li>
                ))}
              </ol>
            </div>

            <div>
              <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-muted)] mb-4">
                Education &amp; Languages
              </h2>
              <ul className="space-y-3 text-sm">
                {SITE.education.map((edu) => (
                  <li key={edu.degree} className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <p className="font-medium text-[var(--ink)]">{edu.degree}</p>
                      <p className="text-[var(--ink-muted)]">{edu.school}</p>
                    </div>
                    {edu.period && (
                      <span className="font-mono text-xs text-[var(--ink-muted)]">
                        {edu.period}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs font-mono uppercase tracking-[0.06em] text-[var(--ink-muted)]">
                Native: {SITE.languages.native.join(", ")} · Professional:{" "}
                {SITE.languages.professional.join(", ")}
              </p>
            </div>

            <div>
              <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-muted)] mb-4">
                Other technical builds
              </h2>
              <ul className="space-y-3 text-sm">
                {SITE.additionalProjects.map((proj) => (
                  <li key={proj.name}>
                    <p className="font-medium text-[var(--ink)]">{proj.name}</p>
                    <p className="text-[var(--ink-muted)]">{proj.summary}</p>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-muted)] mb-4">
                Tools by purpose
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {SITE.toolsByPurpose.map((group) => (
                  <div key={group.group} className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--ink)]">
                      {group.group}
                    </h3>
                    <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
                      {group.items.join(" · ")}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
}
