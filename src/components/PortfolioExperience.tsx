"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Pause,
  Pencil,
  Play,
} from "lucide-react";
import {
  PROJECTS,
  SITE,
  getProjectFilters,
  type PortfolioProject,
} from "@/data/portfolio";
import { OrbitStage, type StoryStateRef } from "./OrbitStage";
import { SiteHeader, type HeaderTone, type NavSectionId } from "./SiteHeader";
import { BlueGallerySections } from "./BlueGallerySections";
import { ProjectDialog } from "./ProjectDialog";
import { AboutDialog } from "./AboutDialog";
import { HalftoneRepulsion } from "@/components/ui/halftone-repulsion";
import { StudioChrome, IstClock } from "./StudioChrome";

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Clean, 3D-free native-scroll hero for mobile (< 768px), short viewports, or reduced motion */
function StaticHeroFallback({
  onNavigateWork,
  isReducedMotion,
}: {
  onNavigateWork: () => void;
  isReducedMotion: boolean;
}) {
  return (
    <section className="paper-surface relative flex min-h-[100svh] flex-col justify-between overflow-x-clip px-[5vw] pt-24 pb-0">
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-center justify-end relative">
        <div className="w-full text-center mb-4 md:mb-0 md:text-left md:absolute md:inset-x-0 md:top-[44%] md:-translate-y-1/2 md:flex md:items-baseline md:justify-between z-10 pointer-events-none select-none">
          <div>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[var(--ink-muted)] mb-2.5 md:hidden">
              Portfolio · <IstClock />
            </p>
            <h1 className="font-serif text-[clamp(3.3rem,14vw,7.4rem)] leading-[0.92] tracking-[-0.04em] text-[var(--ink)] md:inline">
              {SITE.firstName}{" "}
              <em className="italic md:hidden">{SITE.lastName}</em>
            </h1>
            <p className="mt-2 text-[15px] sm:text-base text-[var(--ink-muted)]">
              {SITE.role}
              <span className="md:hidden">
                {" "}
                ·{" "}
                <span className="text-[#c94f1c] font-medium">HONEST.</span>
              </span>
            </p>
          </div>
          <div className="hidden md:block text-right">
            <span
              aria-hidden="true"
              className="font-serif italic text-[clamp(3.6rem,10vw,8.6rem)] leading-[0.9] tracking-[-0.04em] text-[var(--ink)]"
            >
              {SITE.lastName}
            </span>
            <p className="mt-2 text-sm sm:text-base font-medium text-[#c94f1c]">
              {SITE.studioLine}
            </p>
          </div>
        </div>

        {/* Crisp native mobile controls above portrait (zero overlap, 100% smooth!) */}
        <div className="relative z-30 flex items-center justify-center gap-3 mb-5 md:hidden">
          <button
            type="button"
            onClick={onNavigateWork}
            className="studio-pill-btn min-h-[44px] bg-[#121110] px-5 text-xs font-medium text-white shadow-sm hover:bg-[#EE753E]"
          >
            <span>View work</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <span className="inline-flex min-h-[44px] items-center rounded-full border border-black/10 bg-[#f2efea]/90 px-4 font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--ink-muted)]">
            {isReducedMotion ? "Reduced motion" : "Scroll ↓"}
          </span>
        </div>

        {/* Clean crisp cutout halftone portrait (zero 3D cards, native touch-pan-y scrolling!) */}
        <div className="relative z-20 mx-auto h-[50svh] w-[112vw] max-w-[520px] sm:h-[62svh] sm:w-[90vw] sm:max-w-[780px] md:h-[74svh]">
          {isReducedMotion ? (
            <img
              src={SITE.portrait.webp}
              alt={SITE.portrait.alt}
              className="h-full w-full object-contain object-bottom"
            />
          ) : (
            <HalftoneRepulsion
              mode="image"
              imageSrc={SITE.portrait.webp}
              dotStyle="print"
              objectFit="contain"
              accentColor="#EE753E"
              gap={4.0}
              radius={68}
              ariaLabel={SITE.portrait.alt}
            />
          )}
        </div>
      </div>

      {/* Desktop static fallback footer bar */}
      <div className="pointer-events-auto hidden md:flex relative z-40 items-center justify-between py-4 md:absolute md:inset-x-[4vw] md:bottom-6 md:py-0">
        <button
          type="button"
          onClick={onNavigateWork}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-black/10 bg-[#f2efea]/92 px-4 text-sm font-medium text-[var(--ink)] hover:text-[#c94f1c]"
        >
          <span>View work</span>
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </button>
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink-muted)]">
          {isReducedMotion ? "Reduced-motion view" : "Scroll to explore ↓"}
        </p>
      </div>
    </section>
  );
}

export function PortfolioExperience() {
  const filters = useMemo(() => getProjectFilters(), []);
  const [activeFilter, setActiveFilter] = useState<string>("All");
  const [hoveredProjectId, setHoveredProjectId] = useState<string | null>(null);
  const [manualFocusIdx, setManualFocusIdx] = useState<number | null>(null);
  const [activeFilmstripIdx, setActiveFilmstripIdx] = useState<number>(0);
  const handleUnavailable = useCallback(() => setUseStaticFallback(true), []);
  const [orbitPaused, setOrbitPaused] = useState<boolean>(false);
  const [headerTone, setHeaderTone] = useState<HeaderTone>("paper");
  const [activeSection, setActiveSection] = useState<NavSectionId>("top");
  const [selectedProject, setSelectedProject] = useState<PortfolioProject | null>(null);
  const [aboutOpen, setAboutOpen] = useState<boolean>(false);
  const [briefInput, setBriefInput] = useState<string>("");
  const [contactBrief, setContactBrief] = useState<string>("");
  const [useStaticFallback, setUseStaticFallback] = useState<boolean>(false);
  const [isReducedMotion, setIsReducedMotion] = useState<boolean>(false);
  const [isShortLandscape, setIsShortLandscape] = useState<boolean>(false);

  const storyWrapperRef = useRef<HTMLDivElement>(null);
  const contactTextareaRef = useRef<HTMLTextAreaElement>(null);

  // Refs for 60fps DOM choreography inside the pinned story viewport (zero React re-renders per scroll frame!)
  const heroLayerRef = useRef<HTMLDivElement>(null);
  const heroPortraitRef = useRef<HTMLDivElement>(null);
  const heroLeftRef = useRef<HTMLDivElement>(null);
  const heroRightRef = useRef<HTMLDivElement>(null);
  const heroMobileTitleRef = useRef<HTMLDivElement>(null);
  const heroBottomBarRef = useRef<HTMLDivElement>(null);
  const indexLayerRef = useRef<HTMLDivElement>(null);
  const briefLayerRef = useRef<HTMLDivElement>(null);
  const storyBgRef = useRef<HTMLDivElement>(null);
  const portalGlowRef = useRef<HTMLDivElement>(null);
  const storyExitNavyRef = useRef<HTMLDivElement>(null);
  const storyTextLayerRef = useRef<HTMLDivElement>(null);
  const storyLinesRef = useRef<(HTMLSpanElement | null)[]>([]);
  const storySideRef = useRef<HTMLDivElement>(null);

  const storyStateRef = useRef<StoryStateRef>({
    targetProgress: 0,
    progress: 0,
    s1: 0,
    s2: 0,
    s3: 0,
    s4: 0,
    activeFilter: "All",
    previewProjectId: null,
    manualFocusIndex: null,
    highlightedIds: new Set(PROJECTS.map((p) => p.id)),
    orbitPaused: false,
    inView: true,
    invalidate: () => {},
    stripCenter: 0.54,
    stripHeight: 0.36,
  });

  // Sync interactive filter/hover/focus/pause into WebGL ref
  useEffect(() => {
    const matching =
      activeFilter === "All"
        ? PROJECTS
        : PROJECTS.filter((p) => p.categories.includes(activeFilter));
    storyStateRef.current.activeFilter = activeFilter;
    storyStateRef.current.previewProjectId = hoveredProjectId;
    storyStateRef.current.manualFocusIndex = manualFocusIdx;
    storyStateRef.current.highlightedIds = new Set(matching.map((p) => p.id));
    storyStateRef.current.orbitPaused = orbitPaused;
    storyStateRef.current.invalidate();
  }, [activeFilter, hoveredProjectId, manualFocusIdx, orbitPaused]);

  // Disable 3D WebGL OrbitStage on mobile (< 768px), reduced motion, or short landscape viewports
  useEffect(() => {
    const check = () => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const isMobile = window.matchMedia("(max-width: 767px)").matches;
      const shortLand = window.innerHeight < 520 && window.innerWidth > window.innerHeight;
      setIsReducedMotion(reduced);
      setIsShortLandscape(shortLand);
      setUseStaticFallback(reduced || isMobile || shortLand);
    };
    check();
    const mqReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mqMobile = window.matchMedia("(max-width: 767px)");
    mqReduced.addEventListener("change", check);
    mqMobile.addEventListener("change", check);
    window.addEventListener("resize", check);
    return () => {
      mqReduced.removeEventListener("change", check);
      mqMobile.removeEventListener("change", check);
      window.removeEventListener("resize", check);
    };
  }, []);

  const jumpToSection = useCallback(
    (section: NavSectionId) => {
      if (section === "top") {
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      if (useStaticFallback) {
        const el = document.getElementById(
          section === "process"
            ? "process"
            : section === "about"
              ? "about"
              : section
        );
        el?.scrollIntoView({ behavior: "smooth" });
        return;
      }

      const wrap = storyWrapperRef.current;
      if (section === "process" && wrap) {
        const scrollable = Math.max(wrap.offsetHeight - window.innerHeight, 1);
        const top = wrap.offsetTop + scrollable * 0.46;
        window.scrollTo({ top, behavior: "smooth" });
        return;
      }
      if (section === "about" && wrap) {
        const scrollable = Math.max(wrap.offsetHeight - window.innerHeight, 1);
        const top = wrap.offsetTop + scrollable * 0.87;
        window.scrollTo({ top, behavior: "smooth" });
        return;
      }
      const target = document.getElementById(section);
      if (target) {
        target.scrollIntoView({ behavior: "smooth" });
        target.focus({ preventScroll: true });
      }
    },
    [useStaticFallback]
  );

  // Brief starter submit -> carry text to Contact textarea and focus it!
  const handleBriefSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = briefInput.trim();
    if (trimmed) {
      setContactBrief(trimmed);
    }
    const contactEl = document.getElementById("contact");
    contactEl?.scrollIntoView({ behavior: "smooth" });
    setTimeout(() => {
      contactTextareaRef.current?.focus({ preventScroll: true });
    }, 550);
  };

  const lastToneRef = useRef<HeaderTone>("paper");
  const lastSecRef = useRef<NavSectionId>("top");
  const lastFilmIdxRef = useRef(0);

  // Update the caption only when the nearest card changes.
  const syncDOMFromProgress = useCallback(
    (p: number, s1: number, s2: number, _s3: number, s4: number) => {
      const vh = window.innerHeight || 900;
      const nextFilmIdx = Math.round(s2 * (PROJECTS.length - 1));
      if (nextFilmIdx !== lastFilmIdxRef.current) {
        lastFilmIdxRef.current = nextFilmIdx;
        setActiveFilmstripIdx(nextFilmIdx);
      }

      // ---------- Hero Typography easing outward & pixel portrait fade ----------
      if (heroLayerRef.current) {
        const easeOutT = smoothstep(0.24, 0.72, s1);
        const heroOpacity = 1.0 - smoothstep(0.38, 0.68, s1);
        heroLayerRef.current.style.opacity = heroOpacity.toFixed(3);
        heroLayerRef.current.style.visibility =
          heroOpacity > 0.01 ? "visible" : "hidden";
        if (heroLeftRef.current) {
          heroLeftRef.current.style.transform = `translate3d(${(-easeOutT * 12).toFixed(2)}vw, 0, 0)`;
        }
        if (heroRightRef.current) {
          heroRightRef.current.style.transform = `translate3d(${(easeOutT * 12).toFixed(2)}vw, 0, 0)`;
        }
        if (heroMobileTitleRef.current) {
          heroMobileTitleRef.current.style.transform = `translate3d(0, ${(-easeOutT * 36).toFixed(1)}px, 0)`;
        }
      }
      if (heroPortraitRef.current) {
        // Larger crisp pixel portrait stays rock-solid while cards emerge, then gently dissolves before ribbon crosses center
        const pOp = 1.0 - smoothstep(0.31, 0.55, s1);
        const pScale = 1.0 - smoothstep(0.20, 0.56, s1) * 0.04;
        heroPortraitRef.current.style.opacity = pOp.toFixed(3);
        heroPortraitRef.current.style.transform = `translate3d(-50%, 0, 0) scale(${pScale.toFixed(4)})`;
        heroPortraitRef.current.style.pointerEvents = pOp > 0.25 ? "auto" : "none";
        heroPortraitRef.current.style.visibility = pOp > 0.01 ? "visible" : "hidden";
      }
      if (heroBottomBarRef.current) {
        const barOp = 1.0 - smoothstep(0.14, 0.42, s1);
        heroBottomBarRef.current.style.opacity = barOp.toFixed(3);
        heroBottomBarRef.current.style.pointerEvents =
          barOp > 0.2 ? "auto" : "none";
      }

      // ---------- Scene 02: Interactive Project Index ----------
      if (indexLayerRef.current) {
        const in2 =
          smoothstep(0.285, 0.34, p) * (1.0 - smoothstep(0.60, 0.64, p));
        indexLayerRef.current.style.opacity = in2.toFixed(3);
        indexLayerRef.current.style.pointerEvents =
          in2 > 0.35 ? "auto" : "none";
        indexLayerRef.current.style.visibility =
          in2 > 0.01 ? "visible" : "hidden";
      }

      // ---------- Scene 03: Project Brief Arc (crisp ivory, stays visible right until dark slab slides UP!) ----------
      if (briefLayerRef.current) {
        const in3 =
          smoothstep(0.62, 0.67, p) * (1.0 - smoothstep(0.735, 0.78, p));
        briefLayerRef.current.style.opacity = in3.toFixed(3);
        briefLayerRef.current.style.pointerEvents =
          in3 > 0.35 ? "auto" : "none";
        briefLayerRef.current.style.visibility =
          in3 > 0.01 ? "visible" : "hidden";
      }

      // ---------- Scene 04: Matte Obsidian (#0B0B0D) Rounded Slab slides UP cleanly (NO muddy gray crossfade!) ----------
      if (storyBgRef.current) {
        const slideT = smoothstep(0.0, 0.24, s4);
        const yPct = (1.0 - slideT) * 102;
        const rad = Math.round((1.0 - smoothstep(0.16, 0.26, s4)) * 36);
        storyBgRef.current.style.opacity = slideT > 0.002 ? "1" : "0";
        storyBgRef.current.style.transform = `translate3d(0, ${yPct.toFixed(2)}%, 0)`;
        storyBgRef.current.style.borderTopLeftRadius = `${rad}px`;
        storyBgRef.current.style.borderTopRightRadius = `${rad}px`;
      }
      if (portalGlowRef.current) {
        portalGlowRef.current.style.opacity = "0";
      }
      if (storyExitNavyRef.current) {
        // Solid obsidian background once slab has fully arrived
        storyExitNavyRef.current.style.opacity = s4 > 0.26 ? "1" : "0";
      }
      if (storyTextLayerRef.current) {
        const textIn =
          smoothstep(0.18, 0.34, s4);
        storyTextLayerRef.current.style.opacity = textIn.toFixed(3);
        storyTextLayerRef.current.style.pointerEvents =
          textIn > 0.35 ? "auto" : "none";
        storyTextLayerRef.current.style.visibility =
          textIn > 0.01 ? "visible" : "hidden";

        const lineCount = storyLinesRef.current.length;
        for (let i = 0; i < lineCount; i++) {
          const el = storyLinesRef.current[i];
          if (!el) continue;
          const start = 0.24 + i * 0.032;
          const lt = smoothstep(start, start + 0.09, s4);
          el.style.opacity = (0.45 + lt * 0.55).toFixed(3);
        }
        if (storySideRef.current) {
          const stOp = smoothstep(0.28, 0.40, s4);
          storySideRef.current.style.opacity = stOp.toFixed(3);
        }
      }

      // ---------- Adaptive Header Tone & Active Nav ----------
      // The gallery is below the pinned viewport until the last frame.
      const workEl = p >= 0.99 ? document.getElementById("work") : null;
      const contactEl = workEl && document.getElementById("contact");
      const footerEl = workEl && document.getElementById("site-footer");
      const workTop = workEl ? workEl.getBoundingClientRect().top : Infinity;
      const contactTop = contactEl
        ? contactEl.getBoundingClientRect().top
        : Infinity;
      const footerTop = footerEl ? footerEl.getBoundingClientRect().top : Infinity;

      let nextTone: HeaderTone = "paper";
      let nextSec: NavSectionId = "top";

      if (footerTop <= vh * 0.14) {
        nextTone = "dark";
        nextSec = "contact";
      } else if (contactTop <= vh * 0.42) {
        nextTone = "paper";
        nextSec = "contact";
      } else if (workTop <= vh * 0.14) {
        nextTone = "paper";
        nextSec = "work";
      } else if (s4 > 0.14) {
        nextTone = "dark";
        nextSec = "about";
      } else if (p >= 0.32) {
        nextTone = "paper";
        nextSec = "process";
      } else {
        nextTone = "paper";
        nextSec = "top";
      }

      if (nextTone !== lastToneRef.current) {
        lastToneRef.current = nextTone;
        setHeaderTone(nextTone);
      }
      if (nextSec !== lastSecRef.current) {
        lastSecRef.current = nextSec;
        setActiveSection(nextSec);
      }
    },
    []
  );

  // Master scroll target updater (native scroll -> targetProgress; OrbitStage smooths & calls syncDOM!)
  useEffect(() => {
    if (useStaticFallback) {
      const onScrollFallback = () => {
        const work = document.getElementById("work");
        const contact = document.getElementById("contact");
        const about = document.getElementById("about");
        const footer = document.getElementById("site-footer");
        const vh = window.innerHeight || 900;
        const footerTop = footer ? footer.getBoundingClientRect().top : Infinity;
        const contactTop = contact ? contact.getBoundingClientRect().top : Infinity;
        const workTop = work ? work.getBoundingClientRect().top : Infinity;
        const aboutTop = about ? about.getBoundingClientRect().top : Infinity;
        if (footerTop <= vh * 0.14) {
          setHeaderTone("dark");
          setActiveSection("contact");
        } else if (contactTop <= vh * 0.42) {
          setHeaderTone("paper");
          setActiveSection("contact");
        } else if (workTop <= vh * 0.14) {
          setHeaderTone("paper");
          setActiveSection("work");
        } else if (aboutTop <= vh * 0.5) {
          setHeaderTone("dark");
          setActiveSection("about");
        } else {
          setHeaderTone("paper");
          setActiveSection("top");
        }
      };
      onScrollFallback();
      window.addEventListener("scroll", onScrollFallback, { passive: true });
      return () => window.removeEventListener("scroll", onScrollFallback);
    }

    const state = storyStateRef.current;
    const wrap = storyWrapperRef.current;
    const layer = indexLayerRef.current;
    if (!wrap || !layer) return;

    const updateTarget = () => {
      const bounds = wrap.getBoundingClientRect();
      const range = Math.max(bounds.height - layer.clientHeight, 1);
      const target = clamp(-bounds.top / range, 0, 1);
      if (target !== state.targetProgress && state.manualFocusIndex !== null) {
        state.manualFocusIndex = null;
        setManualFocusIdx(null);
      }
      state.targetProgress = target;
      state.inView = bounds.bottom > 0;
      if (state.inView) state.invalidate();
      else {
        state.progress = 1;
        syncDOMFromProgress(1, 1, 1, 1, 1);
      }
    };

    // Use the actual space between the existing filters and controls, including
    // wrapping on narrow phones. Measure only when that layout changes.
    const top = layer.firstElementChild as HTMLElement;
    const bottom = layer.lastElementChild as HTMLElement;
    const measure = () => {
      const start = top.offsetTop + top.offsetHeight;
      const end = bottom.offsetTop;
      state.stripCenter = (start + end) / (2 * layer.clientHeight);
      state.stripHeight = Math.max(0.08, (end - start - 24) / layer.clientHeight);
      updateTarget();
    };
    const observer = new ResizeObserver(measure);
    for (const element of [layer, top, bottom, wrap]) observer.observe(element);
    measure();
    window.addEventListener("scroll", updateTarget, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", updateTarget);
    };
  }, [useStaticFallback, syncDOMFromProgress]);

  const matchedProjects = useMemo(() => {
    if (activeFilter === "All") return PROJECTS;
    return PROJECTS.filter((p) => p.categories.includes(activeFilter));
  }, [activeFilter]);

  const storyLines = [
    { key: "l1", content: <>I’m Diganta. I study IT</> },
    {
      key: "l2",
      content: (
        <>
          at <em className="italic text-[#EE753E]">UIT Burdwan</em> and run
        </>
      ),
    },
    {
      key: "l3",
      content: (
        <>
          <em className="italic text-[#EE753E]">HONEST.</em> — designing brands,
        </>
      ),
    },
    {
      key: "l4",
      content: <>building websites and</>,
    },
    {
      key: "l5",
      content: (
        <>
          exploring <em className="italic text-white/68">AI products.</em>
        </>
      ),
    },
  ];

  return (
    <div id="top" className="relative min-h-screen w-full">
      <StudioChrome />
      <SiteHeader
        tone={headerTone}
        activeSection={activeSection}
        onNavigate={jumpToSection}
      />

      <main>
        {useStaticFallback ? (
          <>
            <StaticHeroFallback
              onNavigateWork={() => jumpToSection("work")}
              isReducedMotion={isReducedMotion}
            />

            {/* Crisp native 3D-free Process & Brief flow (smooth 120Hz mobile scroll!) */}
            <section
              id="process"
              className="paper-surface px-[5vw] py-16 sm:py-24 border-t border-black/8"
            >
              <div className="mx-auto max-w-[1360px] grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
                <div className="lg:col-span-5">
                  <span className="studio-eyebrow border border-black/12 bg-white/85 text-[var(--ink)] mb-5">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#EE753E]" aria-hidden="true" />
                    02 · Process
                  </span>
                  <h2 className="font-serif text-[clamp(2.25rem,8.5vw,3.6rem)] leading-[1.04] tracking-[-0.028em] text-[var(--ink)]">
                    From a rough idea to{" "}
                    <em className="italic">shipped, living work.</em>
                  </h2>
                  <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                    + Define · + Design · + Build
                  </p>
                </div>

                <div className="lg:col-span-7 flex flex-col gap-5">
                  <div className="flex overflow-x-auto no-scrollbar gap-1.5 rounded-full border border-black/10 bg-white/90 p-1.5 max-w-full">
                    {filters.map((f) => {
                      const active = activeFilter === f.label;
                      return (
                        <button
                          key={f.label}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setActiveFilter(f.label)}
                          className={`inline-flex min-h-[36px] shrink-0 whitespace-nowrap items-center gap-1 rounded-full px-3.5 text-xs font-medium transition-colors ${
                            active
                              ? "bg-[#121110] text-white"
                              : "text-[var(--ink-muted)] hover:bg-black/5 hover:text-[var(--ink)]"
                          }`}
                        >
                          <span>{f.label}</span>
                          <sup className={`font-mono text-[9.5px] ${active ? "text-[#EE753E]" : "opacity-60"}`}>
                            {String(f.count).padStart(2, "0")}
                          </sup>
                        </button>
                      );
                    })}
                  </div>

                  <ul className="divide-y divide-black/10 border-y border-black/10">
                    {matchedProjects.map((p) => (
                      <li key={p.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedProject(p)}
                          className="flex w-full min-h-[68px] items-center gap-3.5 py-3 text-left active:bg-black/[0.03] hover:text-[#c94f1c] transition-colors"
                        >
                          <img
                            src={p.desktopImage}
                            alt=""
                            loading="lazy"
                            className="h-11 w-[70px] shrink-0 rounded-[8px] object-cover object-top border border-black/10"
                          />
                          <div className="min-w-0 flex-1">
                            <span className="block truncate text-[15px] font-medium tracking-[-0.015em] text-[var(--ink)]">
                              <span className="font-mono text-[11px] text-[#c94f1c] mr-2">
                                {p.index}
                              </span>
                              {p.name}
                            </span>
                            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink-muted)]">
                              {p.primaryCategory}
                            </span>
                          </div>
                          <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mx-auto mt-16 max-w-xl text-center">
                <h2 className="font-serif text-[clamp(2.35rem,9.5vw,3.4rem)] leading-[0.98] tracking-[-0.03em]">
                  What are you <em className="italic">building?</em>
                </h2>
                <p className="mt-3 text-sm sm:text-base text-[var(--ink-muted)]">
                  Tell me what you have in mind. A rough idea is enough.
                </p>
                <form
                  onSubmit={handleBriefSubmit}
                  className="mt-6 flex items-center gap-2 rounded-full bg-[#121110] p-1.5 pl-4 text-white shadow-[0_14px_32px_rgba(18,17,16,0.18)]"
                >
                  <Pencil className="h-4 w-4 text-white/60 shrink-0" aria-hidden="true" />
                  <label htmlFor="brief-fallback" className="visually-hidden">
                    Project idea
                  </label>
                  <input
                    id="brief-fallback"
                    type="text"
                    value={briefInput}
                    onChange={(e) => setBriefInput(e.target.value)}
                    placeholder="A website for my coffee shop…"
                    className="min-w-0 flex-1 bg-transparent py-2.5 text-[16px] text-white placeholder:text-white/50 focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Carry brief to contact form"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EE753E] text-white"
                  >
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </form>
              </div>
            </section>

            <section
              id="about"
              className="studio-obsidian-surface px-[4vw] pt-24 pb-32 sm:pt-32 sm:pb-40"
            >
              <div className="mx-auto max-w-[1320px]">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-end pb-14 border-b border-white/10">
                  <div className="lg:col-span-8">
                    <span className="studio-eyebrow border border-white/15 bg-white/[0.04] text-white/80 mb-6">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#EE753E]" aria-hidden="true" />
                      04 · About
                    </span>
                    <p className="font-serif text-[clamp(2.35rem,5vw,4.35rem)] leading-[1.03] tracking-[-0.028em] text-white">
                      I’m Diganta. I study IT at{" "}
                      <em className="italic text-[#EE753E]">UIT Burdwan</em> and
                      run <em className="italic text-[#EE753E]">HONEST.</em> —
                      designing brands, building websites and exploring{" "}
                      <em className="italic text-white/68">AI products.</em>
                    </p>
                  </div>
                  <div className="lg:col-span-4 lg:text-right flex flex-col lg:items-end gap-5">
                    <p className="text-sm sm:text-[15px] text-white/60 max-w-xs">
                      B.E. Information Technology · West Bengal, India
                    </p>
                    <div className="flex flex-wrap lg:justify-end items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setAboutOpen(true)}
                        className="studio-pill-btn min-h-[44px] bg-[#EE753E] px-5 text-xs font-medium text-white hover:bg-[#d85d27]"
                      >
                        <span>Full profile</span>
                        <ArrowUpRight className="studio-btn-arrow h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <a
                        href={SITE.cvUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="studio-pill-btn min-h-[44px] border border-white/20 bg-white/[0.04] px-5 text-xs font-mono uppercase tracking-[0.08em] text-white hover:bg-white/12"
                      >
                        <span>Résumé</span>
                        <ArrowUpRight className="studio-btn-arrow h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </div>

                <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-5">
                  {SITE.timeline.map((t, idx) => (
                    <article
                      key={t.year}
                      className="rounded-2xl border border-white/10 bg-[#141417] p-6 sm:p-7 flex flex-col justify-start min-h-[190px]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs uppercase tracking-[0.14em] text-[#EE753E]">
                          {t.year}
                        </span>
                        <span className="font-mono text-[11px] text-white/40">
                          + {String(idx + 1).padStart(2, "0")}
                        </span>
                      </div>
                      <div className="mt-7">
                        <h3 className="text-xl font-medium tracking-[-0.02em] text-white">
                          {t.label}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-white/62">
                          {t.detail}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </section>
          </>
        ) : (
          /* PINNED NATIVE-SCROLL STORY CHOREOGRAPHY (Scenes 01–04, crisp balanced pacing) */
          <div
            ref={storyWrapperRef}
            className="relative w-full h-[640vh] md:h-[760vh]"
          >
            {/* Anchor targets inside native scroll flow */}
            <div id="process" className="absolute top-[42%] left-0 h-px w-px" />
            <div id="about" className="absolute top-[82%] left-0 h-px w-px" />

            <div className="paper-surface sticky top-0 h-[100svh] w-full overflow-hidden">
              {/* Matte Obsidian (#0B0B0D) About slab sliding UP cleanly OVER brief & cards (zero bleed-through!) */}
              <div
                ref={storyBgRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-[32] bg-[#0b0b0d] opacity-0 will-change-transform"
                style={{ transform: "translate3d(0, 102%, 0)" }}
              />

              {/* Kept mounted ref harmlessly at 0 opacity */}
              <div
                ref={portalGlowRef}
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 z-[1] h-px w-px opacity-0"
              />

              {/* Solid #0b0b0d ground holding cleanly behind the overlapping rounded-t-[32px] Work slab */}
              <div
                ref={storyExitNavyRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-[33] bg-[#0b0b0d] opacity-0"
              />

              {/* LAYER 1 (z-10): Hero DOM Typography — BEHIND the cutout portrait & orbit cards */}
              <div
                ref={heroLayerRef}
                className="pointer-events-none absolute inset-0 z-10 flex flex-col"
              >
                {/* Mobile & Portrait Tablet composition (clean headroom above hair, zero dead gap) */}
                <div
                  ref={heroMobileTitleRef}
                  className="lg:hidden pt-[24svh] sm:pt-[18svh] px-[5vw] text-center will-change-transform"
                >
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-muted)] mb-3">
                    Portfolio · India
                  </p>
                  <h1 className="font-serif text-[clamp(3.35rem,14vw,6.8rem)] leading-[0.92] tracking-[-0.04em] text-[var(--ink)] whitespace-nowrap">
                    {SITE.firstName} <em className="italic">{SITE.lastName}</em>
                  </h1>
                  <p className="mt-3 text-[15px] sm:text-base text-[var(--ink-muted)]">
                    {SITE.role} ·{" "}
                    <span className="text-[#c94f1c] font-medium">
                      HONEST.
                    </span>
                  </p>
                </div>

                {/* Desktop split baseline around eye level — interactive halftone dot-matrix type! */}
                <div className="hidden lg:flex absolute inset-x-[4vw] top-[46%] -translate-y-1/2 items-start justify-between">
                  <div
                    ref={heroLeftRef}
                    className="hero-arrive pointer-events-auto will-change-transform"
                  >
                    <h1 className="sr-only">
                      {SITE.firstName} {SITE.lastName}
                    </h1>
                    <div className="font-serif h-[clamp(112px,11.2vw,160px)] w-[clamp(300px,28vw,430px)]">
                      <HalftoneRepulsion
                        mode="text"
                        text={SITE.firstName}
                        fontStyle="normal"
                        fontWeight={400}
                        textAlign="left"
                        baseColor="#121110"
                        accentColor="#EE753E"
                        gap={3.8}
                        radius={76}
                        globalPointer
                      />
                    </div>
                    <p className="mt-1.5 text-[15px] lg:text-[16px] text-[var(--ink-muted)] tracking-[-0.01em] pointer-events-none">
                      {SITE.role}
                    </p>
                    <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink-muted)]/75 pointer-events-none">
                      UIT Burdwan · B.E. IT · <IstClock />
                    </p>
                  </div>

                  <div
                    ref={heroRightRef}
                    className="hero-arrive-delay pointer-events-auto will-change-transform text-right"
                  >
                    <div className="font-serif italic h-[clamp(112px,11.2vw,160px)] w-[clamp(210px,19vw,290px)] ml-auto">
                      <HalftoneRepulsion
                        mode="text"
                        text={SITE.lastName}
                        fontStyle="italic"
                        fontWeight={400}
                        textAlign="right"
                        baseColor="#121110"
                        accentColor="#EE753E"
                        gap={3.8}
                        radius={76}
                        globalPointer
                      />
                    </div>
                    <p className="mt-1.5 text-[15px] lg:text-[16px] font-medium text-[#c94f1c] tracking-[-0.01em] pointer-events-none">
                      {SITE.studioLine}
                    </p>
                    <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink-muted)]/75 pointer-events-none">
                      {String(PROJECTS.length).padStart(2, "0")}{"\u00A0"}· Live projects · Web &amp; AI
                    </p>
                  </div>
                </div>
              </div>

              {/* LAYER 1.5 (z-15): Larger, crisp high-resolution spring-physics halftone portrait (optically centered right!) */}
              <div
                ref={heroPortraitRef}
                className="pointer-events-auto absolute bottom-0 left-[54%] sm:left-[52%] lg:left-[55%] z-[15] h-[54svh] w-[124vw] sm:h-[64svh] sm:w-[94vw] lg:h-[86svh] lg:w-[min(68vw,980px)] will-change-transform"
                style={{ transform: "translate3d(-50%, 0, 0)" }}
              >
                <HalftoneRepulsion
                  mode="image"
                  imageSrc={SITE.portrait.webp}
                  dotStyle="print"
                  objectFit="contain"
                  accentColor="#EE753E"
                  gap={3.6}
                  radius={88}
                  globalPointer
                  ariaLabel={SITE.portrait.alt}
                />
              </div>

              {/* LAYER 2 (z-20): One Persistent Three.js Canvas (8 cards emerge smoothly as you scroll!) */}
              <OrbitStage
                stateRef={storyStateRef}
                onSyncDOM={syncDOMFromProgress}
                onWebGLUnavailable={handleUnavailable}
              />

              {/* LAYER 3 (z-30): Hero Controls (outside the orbit on both mobile and desktop!) */}
              <div
                ref={heroBottomBarRef}
                className="pointer-events-auto absolute inset-x-[5vw] lg:inset-x-[4vw] top-[40svh] sm:top-[36svh] lg:top-auto lg:bottom-7 z-30 flex items-center justify-center lg:justify-between gap-3 sm:gap-4"
              >
                <button
                  type="button"
                  onClick={() => jumpToSection("work")}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-black/10 bg-[var(--paper)]/86 px-4 text-sm font-medium text-[var(--ink)] backdrop-blur-sm transition-colors hover:text-[var(--cobalt)]"
                >
                  <span>View work</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </button>

                <span className="hidden lg:inline-flex min-h-[40px] items-center gap-2 rounded-full border border-black/10 bg-[#f2efea]/92 px-4 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink)] backdrop-blur-sm pointer-events-none select-none shadow-[0_2px_10px_rgba(18,17,16,0.06)]">
                  Scroll to explore ↓
                </span>

                <button
                  type="button"
                  onClick={() => setOrbitPaused((p) => !p)}
                  aria-label={
                    orbitPaused ? "Resume orbit rotation" : "Pause orbit rotation"
                  }
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-black/12 bg-[var(--paper)]/80 px-4 text-xs font-mono uppercase tracking-[0.08em] text-[var(--ink)] backdrop-blur-sm transition-colors hover:bg-[var(--ink)] hover:text-[var(--paper)]"
                >
                  {orbitPaused ? (
                    <>
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Play</span>
                    </>
                  ) : (
                    <>
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Pause</span>
                    </>
                  )}
                </button>
              </div>

              {/* LAYER 4 (z-30): Scene 02 — Swiss-Editorial Studio Process & Archive */}
              <div
                ref={indexLayerRef}
                className="pointer-events-none invisible absolute inset-0 z-30 flex flex-col justify-between px-[4vw] pt-24 pb-8 opacity-0"
              >
                {/* Top header row: studio eyebrow + editorial filter pills */}
                <div className="mx-auto w-full max-w-[1360px] flex flex-col gap-5">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className="studio-eyebrow border border-black/12 bg-white/80 text-[var(--ink)]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#EE753E]" aria-hidden="true" />
                        02 · Process
                      </span>
                      <span className="hidden sm:inline font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                        + Define · + Design · + Build
                      </span>
                    </div>

                    <div
                      role="group"
                      aria-label="Filter projects by category"
                      className="flex flex-wrap items-center gap-1.5"
                    >
                      {filters.map((f) => {
                        const isActive = activeFilter === f.label;
                        const firstMatchIdx =
                          f.label === "All"
                            ? -1
                            : PROJECTS.findIndex((p) => p.categories.includes(f.label));
                        const firstMatchId =
                          firstMatchIdx >= 0 ? PROJECTS[firstMatchIdx].id : null;
                        return (
                          <button
                            key={f.label}
                            type="button"
                            aria-pressed={isActive}
                            onMouseEnter={() => {
                              if (firstMatchId) setHoveredProjectId(firstMatchId);
                            }}
                            onMouseLeave={() => setHoveredProjectId(null)}
                            onFocus={() => {
                              if (firstMatchId) setHoveredProjectId(firstMatchId);
                            }}
                            onBlur={() => setHoveredProjectId(null)}
                            onClick={() => {
                              setActiveFilter(f.label);
                              setManualFocusIdx(firstMatchIdx >= 0 ? firstMatchIdx : null);
                              setHoveredProjectId(null);
                            }}
                            className={`inline-flex min-h-[34px] items-center gap-1 rounded-full px-3.5 text-[12px] font-medium transition-colors cursor-pointer ${
                              isActive
                                ? "bg-[#121110] text-white"
                                : "border border-black/10 bg-white/65 text-[var(--ink-muted)] hover:bg-white hover:text-[var(--ink)]"
                            }`}
                          >
                            <span>{f.label}</span>
                            <sup
                              className={`font-mono text-[9.5px] ${
                                isActive ? "text-[#EE753E]" : "opacity-65"
                              }`}
                            >
                              {String(f.count).padStart(2, "0")}
                            </sup>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Clean Swiss-editorial headline sitting crisply ABOVE the filmstrip cards */}
                  <div className="mx-auto max-w-4xl text-center pt-1 sm:pt-2">
                    <h2 className="font-serif text-[clamp(2rem,3.6vw,3.2rem)] leading-[1.03] tracking-[-0.028em] text-[var(--ink)]">
                      From a rough idea to{" "}
                      <em className="italic">shipped, living work.</em>
                    </h2>
                  </div>
                </div>

                {/* Bottom row: crisp active project caption + Prev/Next + signature studio button */}
                {(() => {
                  const displayIdx = manualFocusIdx ?? activeFilmstripIdx;
                  const activeProj = PROJECTS[displayIdx] ?? PROJECTS[0];
                  return (
                    <div className="mx-auto flex w-full max-w-[1360px] flex-col sm:flex-row items-center justify-between gap-4 border-t border-black/12 pt-5">
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          aria-label="Previous project"
                          onClick={() => {
                            const cur = manualFocusIdx ?? activeFilmstripIdx;
                            const next = (cur - 1 + PROJECTS.length) % PROJECTS.length;
                            setManualFocusIdx(next);
                          }}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-black/12 bg-white/85 text-[var(--ink)] transition-colors hover:bg-[#121110] hover:text-white"
                        >
                          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label="Next project"
                          onClick={() => {
                            const cur = manualFocusIdx ?? activeFilmstripIdx;
                            const next = (cur + 1) % PROJECTS.length;
                            setManualFocusIdx(next);
                          }}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-black/12 bg-white/85 text-[var(--ink)] transition-colors hover:bg-[#121110] hover:text-white"
                        >
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="text-center">
                        <p
                          className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--ink-muted)]"
                        >
                          {activeProj.index} / {String(PROJECTS.length).padStart(2, "0")} ·{" "}
                          {activeProj.primaryCategory}
                        </p>
                        <p
                          className="mt-0.5 text-lg font-medium tracking-[-0.02em] text-[var(--ink)]"
                        >
                          {activeProj.name}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setSelectedProject(
                            PROJECTS[manualFocusIdx ?? activeFilmstripIdx] ?? activeProj
                          )
                        }
                        className="studio-pill-btn min-h-[42px] bg-[#121110] px-5 text-xs font-medium text-white hover:bg-[#EE753E]"
                      >
                        <span>Open project</span>
                        <ArrowUpRight className="studio-btn-arrow h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })()}
              </div>

              {/* LAYER 5 (z-30): Scene 03 — Project Brief */}
              <div
                ref={briefLayerRef}
                className="pointer-events-none invisible absolute inset-0 z-30 flex flex-col items-center justify-between px-[4vw] py-[14svh] sm:py-[16svh] opacity-0"
              >
                <div className="text-center">
                  <h2 className="font-serif text-[clamp(2.8rem,7vw,5.6rem)] leading-[0.95] tracking-[-0.03em] text-[var(--ink)]">
                    What are you <em className="italic">building?</em>
                  </h2>
                </div>

                <div className="w-full max-w-[440px] text-center">
                  <p className="mb-4 text-[15px] sm:text-base text-[var(--ink)]/78">
                    Tell me what you have in mind. A rough idea is enough.
                  </p>
                  <form
                    onSubmit={handleBriefSubmit}
                    className="flex items-center gap-2 rounded-full bg-[#171718] p-1.5 pl-4 text-white shadow-[0_18px_40px_rgba(18,17,16,0.22)]"
                  >
                    <Pencil
                      className="h-4 w-4 text-white/55 shrink-0"
                      aria-hidden="true"
                    />
                    <label htmlFor="story-brief-input" className="visually-hidden">
                      Describe your project idea
                    </label>
                    <input
                      id="story-brief-input"
                      type="text"
                      value={briefInput}
                      onChange={(e) => setBriefInput(e.target.value)}
                      placeholder="A website for my coffee shop…"
                      className="min-w-0 flex-1 bg-transparent py-2.5 text-[16px] text-white placeholder:text-white/48 focus:outline-none"
                    />
                    <button
                      type="submit"
                      aria-label="Send idea to contact brief"
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f2efea] text-[var(--ink)] transition-transform hover:scale-105"
                    >
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </form>
                </div>
              </div>

              {/* LAYER 6 (z-[35]): Scene 04 — Matte Obsidian Studio About Spread */}
              <div
                ref={storyTextLayerRef}
                className="on-dark pointer-events-none invisible absolute inset-0 z-[35] flex items-center px-[4vw] opacity-0"
              >
                <div className="mx-auto w-full max-w-[1320px]">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end pb-10 sm:pb-12 border-b border-white/10">
                    <div className="lg:col-span-8">
                      <span className="studio-eyebrow border border-white/15 bg-white/[0.04] text-white/80 mb-5 sm:mb-6">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#EE753E]" aria-hidden="true" />
                        04 · About
                      </span>
                      <p className="font-serif text-[clamp(2.25rem,4.9vw,4.35rem)] font-normal leading-[1.03] tracking-[-0.028em] text-white">
                        {storyLines.map((line, i) => (
                          <span
                            key={line.key}
                            ref={(el) => {
                              storyLinesRef.current[i] = el;
                            }}
                            className="block will-change-[opacity]"
                            style={{ opacity: 0.36 }}
                          >
                            {line.content}
                          </span>
                        ))}
                      </p>
                    </div>

                    <div className="lg:col-span-4 lg:text-right flex flex-col lg:items-end gap-4">
                      <p className="text-sm sm:text-[15px] text-white/58">
                        B.E. Information Technology · West Bengal, India
                      </p>
                      <div className="flex flex-wrap lg:justify-end items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setAboutOpen(true)}
                          className="studio-pill-btn min-h-[44px] bg-[#EE753E] px-5 text-xs font-medium text-white hover:bg-[#d85d27]"
                        >
                          <span>Full profile</span>
                          <ArrowUpRight className="studio-btn-arrow h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <a
                          href={SITE.cvUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="studio-pill-btn min-h-[44px] border border-white/20 bg-white/[0.04] px-5 text-xs font-mono uppercase tracking-[0.08em] text-white hover:bg-white/12"
                        >
                          <span>Résumé</span>
                          <ArrowUpRight className="studio-btn-arrow h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Studio-card timeline grid (matches ref_mix.mp4 dark matte slab rhythm, 100% real data!) */}
                  <div
                    ref={storySideRef}
                    className="mt-8 hidden sm:grid grid-cols-3 gap-4 lg:gap-5 opacity-0"
                  >
                    {SITE.timeline.map((t, idx) => (
                      <article
                        key={t.year}
                        className="rounded-2xl border border-white/10 bg-[#141417] p-5 lg:p-6 flex flex-col justify-start min-h-[158px] transition-colors duration-300 hover:border-[#EE753E]/45 hover:bg-[#19191d]"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs uppercase tracking-[0.14em] text-[#EE753E]">
                            {t.year}
                          </span>
                          <span className="font-mono text-[11px] text-white/38">
                            + {String(idx + 1).padStart(2, "0")}
                          </span>
                        </div>
                        <div className="mt-7">
                          <h3 className="text-[17px] lg:text-[19px] font-medium tracking-[-0.02em] text-white">
                            {t.label}
                          </h3>
                          <p className="mt-1.5 text-[13px] leading-relaxed text-white/60">
                            {t.detail}
                          </p>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SECTIONS 05–07: Seamless Luminous Blue Gallery, Mobile Showcase & Contact */}
        <BlueGallerySections
          onSelectProject={setSelectedProject}
          briefMessage={contactBrief}
          onBriefMessageChange={setContactBrief}
          contactTextareaRef={contactTextareaRef}
        />
      </main>

      <ProjectDialog
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />

      <AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />

      {/* Tiny helper note for short landscape notice (non-intrusive) */}
      {isShortLandscape && (
        <span className="sr-only">
          Static portrait layout active for short landscape viewport legibility.
        </span>
      )}
    </div>
  );
}
