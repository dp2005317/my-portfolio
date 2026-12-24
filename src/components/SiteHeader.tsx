"use client";

import React, { useEffect, useId, useRef } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { SITE } from "@/data/portfolio";
import { LiquidMetalButton } from "@/components/ui/liquid-metal-button";

export type HeaderTone = "paper" | "dark" | "blue";
export type NavSectionId = "top" | "process" | "about" | "work" | "contact";

interface SiteHeaderProps {
  tone: HeaderTone;
  activeSection: NavSectionId;
  onNavigate: (section: NavSectionId) => void;
}

const NAV_ITEMS: { id: Exclude<NavSectionId, "top">; label: string; href: string }[] = [
  { id: "work", label: "Work", href: "#work" },
  { id: "process", label: "Process", href: "#process" },
  { id: "about", label: "About", href: "#about" },
  { id: "contact", label: "Contact", href: "#contact" },
];

function OrigamiMark({ inverted }: { inverted: boolean }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M3 16.5L11.2 4L14.5 11.4L3 16.5Z"
        fill={inverted ? "#FFFFFF" : "#121110"}
      />
      <path
        d="M14.5 11.4L21 8.5L12.6 20.5L9.4 13.7L14.5 11.4Z"
        fill="#EE753E"
      />
    </svg>
  );
}

export function SiteHeader({ tone, activeSection, onNavigate }: SiteHeaderProps) {
  const menuId = useId();
  const popoverRef = useRef<HTMLDivElement>(null);

  // Conditionally load popover polyfill only when missing (Modern Web Guidance)
  useEffect(() => {
    if (typeof HTMLElement !== "undefined" && !Object.hasOwn(HTMLElement.prototype, "popover")) {
      // Native fallback: no external package needed, button toggles hidden attribute
    }
  }, []);

  const isDark = tone === "dark";
  const isBlue = tone === "blue";
  const isInverted = isDark || isBlue;

  const brandColor = isInverted ? "text-white" : "text-[var(--ink)]";
  const capsuleClass = isBlue
    ? "bg-[#0b0b0d]/84 border-white/15 text-white/85 backdrop-blur-sm"
    : isDark
      ? "bg-[#141417]/82 border-white/14 text-white/85 backdrop-blur-sm"
      : "bg-white/90 border-black/10 text-[var(--ink)]/78 backdrop-blur-sm shadow-[0_4px_18px_rgba(18,17,16,0.06)]";

  const activePillStyle: React.CSSProperties = isBlue
    ? {
        ["--pill-active-bg" as string]: "#EE753E",
        ["--pill-active-fg" as string]: "#FFFFFF",
      }
    : isDark
      ? {
          ["--pill-active-bg" as string]: "rgba(255,255,255,0.2)",
          ["--pill-active-fg" as string]: "#FFFFFF",
        }
      : {
          ["--pill-active-bg" as string]: "#121110",
          ["--pill-active-fg" as string]: "#F7F5F2",
        };

  const mobileBtnClass = isInverted
    ? "bg-white/12 border-white/20 text-white backdrop-blur-md"
    : "bg-white/80 border-black/12 text-[var(--ink)] backdrop-blur-md shadow-sm";

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    id: NavSectionId
  ) => {
    e.preventDefault();
    const pop = popoverRef.current;
    if (pop && "hidePopover" in pop) {
      try {
        if (pop.matches(":popover-open")) pop.hidePopover();
      } catch {
        // ignore if unsupported
      }
    }
    onNavigate(id);
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 pointer-events-none transition-colors duration-200 ${
        isInverted ? "on-dark" : ""
      }`}
    >
      <div className="mx-auto flex h-16 sm:h-[72px] w-full items-center justify-between px-[4vw]">
        {/* Brand mark & name */}
        <a
          href="#top"
          onClick={(e) => handleLinkClick(e, "top")}
          className={`pointer-events-auto inline-flex min-h-[44px] items-center gap-2 rounded-full pr-2 text-sm sm:text-[15px] font-semibold tracking-[-0.02em] transition-colors duration-300 ${brandColor}`}
        >
          <OrigamiMark inverted={isInverted} />
          <span>{SITE.name}</span>
        </a>

        {/* Centered floating capsule nav (desktop / tablet) */}
        <nav
          aria-label="Primary"
          className={`pointer-events-auto hidden md:flex items-center rounded-full border p-1 transition-colors duration-300 ${capsuleClass}`}
          style={activePillStyle}
        >
          <ul className="nav-pill-group flex items-center gap-0.5">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <li key={item.id}>
                  <a
                    href={item.href}
                    aria-current={isActive ? "true" : undefined}
                    onClick={(e) => handleLinkClick(e, item.id)}
                    className={`nav-pill-link inline-flex items-center rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors duration-200 ${
                      isActive
                        ? "is-active-link"
                        : isInverted
                          ? "hover:text-white"
                          : "hover:text-[var(--ink)]"
                    }`}
                  >
                    {item.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Right actions */}
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="hidden sm:inline-flex items-center">
            <LiquidMetalButton
              label="Start a project"
              width={148}
              onClick={() => onNavigate("contact")}
            />
          </div>

          {/* Compact mobile menu (native popover) */}
          <button
            type="button"
            aria-label="Open navigation menu"
            aria-controls={menuId}
            popoverTarget={menuId}
            popoverTargetAction="toggle"
            style={{ anchorName: "--mobile-menu-btn" } as React.CSSProperties}
            className={`md:hidden inline-flex h-11 w-11 items-center justify-center rounded-full border transition-colors ${mobileBtnClass}`}
          >
            <Menu className="h-4.5 w-4.5" aria-hidden="true" />
          </button>

          <div
            ref={popoverRef}
            id={menuId}
            {...({ popover: "auto" } as Record<string, string>)}
            className="mobile-menu-popover rounded-2xl border border-black/10 bg-[#f6f4ef]/96 p-3 text-[var(--ink)] shadow-2xl backdrop-blur-xl"
          >
            <div className="flex items-center justify-between border-b border-black/10 pb-2.5 px-2">
              <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                Navigation
              </span>
              <button
                type="button"
                aria-label="Close navigation menu"
                popoverTarget={menuId}
                popoverTargetAction="hide"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <ul className="mt-2 space-y-1">
              {NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <li key={item.id}>
                    <a
                      href={item.href}
                      aria-current={isActive ? "true" : undefined}
                      onClick={(e) => handleLinkClick(e, item.id)}
                      className={`flex min-h-[44px] items-center justify-between rounded-xl px-3.5 text-base font-medium transition-colors ${
                        isActive
                          ? "bg-[var(--ink)] text-[var(--paper)]"
                          : "hover:bg-black/5"
                      }`}
                    >
                      <span>{item.label}</span>
                      <ArrowUpRight className="h-4 w-4 opacity-60" aria-hidden="true" />
                    </a>
                  </li>
                );
              })}
            </ul>
            <div className="mt-3 border-t border-black/10 pt-3">
              <a
                href="#contact"
                onClick={(e) => handleLinkClick(e, "contact")}
                className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full bg-[var(--cobalt)] px-4 text-sm font-medium text-white"
              >
                <span>Start a project</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
