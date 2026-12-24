"use client";

import React, { useEffect, useRef } from "react";
import { ArrowUpRight, X } from "lucide-react";
import type { PortfolioProject } from "@/data/portfolio";

interface ProjectDialogProps {
  project: PortfolioProject | null;
  onClose: () => void;
}

export function ProjectDialog({ project, onClose }: ProjectDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (project && !dialog.open) {
      dialog.showModal();
    } else if (!project && dialog.open) {
      dialog.close();
    }
  }, [project]);

  // Fallback light-dismiss for Safari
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
      aria-labelledby="project-dialog-title"
      onClose={handleClose}
      className="editorial-dialog w-[min(94vw,60rem)] max-h-[90svh] m-auto"
    >
      {project && (
        <div className="relative w-full max-h-[90svh] overflow-y-auto rounded-2xl bg-[#f4f1ec] text-[var(--ink)] shadow-2xl border border-black/10 p-5 sm:p-8">
          <div className="flex items-start justify-between gap-4 pb-5 border-b border-black/10">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                Project {project.index} · {project.primaryCategory}
              </p>
              <h1
                id="project-dialog-title"
                className="mt-1 font-serif text-3xl sm:text-5xl leading-[0.98] tracking-[-0.03em]"
              >
                {project.name}
              </h1>
            </div>
            <form method="dialog">
              <button
                type="submit"
                autoFocus
                aria-label={`Close ${project.name} details`}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-black/15 bg-white/80 text-[var(--ink)] transition-colors hover:bg-[var(--ink)] hover:text-[var(--paper)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4">
            <div className="overflow-hidden rounded-xl bg-black/5 aspect-[16/10] shadow-sm">
              <img
                src={project.desktopImage}
                alt={project.alt}
                className="h-full w-full object-cover object-top"
              />
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-8">
              <p className="text-base sm:text-lg leading-relaxed text-[var(--ink)]/90">
                {project.summary}
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {project.stack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-full border border-black/12 bg-white/70 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--ink)]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            <div className="md:col-span-4 flex flex-col gap-3 md:items-end">
              <a
                href={project.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] w-full md:w-auto items-center justify-center gap-2 rounded-full bg-[var(--cobalt)] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1232ad]"
              >
                <span>Visit live site</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <p className="font-mono text-[11px] text-[var(--ink-muted)] truncate max-w-full">
                {project.url.replace(/^https?:\/\//, "").replace(/\/$/, "")}
              </p>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
