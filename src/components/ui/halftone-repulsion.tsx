"use client";

import React, { useEffect, useRef } from "react";

interface Dot {
  hx: number;
  hy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  cr: number;
  cg: number;
  cb: number;
  awake: boolean;
}

interface HalftoneRepulsionProps {
  mode: "text" | "image";
  text?: string;
  imageSrc?: string;
  className?: string;
  /** CSS font family override (e.g. 'var(--font-instrument-serif)') */
  fontFamily?: string;
  fontStyle?: "normal" | "italic";
  fontWeight?: number | string;
  textAlign?: "left" | "center" | "right";
  /** Base dot hex color for text mode */
  baseColor?: string;
  /** Accent hex color when displaced by cursor (matches screen recording coral-orange) */
  accentColor?: string;
  /** Grid step in CSS pixels */
  gap?: number;
  /** Repulsion radius in CSS pixels */
  radius?: number;
  /** Accessible label */
  ariaLabel?: string;
  /** Image vertical crop alignment (0 = top, 0.5 = center) */
  objectPositionY?: number;
  /** If true, paints dots onto a transparent overlay only on pointer interaction */
  overlayOnHover?: boolean;
  /** "print" boosts shadow contrast & dot density for monochrome images on light ivory paper */
  dotStyle?: "default" | "print";
  /** Object fit mode for image sampling */
  objectFit?: "cover" | "contain";
  /** Track pointer via window so overlapping transparent wrappers never block hover */
  globalPointer?: boolean;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const num = parseInt(
    clean.length === 3 ? clean.replace(/(.)/g, "$1$1") : clean,
    16
  );
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function HalftoneRepulsion({
  mode,
  text = "Diganta",
  imageSrc,
  className = "",
  fontFamily,
  fontStyle = "normal",
  fontWeight = 400,
  textAlign = "center",
  baseColor = "#121110",
  accentColor = "#EE753E",
  gap = 4.5,
  radius = 74,
  ariaLabel,
  objectPositionY = 0.2,
  overlayOnHover = false,
  dotStyle = "default",
  objectFit = "cover",
  globalPointer = false,
}: HalftoneRepulsionProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const [baseR, baseG, baseB] = hexToRgb(baseColor);
    const [accR, accG, accB] = hexToRgb(accentColor);

    let dots: Dot[] = [];
    let activeDots: Dot[] = [];
    let restCanvas: HTMLCanvasElement | null = null;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let running = false;
    let disposed = false;

    const pointer = { x: -9999, y: -9999, active: false };

    const buildRestCanvas = () => {
      if (overlayOnHover || width < 2 || height < 2) {
        restCanvas = null;
        return;
      }
      const off = document.createElement("canvas");
      off.width = Math.round(width * dpr);
      off.height = Math.round(height * dpr);
      const octx = off.getContext("2d");
      if (!octx) return;
      octx.setTransform(dpr, 0, 0, dpr, 0, 0);
      octx.clearRect(0, 0, width, height);
      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        octx.fillStyle = `rgb(${d.cr},${d.cg},${d.cb})`;
        octx.beginPath();
        octx.arc(d.hx, d.hy, d.r, 0, Math.PI * 2);
        octx.fill();
      }
      restCanvas = off;
    };

    const drawStatic = () => {
      ctx.clearRect(0, 0, width, height);
      if (overlayOnHover) return;
      if (restCanvas) {
        ctx.drawImage(restCanvas, 0, 0, width, height);
      }
    };

    const drawFrame = (stepPhysics: boolean): boolean => {
      if (!stepPhysics && !overlayOnHover) {
        drawStatic();
        return false;
      }

      ctx.clearRect(0, 0, width, height);

      if (overlayOnHover && !pointer.active && activeDots.length === 0) {
        return false;
      }

      // Draw subtle dark crater hole strictly under active cursor so image pixels visibly burst out
      if (overlayOnHover && pointer.active) {
        const grad = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          radius * 0.12,
          pointer.x,
          pointer.y,
          radius * 0.95
        );
        grad.addColorStop(0, "rgba(10, 12, 18, 0.96)");
        grad.addColorStop(0.62, "rgba(10, 12, 18, 0.80)");
        grad.addColorStop(1, "rgba(10, 12, 18, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, radius * 0.95, 0, Math.PI * 2);
        ctx.fill();
      }

      const rSq = radius * radius;
      if (stepPhysics && pointer.active) {
        // Wake only dots inside pointer radius
        for (let i = 0; i < dots.length; i++) {
          const d = dots[i];
          if (d.awake) continue;
          const dx = d.x - pointer.x;
          const dy = d.y - pointer.y;
          if (dx * dx + dy * dy < rSq) {
            d.awake = true;
            activeDots.push(d);
          }
        }
      }

      if (!overlayOnHover) {
        if (restCanvas) ctx.drawImage(restCanvas, 0, 0, width, height);
        if (activeDots.length === 0) return false;

        // Erase home circles of displaced dots cleanly in one composite pass
        ctx.save();
        ctx.globalCompositeOperation = "destination-out";
        ctx.fillStyle = "#000";
        ctx.beginPath();
        for (let i = 0; i < activeDots.length; i++) {
          const d = activeDots[i];
          ctx.moveTo(d.hx + d.r + 0.8, d.hy);
          ctx.arc(d.hx, d.hy, d.r + 0.8, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.restore();
      }

      const nextActive: Dot[] = [];
      for (let i = 0; i < activeDots.length; i++) {
        const d = activeDots[i];
        let stillMoving = false;
        if (stepPhysics) {
          if (pointer.active) {
            const dx = d.x - pointer.x;
            const dy = d.y - pointer.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < rSq && distSq > 0.001) {
              const dist = Math.sqrt(distSq);
              const f = (1 - dist / radius) * 8.2;
              d.vx += (dx / dist) * f;
              d.vy += (dy / dist) * f;
            }
          }

          const hx = d.hx - d.x;
          const hy = d.hy - d.y;
          d.vx += hx * 0.14;
          d.vy += hy * 0.14;
          d.vx *= 0.76;
          d.vy *= 0.76;
          d.x += d.vx;
          d.y += d.vy;

          if (
            Math.abs(d.vx) > 0.04 ||
            Math.abs(d.vy) > 0.04 ||
            Math.abs(hx) > 0.1 ||
            Math.abs(hy) > 0.1
          ) {
            stillMoving = true;
          } else {
            d.x = d.hx;
            d.y = d.hy;
            d.vx = 0;
            d.vy = 0;
            d.awake = false;
          }
        }

        const disp = Math.hypot(d.x - d.hx, d.y - d.hy);
        if (overlayOnHover && disp < 0.8) {
          const pDist = Math.hypot(d.hx - pointer.x, d.hy - pointer.y);
          if (!pointer.active || pDist > radius * 1.15) {
            if (stillMoving) nextActive.push(d);
            continue;
          }
        }

        const t = Math.min(1, disp / 26);
        const cr = (d.cr + (accR - d.cr) * t) | 0;
        const cg = (d.cg + (accG - d.cg) * t) | 0;
        const cb = (d.cb + (accB - d.cb) * t) | 0;
        const rad = d.r * (1 - t * 0.16);

        ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, rad, 0, Math.PI * 2);
        ctx.fill();

        if (stillMoving) nextActive.push(d);
      }

      if (overlayOnHover && pointer.active) {
        // Also reveal subtle rim dots near cursor on hover overlay cards
        for (let i = 0; i < dots.length; i++) {
          const d = dots[i];
          if (d.awake) continue;
          const pDist = Math.hypot(d.hx - pointer.x, d.hy - pointer.y);
          if (pDist <= radius * 1.15 && pDist > radius * 0.55) {
            ctx.fillStyle = `rgb(${d.cr},${d.cg},${d.cb})`;
            ctx.beginPath();
            ctx.arc(d.hx, d.hy, d.r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      activeDots = nextActive;
      return activeDots.length > 0;
    };

    const startLoop = () => {
      if (running || prefersReduced || disposed) return;
      running = true;
      const tick = () => {
        if (disposed || document.hidden) {
          running = false;
          return;
        }
        const stillMoving = drawFrame(true);
        if (stillMoving || pointer.active) {
          rafId = requestAnimationFrame(tick);
        } else {
          running = false;
          if (overlayOnHover) ctx.clearRect(0, 0, width, height);
        }
      };
      rafId = requestAnimationFrame(tick);
    };

    const sampleFromText = () => {
      if (width < 2 || height < 2) return;
      const off = document.createElement("canvas");
      off.width = width;
      off.height = height;
      const octx = off.getContext("2d");
      if (!octx) return;

      const resolvedFont =
        fontFamily ||
        getComputedStyle(container).fontFamily ||
        "Instrument Serif, Georgia, serif";
      // Size consistently by box height so left ("Diganta") and right ("Pal") match cap height!
      const targetFs = height * 0.90;
      octx.font = `${fontStyle} ${fontWeight} ${Math.round(targetFs)}px ${resolvedFont}`;
      const measured = octx.measureText(text).width;
      const fit =
        measured > width * 0.92 ? (width * 0.92) / Math.max(measured, 1) : 1;
      const fs = Math.max(24, Math.round(targetFs * fit));
      octx.font = `${fontStyle} ${fontWeight} ${fs}px ${resolvedFont}`;
      octx.fillStyle = "#ffffff";
      octx.textAlign = textAlign;
      octx.textBaseline = "middle";
      const tx =
        textAlign === "left" ? 4 : textAlign === "right" ? width - 8 : width * 0.5;
      octx.fillText(text, tx, height * 0.52);

      const data = octx.getImageData(0, 0, width, height).data;
      const nextDots: Dot[] = [];
      const baseRVal = gap * 0.43;

      for (let y = gap * 0.5; y < height; y += gap) {
        const yi = Math.floor(y);
        for (let x = gap * 0.5; x < width; x += gap) {
          const xi = Math.floor(x);
          const a = data[(yi * width + xi) * 4 + 3];
          if (a > 75) {
            nextDots.push({
              hx: x,
              hy: y,
              x,
              y,
              vx: 0,
              vy: 0,
              r: baseRVal * (0.76 + 0.24 * (a / 255)),
              cr: baseR,
              cg: baseG,
              cb: baseB,
              awake: false,
            });
          }
        }
      }
      dots = nextDots;
      activeDots = [];
      buildRestCanvas();
      drawFrame(false);
    };

    const sampleFromImage = (img: HTMLImageElement) => {
      if (width < 2 || height < 2) return;
      const off = document.createElement("canvas");
      off.width = width;
      off.height = height;
      const octx = off.getContext("2d");
      if (!octx) return;

      const iw = img.naturalWidth || 1;
      const ih = img.naturalHeight || 1;
      const scale =
        objectFit === "contain"
          ? Math.min(width / iw, height / ih)
          : Math.max(width / iw, height / ih);
      const sw = iw * scale;
      const sh = ih * scale;
      const ox = (width - sw) * 0.5;
      const oy =
        objectFit === "contain"
          ? height - sh // Flush bottom for cutout hero portrait!
          : (height - sh) * objectPositionY;

      octx.clearRect(0, 0, width, height);
      octx.drawImage(img, ox, oy, sw, sh);

      const data = octx.getImageData(0, 0, width, height).data;
      const nextDots: Dot[] = [];
      const maxR = dotStyle === "print" ? gap * 0.49 : gap * 0.44;

      for (let y = gap * 0.5; y < height; y += gap) {
        const yi = Math.floor(y);
        for (let x = gap * 0.5; x < width; x += gap) {
          const xi = Math.floor(x);
          const p = (yi * width + xi) * 4;
          const a = data[p + 3];
          if (a < 85) continue;
          let r = data[p];
          let g = data[p + 1];
          let b = data[p + 2];
          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

          if (dotStyle === "print") {
            // High-clarity Leica halftone curve: crisp black eyes/glasses/hair, open highlights on cheeks & shirt!
            const norm = Math.min(1, Math.max(0, (lum - 0.04) * 1.10));
            const curve = Math.pow(norm, 1.16) * 0.88;
            const ink = Math.round(12 + curve * 218);
            r = ink;
            g = Math.max(10, ink - 1);
            b = Math.max(9, ink - 3);
            const tone = ink / 255;
            // Full bold dots in shadows (eyes, brows, glasses), lighter crisp dots in highlights for unmistakable likeness!
            const rad = maxR * (0.28 + 0.72 * (1 - tone));
            nextDots.push({
              hx: x,
              hy: y,
              x,
              y,
              vx: 0,
              vy: 0,
              r: rad,
              cr: r,
              cg: g,
              cb: b,
              awake: false,
            });
          } else {
            nextDots.push({
              hx: x,
              hy: y,
              x,
              y,
              vx: 0,
              vy: 0,
              r: maxR * (0.45 + 0.55 * lum),
              cr: r,
              cg: g,
              cb: b,
              awake: false,
            });
          }
        }
      }
      dots = nextDots;
      activeDots = [];
      buildRestCanvas();
      if (!overlayOnHover) drawFrame(false);
    };

    let loadedImg: HTMLImageElement | null = null;

    const rebuild = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (mode === "text") {
        sampleFromText();
      } else if (loadedImg) {
        sampleFromImage(loadedImg);
      }
    };

    if (mode === "image" && imageSrc) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        if (disposed) return;
        loadedImg = img;
        rebuild();
        if (pointer.active) startLoop();
      };
      img.src = imageSrc;
    } else {
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
          if (!disposed) rebuild();
        });
      }
      rebuild();
    }

    const ro = new ResizeObserver(() => {
      if (!running) rebuild();
    });
    ro.observe(container);

    const onMove = (e: PointerEvent) => {
      if (prefersReduced) return;
      if (globalPointer) {
        const cs = getComputedStyle(container);
        if (cs.visibility === "hidden" || parseFloat(cs.opacity) < 0.15) {
          if (pointer.active) {
            pointer.active = false;
            startLoop();
          }
          return;
        }
      }
      const rect = canvas.getBoundingClientRect();
      const lx = e.clientX - rect.left;
      const ly = e.clientY - rect.top;
      if (globalPointer) {
        const pad = radius * 0.6;
        const inside =
          lx >= -pad &&
          lx <= rect.width + pad &&
          ly >= -pad &&
          ly <= rect.height + pad;
        if (!inside) {
          if (pointer.active) {
            pointer.active = false;
            startLoop();
          }
          return;
        }
      }
      pointer.x = lx;
      pointer.y = ly;
      pointer.active = true;
      startLoop();
    };
    const onLeave = () => {
      pointer.active = false;
      startLoop();
    };

    if (globalPointer) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("pointerleave", onLeave, { passive: true });
      window.addEventListener("pointercancel", onLeave, { passive: true });
    } else {
      canvas.addEventListener("pointermove", onMove, { passive: true });
      canvas.addEventListener("pointerdown", onMove, { passive: true });
      canvas.addEventListener("pointerleave", onLeave, { passive: true });
      canvas.addEventListener("pointercancel", onLeave, { passive: true });
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      if (globalPointer) {
        window.removeEventListener("pointermove", onMove);
        document.removeEventListener("pointerleave", onLeave);
        window.removeEventListener("pointercancel", onLeave);
      } else {
        canvas.removeEventListener("pointermove", onMove);
        canvas.removeEventListener("pointerdown", onMove);
        canvas.removeEventListener("pointerleave", onLeave);
        canvas.removeEventListener("pointercancel", onLeave);
      }
    };
  }, [
    mode,
    text,
    imageSrc,
    fontFamily,
    fontStyle,
    fontWeight,
    textAlign,
    baseColor,
    accentColor,
    gap,
    radius,
    objectPositionY,
    overlayOnHover,
    dotStyle,
    objectFit,
    globalPointer,
  ]);

  return (
    <div
      ref={containerRef}
      role={ariaLabel ? "img" : undefined}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
      className={`relative w-full h-full select-none ${className}`}
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full touch-pan-y"
      />
    </div>
  );
}
