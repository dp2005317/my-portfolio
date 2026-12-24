"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  Copy,
  ExternalLink,
} from "lucide-react";
import {
  PROJECTS,
  SITE,
  getProjectFilters,
  type PortfolioProject,
} from "@/data/portfolio";
import { HalftoneRepulsion } from "@/components/ui/halftone-repulsion";
import { IstClock } from "./StudioChrome";

interface BlueGallerySectionsProps {
  onSelectProject: (project: PortfolioProject) => void;
  briefMessage: string;
  onBriefMessageChange: (val: string) => void;
  contactTextareaRef: React.RefObject<HTMLTextAreaElement | null>;
}

/** Tight, balanced 2-column staggered studio grid (4 clean rows, zero bloated dead space!) */
function getShowcaseSlotClass(idx: number): string {
  return idx % 2 === 1 ? "md:col-span-6 md:mt-10" : "md:col-span-6";
}

export function BlueGallerySections({
  onSelectProject,
  briefMessage,
  onBriefMessageChange,
  contactTextareaRef,
}: BlueGallerySectionsProps) {
  const [activeMobileId, setActiveMobileId] = useState<string>("cafebucks");
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  const [workFilter, setWorkFilter] = useState<string>("All");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [footerEmail, setFooterEmail] = useState("");
  const [copied, setCopied] = useState(false);
  const [draftNote, setDraftNote] = useState<string | null>(null);
  const workFilters = getProjectFilters();
  const visibleProjects =
    workFilter === "All"
      ? PROJECTS
      : PROJECTS.filter((p) => p.categories.includes(workFilter));

  const sectionRootRef = useRef<HTMLDivElement>(null);
  const mobileSectionRef = useRef<HTMLElement>(null);
  const phoneImgRef = useRef<HTMLImageElement>(null);
  const phoneScreenRef = useRef<HTMLDivElement>(null);
  const rowTopRef = useRef<HTMLDivElement>(null);
  const rowBottomRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const liveRegionRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const nameId = useId();
  const emailId = useId();
  const briefId = useId();
  const footerEmailId = useId();
  const nameErrId = useId();
  const emailErrId = useId();
  const briefErrId = useId();

  const activeMobileProject =
    PROJECTS.find((p) => p.id === activeMobileId) ??
    PROJECTS.find((p) => p.id === "cafebucks") ??
    PROJECTS[0];

  // Crisp scroll-reveal observer for asymmetric studio project cards (matches ref blur-to-sharp glide!)
  useEffect(() => {
    const root = sectionRootRef.current;
    if (!root) return;
    const targets = root.querySelectorAll(".studio-reveal");
    if (targets.length === 0) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced || typeof IntersectionObserver === "undefined") {
      targets.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.01, rootMargin: "140px 0px 140px 0px" }
    );

    targets.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Scroll-linked phone interior scrub + drifting offset rows (Section 06)
  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    let raf = 0;
    let curProg = 0.2;
    let targetProg = 0.2;

    const computeTarget = () => {
      const sec = mobileSectionRef.current;
      if (!sec) return;
      const rect = sec.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const total = rect.height + vh;
      targetProg = Math.max(
        0,
        Math.min(1, (vh - rect.top) / Math.max(total, 1))
      );
    };

    const tick = () => {
      curProg += (targetProg - curProg) * 0.085;
      if (rowTopRef.current) {
        const tx = (0.5 - curProg) * 140;
        rowTopRef.current.style.transform = `translate3d(${tx.toFixed(1)}px, 0, 0)`;
      }
      if (rowBottomRef.current) {
        const tx = (curProg - 0.5) * 140;
        rowBottomRef.current.style.transform = `translate3d(${tx.toFixed(1)}px, 0, 0)`;
      }
      const img = phoneImgRef.current;
      const scr = phoneScreenRef.current;
      if (img && scr) {
        const overflow = Math.max(0, img.offsetHeight - scr.offsetHeight);
        const innerProg = Math.max(0, Math.min(1, (curProg - 0.36) / 0.5));
        const ty = -overflow * innerProg;
        img.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0)`;
      }
      if (Math.abs(targetProg - curProg) > 0.0012) {
        raf = requestAnimationFrame(tick);
      } else {
        curProg = targetProg;
        raf = 0;
      }
    };

    const onScroll = () => {
      computeTarget();
      if (!raf) raf = requestAnimationFrame(tick);
    };

    computeTarget();
    curProg = targetProg;
    tick();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [activeMobileId]);

  // Synchronize aria-invalid & aria-describedby with :user-invalid (Modern Web Guidance)
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;

    const flagged = new WeakSet<Element>();
    const announced = new WeakSet<Element>();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let lastField: Element | null = null;

    const linkError = (
      el: HTMLInputElement | HTMLTextAreaElement,
      shown: boolean
    ) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const ids = (el.getAttribute("aria-describedby") || "")
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute("aria-describedby", ids.join(" "));
      else el.removeAttribute("aria-describedby");
    };

    const announceError = (el: HTMLInputElement | HTMLTextAreaElement) => {
      const errorId = el.dataset.error;
      const live = liveRegionRef.current;
      if (!errorId || !live) return;
      const errEl = document.getElementById(errorId);
      if (!errEl) return;
      const label = el.labels?.[0]?.textContent?.trim() || "";
      clearTimeout(timer);
      live.textContent = "";
      lastField = el;
      timer = setTimeout(() => {
        live.textContent = `${label ? `${label}: ` : ""}${errEl.textContent?.trim() || ""}`;
      }, 450);
    };

    const syncAria = (target: EventTarget | null, shouldAnnounce = false) => {
      if (
        !(
          target instanceof HTMLInputElement ||
          target instanceof HTMLTextAreaElement
        )
      ) {
        return;
      }
      const supportsUserInvalid = CSS.supports?.("selector(:user-invalid)");
      const invalid = supportsUserInvalid
        ? target.matches(":user-invalid")
        : target.classList.contains("user-invalid-fallback");

      if (invalid) {
        if (shouldAnnounce && !announced.has(target)) {
          announceError(target);
          announced.add(target);
        }
        target.setAttribute("aria-invalid", "true");
        linkError(target, true);
        flagged.add(target);
      } else if (
        flagged.has(target) ||
        target.getAttribute("aria-invalid") !== "true"
      ) {
        target.setAttribute("aria-invalid", "false");
        linkError(target, false);
        flagged.delete(target);
        announced.delete(target);
        if (lastField === target && liveRegionRef.current) {
          clearTimeout(timer);
          liveRegionRef.current.textContent = "";
        }
      }
    };

    form.querySelectorAll("input, textarea").forEach((el) => syncAria(el));

    const onBlur = (e: FocusEvent) => syncAria(e.target, true);
    const onInput = (e: Event) => syncAria(e.target, false);
    const onInvalid = (e: Event) => {
      if (e.target instanceof Element) announced.add(e.target);
      syncAria(e.target, false);
    };

    form.addEventListener("blur", onBlur, true);
    form.addEventListener("input", onInput);
    form.addEventListener("invalid", onInvalid, true);
    return () => {
      clearTimeout(timer);
      form.removeEventListener("blur", onBlur, true);
      form.removeEventListener("input", onInput);
      form.removeEventListener("invalid", onInvalid, true);
    };
  }, []);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SITE.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      setDraftNote(`Copy manually: ${SITE.email}`);
    }
  };

  const handleOpenEmailDraft = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const subject = encodeURIComponent(
      `Project brief from ${name.trim() || "Portfolio visitor"}`
    );
    const body = encodeURIComponent(
      `Hi Diganta,\n\n${briefMessage.trim()}\n\n—\n${name.trim()}\n${email.trim()}`
    );
    const mailtoHref = `mailto:${SITE.email}?subject=${subject}&body=${body}`;
    window.location.href = mailtoHref;
    setDraftNote(
      `Email draft opened for ${SITE.email}. No message is stored or sent automatically from this page.`
    );
  };

  const handleFooterEmailCarry = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (footerEmail.trim()) {
      setEmail(footerEmail.trim());
    }
    const contactEl = document.getElementById("contact");
    contactEl?.scrollIntoView({ behavior: "smooth" });
    setTimeout(() => {
      (footerEmail.trim() ? contactTextareaRef.current : nameInputRef.current)?.focus({
        preventScroll: true,
      });
    }, 520);
  };

  const rowTopProjects = Array.from(
    { length: 6 },
    (_, i) => PROJECTS[(i + 2) % PROJECTS.length]
  );
  const rowBottomProjects = Array.from(
    { length: 6 },
    (_, i) => PROJECTS[(i + 4) % PROJECTS.length]
  );

  return (
    <div
      ref={sectionRootRef}
      className="relative z-30 bg-[#0b0b0d]"
    >
      {/* SECTION 05 — Crisp Swiss-Editorial Gallery Slab overlapping the matte obsidian About section! */}
      <section
        id="work"
        tabIndex={-1}
        aria-labelledby="selected-work-heading"
        className="studio-gallery-surface relative rounded-t-[28px] sm:rounded-t-[36px] px-[4vw] pt-24 pb-20 sm:pt-32 sm:pb-28"
      >
        <div className="mx-auto max-w-[1360px]">
          {/* Centered Swiss-editorial heading matching ref_mix.mp4! */}
          <div className="studio-reveal mx-auto max-w-4xl text-center mb-12 sm:mb-16">
            <span className="studio-eyebrow border border-black/10 bg-white text-[var(--ink-muted)] shadow-xs mb-6">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[#EE753E]"
                aria-hidden="true"
              />
              Selected work
            </span>
            <h2
              id="selected-work-heading"
              className="mx-auto max-w-2xl font-serif text-[clamp(2.8rem,6.4vw,5.25rem)] leading-[0.96] tracking-[-0.03em] text-[var(--ink)]"
            >
              Featured projects &amp;{" "}
              <em className="italic">creative works</em>
            </h2>
            <p className="mt-4 text-sm sm:text-[15.5px] leading-relaxed text-[var(--ink-muted)] max-w-lg mx-auto">
              Websites, creative tools, AI products, and interactive experiments
              — designed and engineered end to end.
            </p>

            {/* Single-row crisp category filter rail (zero awkward orphan wrap at any width!) */}
            <div className="mt-8 flex justify-center">
              <div
                role="group"
                aria-label="Filter selected work"
                className="inline-flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto no-scrollbar rounded-full border border-black/10 bg-white/92 p-1.5 shadow-[0_4px_20px_rgba(18,17,16,0.04)]"
              >
                {workFilters.map((f) => {
                  const active = workFilter === f.label;
                  return (
                    <button
                      key={f.label}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setWorkFilter(f.label)}
                      className={`inline-flex min-h-[34px] shrink-0 whitespace-nowrap items-center gap-1 rounded-full px-3.5 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? "bg-[#121110] text-white"
                          : "text-[var(--ink-muted)] hover:bg-black/5 hover:text-[var(--ink)]"
                      }`}
                    >
                      <span>{f.label}</span>
                      <sup
                        className={`font-mono text-[9.5px] ${
                          active ? "text-[#EE753E]" : "opacity-60"
                        }`}
                      >
                        {String(f.count).padStart(2, "0")}
                      </sup>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Tight balanced 2-column staggered studio grid (live filtered!) */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-x-8 gap-y-10 sm:gap-y-12 items-start">
            {visibleProjects.map((project, idx) => (
              <article
                key={project.id}
                className={`studio-reveal is-visible group flex flex-col ${getShowcaseSlotClass(idx)}`}
                onPointerEnter={() => setHoveredCardId(project.id)}
                onPointerLeave={() =>
                  setHoveredCardId((cur) => (cur === project.id ? null : cur))
                }
              >
                <button
                  type="button"
                  onClick={() => onSelectProject(project)}
                  aria-label={`Inspect ${project.name} details`}
                  className="relative w-full text-left overflow-hidden rounded-[18px] sm:rounded-[22px] bg-[#e6e2dc] aspect-[16/10] shadow-[0_14px_40px_rgba(18,17,16,0.08)] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:shadow-[0_24px_60px_rgba(18,17,16,0.14)]"
                >
                  <img
                    src={project.desktopImage}
                    alt={project.alt}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03] group-focus-within:scale-[1.03]"
                  />
                  {/* Tactile halftone particle burst mounted strictly on hovered card */}
                  {hoveredCardId === project.id && (
                    <div className="absolute inset-0 z-[5]">
                      <HalftoneRepulsion
                        mode="image"
                        imageSrc={project.desktopImage}
                        accentColor="#EE753E"
                        gap={7}
                        radius={76}
                        objectPositionY={0.0}
                        overlayOnHover
                      />
                    </div>
                  )}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-4 bottom-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#121110]/86 text-white opacity-90 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                  >
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </button>

                <div className="mt-4 flex items-baseline justify-between gap-4 border-b border-black/8 pb-3 px-0.5">
                  <button
                    type="button"
                    onClick={() => onSelectProject(project)}
                    className="flex items-baseline gap-2.5 text-left text-[17px] sm:text-[19px] font-medium tracking-[-0.02em] text-[var(--ink)] hover:text-[#EE753E] transition-colors"
                  >
                    <span className="font-mono text-[11px] text-[#c94f1c]">
                      {project.index}
                    </span>
                    <span>{project.name}</span>
                  </button>
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.11em] text-[var(--ink-muted)] shrink-0">
                    {project.primaryCategory}
                    {project.stack[0] ? ` · ${project.stack[0]}` : ""}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 06 — Mobile Showcase (clean light studio canvas with charcoal phone) */}
      <section
        id="mobile-showcase"
        ref={mobileSectionRef}
        aria-labelledby="mobile-heading"
        className="studio-gallery-surface relative overflow-x-clip border-t border-black/8 py-24 sm:py-32"
      >
        <div className="px-[4vw] text-center mb-12 sm:mb-16">
          <span className="studio-eyebrow border border-black/10 bg-white text-[var(--ink-muted)] mb-5">
            <span
              className="h-1.5 w-1.5 rounded-full bg-[#EE753E]"
              aria-hidden="true"
            />
            Responsive craft
          </span>
          <h2
            id="mobile-heading"
            className="font-serif text-[clamp(2.8rem,6.4vw,5.2rem)] leading-[0.96] tracking-[-0.03em] text-[var(--ink)]"
          >
            Made for the <em className="italic">small screen.</em>
          </h2>
        </div>

        <div className="relative flex min-h-[540px] sm:min-h-[640px] items-center justify-center overflow-hidden">
          {/* Two offset drifting rows behind phone */}
          <div
            aria-hidden="true"
            className="row-edge-fade pointer-events-none absolute inset-x-0 flex flex-col gap-5 sm:gap-7 select-none"
          >
            <div
              ref={rowTopRef}
              className="flex justify-center gap-4 sm:gap-6 will-change-transform"
            >
              {rowTopProjects.map((proj, idx) => (
                <div
                  key={`top-${proj.id}-${idx}`}
                  className="w-[180px] sm:w-[240px] lg:w-[270px] shrink-0 overflow-hidden rounded-[14px] aspect-[16/10] border border-black/8 opacity-55 shadow-[0_10px_28px_rgba(18,17,16,0.08)]"
                >
                  <img
                    src={proj.detailImage}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
              ))}
            </div>
            <div
              ref={rowBottomRef}
              className="flex justify-center gap-4 sm:gap-6 will-change-transform"
            >
              {rowBottomProjects.map((proj, idx) => (
                <div
                  key={`bot-${proj.id}-${idx}`}
                  className="w-[180px] sm:w-[240px] lg:w-[270px] shrink-0 overflow-hidden rounded-[14px] aspect-[16/10] border border-black/8 opacity-55 shadow-[0_10px_28px_rgba(18,17,16,0.08)]"
                >
                  <img
                    src={proj.desktopImage}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Centered realistic matte charcoal phone */}
          <div className="relative z-10 w-[268px] sm:w-[292px] rounded-[46px] bg-[#141416] p-[11px] shadow-[0_40px_90px_rgba(18,17,16,0.28),0_0_0_1px_rgba(255,255,255,0.14)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-[20px] left-1/2 z-20 h-[22px] w-[76px] -translate-x-1/2 rounded-full bg-black"
            />
            <div
              ref={phoneScreenRef}
              className="relative h-[534px] sm:h-[578px] w-full overflow-hidden rounded-[36px] bg-[#0e1015]"
            >
              <img
                ref={phoneImgRef}
                key={activeMobileProject.id}
                src={activeMobileProject.mobileImage}
                alt={`Mobile view of ${activeMobileProject.name}`}
                className="block w-full h-auto will-change-transform"
              />
            </div>
          </div>
        </div>

        {/* Crisp studio selector pills */}
        <div className="mt-10 px-[4vw] flex flex-col items-center gap-4">
          <div
            role="group"
            aria-label="Choose mobile preview"
            className="inline-flex flex-wrap justify-center gap-1.5 rounded-full border border-black/10 bg-white p-1.5 shadow-xs max-w-3xl"
          >
            {PROJECTS.map((proj) => {
              const active = proj.id === activeMobileProject.id;
              return (
                <button
                  key={proj.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActiveMobileId(proj.id)}
                  className={`min-h-[36px] rounded-full px-3.5 text-[11px] font-mono uppercase tracking-[0.08em] transition-colors ${
                    active
                      ? "bg-[#121110] text-white"
                      : "text-[var(--ink-muted)] hover:bg-black/5 hover:text-[var(--ink)]"
                  }`}
                >
                  {proj.name}
                </button>
              );
            })}
          </div>
          <p className="text-sm text-[var(--ink-muted)] text-center max-w-md">
            Scroll to pan inside the real mobile capture of{" "}
            <strong className="text-[var(--ink)] font-medium">
              {activeMobileProject.name}
            </strong>
            .
          </p>
        </div>
      </section>

      {/* SECTION 07 — Split Editorial Studio Contact Sheet */}
      <section
        id="contact"
        tabIndex={-1}
        aria-labelledby="contact-heading"
        className="studio-gallery-surface relative border-t border-black/8 px-[4vw] pt-24 pb-20 sm:pt-32 sm:pb-24"
      >
        <div className="mx-auto max-w-[1360px] grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left editorial anchor column */}
          <div className="lg:col-span-5 lg:sticky lg:top-28">
            <span className="studio-eyebrow border border-black/10 bg-white text-[var(--ink-muted)] mb-6">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[#EE753E]"
                aria-hidden="true"
              />
              Get started
            </span>
            <h2
              id="contact-heading"
              className="font-serif text-[clamp(3.2rem,6.4vw,5.4rem)] leading-[0.94] tracking-[-0.035em] text-[var(--ink)]"
            >
              Let’s build <em className="italic">yours.</em>
            </h2>
            <p className="mt-5 text-[15px] sm:text-base leading-relaxed text-[var(--ink-muted)] max-w-sm">
              Tell me what you’re working on. A short rough note is plenty — we
              can figure out the details together.
            </p>

            <div className="mt-8 border-t border-black/10 pt-6 space-y-4">
              <div>
                <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[var(--ink-muted)] mb-1">
                  Direct email
                </p>
                <a
                  href={`mailto:${SITE.email}`}
                  className="text-lg font-medium text-[var(--ink)] underline underline-offset-4 hover:text-[#c94f1c] transition-colors"
                >
                  {SITE.email}
                </a>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--ink-muted)]">
                <IstClock className="text-[11px] uppercase tracking-[0.12em] text-[var(--ink)]" />
                <span className="opacity-35">·</span>
                <span className="font-mono text-[11px] uppercase tracking-[0.12em]">
                  West Bengal, India
                </span>
              </div>
            </div>
          </div>

          {/* Right elevated studio brief card */}
          <div className="lg:col-span-7 rounded-[24px] border border-black/10 bg-white p-6 sm:p-9 shadow-[0_24px_64px_rgba(18,17,16,0.06)]">
            <form
              ref={formRef}
              onSubmit={handleOpenEmailDraft}
              className="space-y-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor={nameId}
                    className="block text-xs font-mono uppercase tracking-[0.1em] text-[var(--ink-muted)] mb-2"
                  >
                    Name
                  </label>
                  <input
                    id={nameId}
                    ref={nameInputRef}
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    placeholder="Your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    data-error={nameErrId}
                    className="w-full min-h-[48px] rounded-[12px] border border-black/12 bg-[#f7f5f2] px-4 py-3 text-[15px] text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60 transition-colors focus:border-[#121110] focus:bg-white focus:outline-none"
                  />
                  <p id={nameErrId} className="brief-error">
                    <span role="img" aria-label="Error">
                      !
                    </span>{" "}
                    Please enter your name.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor={emailId}
                    className="block text-xs font-mono uppercase tracking-[0.1em] text-[var(--ink-muted)] mb-2"
                  >
                    Email
                  </label>
                  <input
                    id={emailId}
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    data-error={emailErrId}
                    className="w-full min-h-[48px] rounded-[12px] border border-black/12 bg-[#f7f5f2] px-4 py-3 text-[15px] text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60 transition-colors focus:border-[#121110] focus:bg-white focus:outline-none"
                  />
                  <p id={emailErrId} className="brief-error">
                    <span role="img" aria-label="Error">
                      !
                    </span>{" "}
                    Enter an email address in the format you@example.com.
                  </p>
                </div>
              </div>

              <div>
                <label
                  htmlFor={briefId}
                  className="block text-xs font-mono uppercase tracking-[0.1em] text-[var(--ink-muted)] mb-2"
                >
                  Project brief
                </label>
                <textarea
                  id={briefId}
                  ref={contactTextareaRef}
                  name="brief"
                  rows={4}
                  required
                  placeholder="A website for my coffee shop…"
                  value={briefMessage}
                  onChange={(e) => onBriefMessageChange(e.target.value)}
                  data-error={briefErrId}
                  className="w-full rounded-[12px] border border-black/12 bg-[#f7f5f2] px-4 py-3 text-[15px] leading-relaxed text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60 resize-y transition-colors focus:border-[#121110] focus:bg-white focus:outline-none"
                />
                <p id={briefErrId} className="brief-error">
                  <span role="img" aria-label="Error">
                    !
                  </span>{" "}
                  Tell me a line or two about what you’re building.
                </p>
              </div>

              <div className="pt-2 flex flex-col items-center gap-3">
                <button
                  type="submit"
                  className="studio-pill-btn min-h-[50px] w-full bg-[#EE753E] px-6 py-3 text-[15px] font-medium text-white shadow-[0_12px_28px_rgba(238,117,62,0.28)] hover:bg-[#d85d27]"
                >
                  <span>Open email draft</span>
                  <ArrowUpRight
                    className="studio-btn-arrow h-4 w-4"
                    aria-hidden="true"
                  />
                </button>
                <p className="text-center text-xs text-[var(--ink-muted)]">
                  {draftNote ||
                    "Prepares an email in your mail app — no delivery backend is connected yet."}
                </p>
              </div>
            </form>

            <div className="mt-7 border-t border-black/8 pt-6 flex flex-wrap items-center justify-between gap-3">
              <a
                href={`mailto:${SITE.email}`}
                className="text-sm font-medium text-[var(--ink)] underline underline-offset-4 hover:text-[#EE753E] transition-colors"
              >
                {SITE.email}
              </a>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-black/12 bg-[#f7f5f2] px-3.5 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[#121110] hover:text-white"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy email</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Single polite live region for deferred form validation errors */}
        <div
          ref={liveRegionRef}
          aria-live="polite"
          className="visually-hidden"
        />
      </section>

      {/* Iconic rounded matte obsidian studio footer (inspired by ref_mix.mp4!) */}
      <footer
        id="site-footer"
        className="on-dark bg-[#f7f5f2] pt-2"
      >
        <div className="studio-obsidian-surface rounded-t-[28px] sm:rounded-t-[36px] px-[4vw] pt-14 sm:pt-20 pb-8">
          <div className="mx-auto max-w-[1360px]">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pb-16 sm:pb-24">
              <div className="lg:col-span-5">
                <h3 className="font-sans text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-white max-w-xs">
                  Have a rough idea? Let’s talk.
                </h3>

                <form
                  onSubmit={handleFooterEmailCarry}
                  className="mt-6 flex items-center gap-2 rounded-full border border-white/18 bg-white/[0.04] p-1.5 pl-5 max-w-md"
                >
                  <label htmlFor={footerEmailId} className="visually-hidden">
                    Your email address
                  </label>
                  <input
                    id={footerEmailId}
                    type="email"
                    value={footerEmail}
                    onChange={(e) => setFooterEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="min-w-0 flex-1 bg-transparent py-2 text-sm text-white placeholder:text-white/45 focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Start email brief"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#0b0b0d] transition-transform hover:scale-105"
                  >
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </form>

                <div className="mt-6 flex flex-wrap items-center gap-2">
                  {SITE.socials.map((s) => (
                    <a
                      key={s.label}
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/14 bg-white/[0.04] px-3.5 text-xs font-medium text-white/85 transition-colors hover:bg-white hover:text-[#0b0b0d]"
                    >
                      <span>{s.label}</span>
                      <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
                    </a>
                  ))}
                  <a
                    href={SITE.cvUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/14 bg-white/[0.04] px-3.5 text-xs font-medium text-white/85 transition-colors hover:bg-white hover:text-[#0b0b0d]"
                  >
                    <span>Résumé</span>
                    <ArrowUpRight className="h-3 w-3 opacity-70" aria-hidden="true" />
                  </a>
                </div>
              </div>

              <div className="lg:col-span-5 lg:col-start-8 grid grid-cols-2 gap-8">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/40 mb-4">
                    Navigation
                  </p>
                  <ul className="space-y-3 text-base text-white/85">
                    <li>
                      <a href="#top" className="hover:text-[#EE753E] transition-colors">
                        Home
                      </a>
                    </li>
                    <li>
                      <a href="#work" className="hover:text-[#EE753E] transition-colors">
                        Work
                      </a>
                    </li>
                    <li>
                      <a href="#process" className="hover:text-[#EE753E] transition-colors">
                        Process
                      </a>
                    </li>
                    <li>
                      <a href="#about" className="hover:text-[#EE753E] transition-colors">
                        About
                      </a>
                    </li>
                  </ul>
                </div>
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/40 mb-4">
                    Studio
                  </p>
                  <ul className="space-y-3 text-base text-white/85">
                    <li>
                      <a
                        href="https://honestvisions.app/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-[#EE753E] transition-colors"
                      >
                        HONEST.
                      </a>
                    </li>
                    <li>
                      <a href="#contact" className="hover:text-[#EE753E] transition-colors">
                        Contact
                      </a>
                    </li>
                    <li>
                      <a
                        href={`mailto:${SITE.email}`}
                        className="hover:text-[#EE753E] transition-colors"
                      >
                        Email
                      </a>
                    </li>
                    <li>
                      <a
                        href={SITE.cvUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-[#EE753E] transition-colors"
                      >
                        Download CV
                      </a>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Monumental edge-to-edge brand wordmark */}
            <div className="overflow-hidden border-b border-white/12 pb-5">
              <p
                aria-hidden="true"
                className="font-sans font-bold uppercase tracking-[-0.045em] leading-[0.86] text-white whitespace-nowrap select-none text-[clamp(2.8rem,13.6vw,12.2rem)]"
              >
                {SITE.name}
              </p>
            </div>

            <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono uppercase tracking-[0.1em] text-white/55">
              <p className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                <span>© {new Date().getFullYear()} {SITE.name} · West Bengal</span>
                <span className="opacity-35">·</span>
                <IstClock className="text-white/75" />
              </p>
              <a
                href="#top"
                className="inline-flex min-h-[40px] items-center gap-1.5 text-white/80 hover:text-[#EE753E] transition-colors"
              >
                <span>Back to top</span>
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
