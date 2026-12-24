"use client";

import Image from "next/image";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { ArrowUpRight, Pause, Play } from "lucide-react";
import { PROJECTS, type PortfolioProject } from "@/data/portfolio";

export interface LuminaSlide {
  id: string;
  title: string;
  description: string;
  category: string;
  media: string;
  project?: PortfolioProject;
}

interface LuminaInteractiveListProps {
  slides?: LuminaSlide[];
  onInspectProject?: (project: PortfolioProject) => void;
  autoSlideMs?: number;
  transitionDurationSec?: number;
}

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uTexture1;
  uniform sampler2D uTexture2;
  uniform float uProgress;
  uniform vec2 uResolution;
  uniform vec2 uTexture1Size;
  uniform vec2 uTexture2Size;
  uniform vec2 uPointer;     // Normalized 0..1 cursor position (bottom-left origin)
  uniform float uPointerAmt; // 0..1 active hover strength
  varying vec2 vUv;

  vec2 getCoverUV(vec2 uv, vec2 textureSize) {
    vec2 s = uResolution / max(textureSize, vec2(1.0));
    float scale = max(s.x, s.y);
    vec2 scaledSize = textureSize * scale;
    vec2 offset = vec2(
      (uResolution.x - scaledSize.x) * 0.5,
      uResolution.y - scaledSize.y
    );
    return clamp((uv * uResolution - offset) / max(scaledSize, vec2(1.0)), 0.0, 1.0);
  }

  void main() {
    vec2 uv1 = getCoverUV(vUv, uTexture1Size);
    vec2 uv2 = getCoverUV(vUv, uTexture2Size);

    float time = uProgress * 5.0;
    float maxR = length(uResolution) * 0.85;
    float br = uProgress * maxR;
    vec2 p = vUv * uResolution;
    vec2 c = uResolution * 0.5;
    float d = length(p - c);
    float nd = d / max(br, 0.001);
    float mask = smoothstep(br + 4.0, br - 4.0, d);

    vec4 oldImg = texture2D(uTexture1, uv1);
    vec4 newImg;

    if (mask > 0.0 && uProgress > 0.001 && uProgress < 0.999) {
      float ro = 0.065 * pow(smoothstep(0.32, 1.0, nd), 1.5);
      vec2 dir = (d > 0.0) ? (p - c) / d : vec2(0.0);
      vec2 distUV = uv2 - dir * ro;
      distUV += vec2(sin(time + nd * 9.0), cos(time * 0.8 + nd * 7.0)) * 0.012 * nd * mask;
      distUV = clamp(distUV, 0.0, 1.0);

      float ca = 0.014 * pow(smoothstep(0.32, 1.0, nd), 1.2);
      newImg = vec4(
        texture2D(uTexture2, clamp(distUV + dir * ca * 1.2, 0.0, 1.0)).r,
        texture2D(uTexture2, clamp(distUV + dir * ca * 0.2, 0.0, 1.0)).g,
        texture2D(uTexture2, clamp(distUV - dir * ca * 0.8, 0.0, 1.0)).b,
        1.0
      );

      float rim = smoothstep(0.95, 1.0, nd) * (1.0 - smoothstep(1.0, 1.015, nd));
      newImg.rgb += rim * 0.085;
    } else {
      newImg = texture2D(uTexture2, uv2);
    }

    if (uProgress > 0.94) {
      newImg = mix(newImg, texture2D(uTexture2, uv2), (uProgress - 0.94) / 0.06);
    }

    vec4 baseCol = mix(oldImg, newImg, mask);

    // Interactive halftone repulsion crater right over the Lumina showcase image!
    if (uPointerAmt > 0.005) {
      vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
      vec2 diff = (vUv - uPointer) * aspect;
      float pd = length(diff);
      float burst = (1.0 - smoothstep(0.0, 0.20, pd)) * uPointerAmt;
      if (burst > 0.005) {
        vec2 grid = vec2(78.0 * aspect.x, 78.0);
        vec2 cell = fract(vUv * grid) - 0.5;
        float dotR = mix(0.75, 0.34, burst);
        float dMask = 1.0 - smoothstep(dotR - 0.08, dotR + 0.04, length(cell));
        float hole = smoothstep(0.0, 0.065, pd);
        dMask *= mix(1.0, hole, uPointerAmt * 0.92);
        vec3 accent = vec3(0.933, 0.459, 0.243);
        vec3 burstCol = mix(baseCol.rgb, accent, smoothstep(0.12, 0.85, burst) * 0.90);
        baseCol.rgb = mix(vec3(0.04, 0.045, 0.065), burstCol, mix(1.0, dMask, smoothstep(0.02, 0.25, burst)));
      }
    }

    gl_FragColor = baseCol;
  }
`;

export function LuminaInteractiveList({
  slides: customSlides,
  onInspectProject,
  autoSlideMs = 5600,
  transitionDurationSec = 1.9,
}: LuminaInteractiveListProps) {
  const slides = useMemo<LuminaSlide[]>(() => {
    if (customSlides && customSlides.length > 0) return customSlides;
    return PROJECTS.map((p) => ({
      id: p.id,
      title: p.name,
      description: p.summary,
      category: p.primaryCategory,
      media: p.desktopImage,
      project: p,
    }));
  }, [customSlides]);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const descRef = useRef<HTMLParagraphElement>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [inView, setInView] = useState(true);
  const [webglReady, setWebglReady] = useState(false);

  const activeIndexRef = useRef(0);
  const isTransitioningRef = useRef(false);
  const progressBarRefs = useRef<(HTMLDivElement | null)[]>([]);
  const progressValRef = useRef(0);
  const texturesRef = useRef<THREE.Texture[]>([]);
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.OrthographicCamera | null>(null);
  const reducedMotionRef = useRef(false);
  const tweenRef = useRef<gsap.core.Tween | null>(null);

  const paintBars = useCallback((idx: number, frac: number) => {
    for (let i = 0; i < progressBarRefs.current.length; i++) {
      const el = progressBarRefs.current[i];
      if (!el) continue;
      const sx = i === idx ? frac : i < idx ? 1 : 0;
      el.style.transform = `scaleX(${sx.toFixed(4)})`;
      el.style.opacity = i === idx ? "1" : "0.42";
    }
  }, []);

  const renderOnce = useCallback(() => {
    if (rendererRef.current && sceneRef.current && cameraRef.current) {
      rendererRef.current.render(sceneRef.current, cameraRef.current);
    }
  }, []);

  const animateText = useCallback(
    (slide: LuminaSlide, idx: number, instant = false) => {
      const titleEl = titleRef.current;
      const descEl = descRef.current;
      if (!titleEl || !descEl) return;

      const renderChars = () => {
        titleEl.textContent = "";
        slide.title.split("").forEach((ch) => {
          const span = document.createElement("span");
          span.style.display = "inline-block";
          span.textContent = ch === " " ? "\u00A0" : ch;
          titleEl.appendChild(span);
        });
        descEl.textContent = slide.description;
      };

      if (instant || reducedMotionRef.current) {
        renderChars();
        gsap.set(titleEl.children, { opacity: 1, x: 0, y: 0, scale: 1 });
        gsap.set(descEl, { opacity: 1, y: 0 });
        return;
      }

      gsap.to(titleEl.children, {
        y: -16,
        opacity: 0,
        duration: 0.35,
        stagger: 0.015,
        ease: "power2.in",
      });
      gsap.to(descEl, {
        y: -10,
        opacity: 0,
        duration: 0.3,
        ease: "power2.in",
        onComplete: () => {
          renderChars();
          const children = titleEl.children;
          gsap.set(children, { opacity: 0 });
          gsap.set(descEl, { y: 18, opacity: 0 });

          if (idx % 4 === 0) {
            gsap.set(children, { y: 20 });
            gsap.to(children, {
              y: 0,
              opacity: 1,
              duration: 0.72,
              stagger: 0.025,
              ease: "power3.out",
            });
          } else if (idx % 4 === 1) {
            gsap.set(children, { y: -18 });
            gsap.to(children, {
              y: 0,
              opacity: 1,
              duration: 0.72,
              stagger: 0.024,
              ease: "power3.out",
            });
          } else if (idx % 4 === 2) {
            gsap.set(children, { x: 22 });
            gsap.to(children, {
              x: 0,
              opacity: 1,
              duration: 0.7,
              stagger: 0.022,
              ease: "power3.out",
            });
          } else {
            gsap.set(children, { scale: 0.85, y: 12 });
            gsap.to(children, {
              scale: 1,
              y: 0,
              opacity: 1,
              duration: 0.65,
              stagger: 0.025,
              ease: "power3.out",
            });
          }

          gsap.to(descEl, {
            y: 0,
            opacity: 1,
            duration: 0.75,
            delay: 0.14,
            ease: "power3.out",
          });
        },
      });
    },
    []
  );

  const navigateTo = useCallback(
    (targetIdx: number) => {
      if (targetIdx === activeIndexRef.current || isTransitioningRef.current) return;
      const slide = slides[targetIdx];
      if (!slide) return;

      const mat = materialRef.current;
      const curTex = texturesRef.current[activeIndexRef.current];
      const nextTex = texturesRef.current[targetIdx];

      activeIndexRef.current = targetIdx;
      progressValRef.current = 0;
      setActiveIndex(targetIdx);
      paintBars(targetIdx, 0);

      if (!mat || !curTex || !nextTex || reducedMotionRef.current) {
        if (mat && nextTex) {
          mat.uniforms.uTexture1.value = nextTex;
          mat.uniforms.uTexture1Size.value = nextTex.userData.size;
          mat.uniforms.uProgress.value = 0;
          renderOnce();
        }
        animateText(slide, targetIdx, true);
        return;
      }

      isTransitioningRef.current = true;
      mat.uniforms.uTexture1.value = curTex;
      mat.uniforms.uTexture2.value = nextTex;
      mat.uniforms.uTexture1Size.value = curTex.userData.size;
      mat.uniforms.uTexture2Size.value = nextTex.userData.size;

      animateText(slide, targetIdx);

      // Demand-driven GSAP WebGL update (renders ONLY during transition, 0% idle GPU!)
      tweenRef.current?.kill();
      tweenRef.current = gsap.fromTo(
        mat.uniforms.uProgress,
        { value: 0 },
        {
          value: 1,
          duration: transitionDurationSec,
          ease: "power2.inOut",
          onUpdate: renderOnce,
          onComplete: () => {
            mat.uniforms.uProgress.value = 0;
            mat.uniforms.uTexture1.value = nextTex;
            mat.uniforms.uTexture1Size.value = nextTex.userData.size;
            renderOnce();
            isTransitioningRef.current = false;
          },
        }
      );
    },
    [slides, animateText, transitionDurationSec, paintBars, renderOnce]
  );

  // Initialize Three.js renderer + textures (clean npm imports, zero CDN scripts)
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = canvas?.parentElement;
    if (!canvas || !stage) return;

    reducedMotionRef.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reducedMotionRef.current) setIsPaused(true);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const rect = stage.getBoundingClientRect();
    const w = Math.max(rect.width, 320);
    const h = Math.max(rect.height, 200);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h, false);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const mat = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        uTexture1: { value: null },
        uTexture2: { value: null },
        uProgress: { value: 0 },
        uResolution: { value: new THREE.Vector2(w, h) },
        uTexture1Size: { value: new THREE.Vector2(1280, 800) },
        uTexture2Size: { value: new THREE.Vector2(1280, 800) },
        uPointer: { value: new THREE.Vector2(0.5, 0.5) },
        uPointerAmt: { value: 0.0 },
      },
    });

    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const quad = new THREE.Mesh(quadGeo, mat);
    scene.add(quad);

    rendererRef.current = renderer;
    sceneRef.current = scene;
    cameraRef.current = camera;
    materialRef.current = mat;

    const loader = new THREE.TextureLoader();
    const loaded: THREE.Texture[] = [];
    let cancelled = false;

    Promise.all(
      slides.map(
        (s) =>
          new Promise<THREE.Texture>((resolve, reject) => {
            loader.load(
              s.media,
              (tex) => {
                // Keep raw sRGB brightness exact (zero double-gamma darkening!)
                tex.colorSpace = THREE.NoColorSpace;
                tex.minFilter = THREE.LinearFilter;
                tex.magFilter = THREE.LinearFilter;
                tex.wrapS = THREE.ClampToEdgeWrapping;
                tex.wrapT = THREE.ClampToEdgeWrapping;
                tex.userData = {
                  size: new THREE.Vector2(
                    tex.image?.width || 1280,
                    tex.image?.height || 800
                  ),
                };
                resolve(tex);
              },
              undefined,
              reject
            );
          })
      )
    )
      .then((texList) => {
        if (cancelled) {
          texList.forEach((t) => t.dispose());
          return;
        }
        texturesRef.current = texList;
        loaded.push(...texList);
        if (texList.length >= 2) {
          mat.uniforms.uTexture1.value = texList[0];
          mat.uniforms.uTexture2.value = texList[1];
          mat.uniforms.uTexture1Size.value = texList[0].userData.size;
          mat.uniforms.uTexture2Size.value = texList[1].userData.size;
          renderer.render(scene, camera);
          setWebglReady(true);
        }
      })
      .catch(() => {
        // Static image fallback remains visible beneath
      });

    animateText(slides[0], 0, true);
    paintBars(0, 0);

    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const rw = Math.max(entry.contentRect.width, 320);
      const rh = Math.max(entry.contentRect.height, 200);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(rw, rh, false);
      mat.uniforms.uResolution.value.set(rw, rh);
      renderer.render(scene, camera);
    });
    ro.observe(stage);

    // Demand-driven pointer halftone burst over Lumina showcase (0% idle GPU!)
    const pTarget = { x: 0.5, y: 0.5, amt: 0 };
    const pCur = { x: 0.5, y: 0.5, amt: 0 };
    let pRaf = 0;
    const stepPointer = () => {
      if (cancelled) {
        pRaf = 0;
        return;
      }
      pCur.x += (pTarget.x - pCur.x) * 0.22;
      pCur.y += (pTarget.y - pCur.y) * 0.22;
      pCur.amt += (pTarget.amt - pCur.amt) * 0.14;
      mat.uniforms.uPointer.value.set(pCur.x, pCur.y);
      mat.uniforms.uPointerAmt.value = pCur.amt;
      renderer.render(scene, camera);
      if (
        Math.abs(pTarget.amt - pCur.amt) > 0.004 ||
        Math.abs(pTarget.x - pCur.x) > 0.001 ||
        Math.abs(pTarget.y - pCur.y) > 0.001 ||
        pTarget.amt > 0.01
      ) {
        pRaf = requestAnimationFrame(stepPointer);
      } else {
        pCur.amt = 0;
        mat.uniforms.uPointerAmt.value = 0;
        renderer.render(scene, camera);
        pRaf = 0;
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (reducedMotionRef.current || e.pointerType === "touch") return;
      const r = stage.getBoundingClientRect();
      pTarget.x = (e.clientX - r.left) / Math.max(r.width, 1);
      pTarget.y = 1 - (e.clientY - r.top) / Math.max(r.height, 1);
      pTarget.amt = 1;
      if (!pRaf) pRaf = requestAnimationFrame(stepPointer);
    };
    const onPointerLeave = () => {
      pTarget.amt = 0;
      if (!pRaf) pRaf = requestAnimationFrame(stepPointer);
    };
    stage.addEventListener("pointermove", onPointerMove, { passive: true });
    stage.addEventListener("pointerleave", onPointerLeave, { passive: true });

    return () => {
      cancelled = true;
      if (pRaf) cancelAnimationFrame(pRaf);
      stage.removeEventListener("pointermove", onPointerMove);
      stage.removeEventListener("pointerleave", onPointerLeave);
      ro.disconnect();
      tweenRef.current?.kill();
      quadGeo.dispose();
      mat.dispose();
      loaded.forEach((t) => t.dispose());
      renderer.dispose();
    };
  }, [slides, animateText, paintBars]);

  // Pause auto-advance offscreen
  useEffect(() => {
    const wrap = wrapperRef.current;
    if (!wrap) return;
    const io = new IntersectionObserver(
      (entries) => {
        setInView(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.25 }
    );
    io.observe(wrap);
    return () => io.disconnect();
  }, []);

  // Zero-re-render rAF progress bar driver!
  useEffect(() => {
    if (isPaused || !inView || !webglReady || reducedMotionRef.current) return;

    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (document.hidden || isTransitioningRef.current) {
        last = now;
        return;
      }
      const dtMs = Math.min(now - last, 100);
      last = now;
      progressValRef.current += dtMs / autoSlideMs;
      if (progressValRef.current >= 1) {
        progressValRef.current = 0;
        navigateTo((activeIndexRef.current + 1) % slides.length);
      } else {
        paintBars(activeIndexRef.current, progressValRef.current);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPaused, inView, webglReady, autoSlideMs, slides.length, navigateTo, paintBars]);

  const activeSlide = slides[activeIndex] ?? slides[0];

  return (
    <div
      ref={wrapperRef}
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured projects showcase"
      className="lumina-slider relative w-full overflow-hidden rounded-[22px] border border-black/10 bg-[#0b0b0d] shadow-[0_24px_64px_rgba(18,17,16,0.14)] grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px]"
    >
      {/* Left: 100% pure unobstructed WebGL glass-refraction stage (flush edge-to-edge on desktop!) */}
      <div
        className="relative w-full aspect-[16/10] lg:aspect-auto lg:min-h-[600px] lg:h-full bg-[#141417] overflow-hidden"
      >
        <Image
          width={1280}
          height={800}
          unoptimized
          src={activeSlide.media}
          alt={activeSlide.title}
          className={`absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-500 ${
            webglReady ? "opacity-0" : "opacity-100"
          }`}
        />

        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 h-full w-full block transition-opacity duration-700 ${
            webglReady ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>

      {/* Right: Museum-grade matte obsidian editorial control rail */}
      <aside className="flex flex-col justify-between bg-[#0b0b0d] border-t lg:border-t-0 lg:border-l border-white/10 p-5 sm:p-6">
        {/* Top bar: counter + pause/play */}
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/10">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-white/85">
            <span className="h-1.5 w-1.5 rounded-full bg-[#EE753E]" aria-hidden="true" />
            <span>{String(activeIndex + 1).padStart(2, "0")}</span>
            <span className="opacity-35">/</span>
            <span className="opacity-65">{String(slides.length).padStart(2, "0")}</span>
            <span className="mx-0.5 opacity-30">·</span>
            <span className="text-[#EE753E]">{activeSlide.category}</span>
          </div>

          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            aria-label={isPaused ? "Play project showcase" : "Pause project showcase"}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-white/16 bg-white/[0.04] px-3 font-mono text-[10px] uppercase tracking-[0.1em] text-white/85 transition-colors hover:bg-white hover:text-[#0b0b0d]"
          >
            {isPaused ? (
              <>
                <Play className="h-3 w-3" aria-hidden="true" />
                <span>Play</span>
              </>
            ) : (
              <>
                <Pause className="h-3 w-3" aria-hidden="true" />
                <span>Pause</span>
              </>
            )}
          </button>
        </div>

        {/* Active slide editorial copy */}
        <div className="py-4">
          <h3
            ref={titleRef}
            className="font-serif text-[clamp(1.85rem,3vw,2.6rem)] leading-[0.98] tracking-[-0.025em] text-white"
          >
            {activeSlide.title}
          </h3>
          <p
            ref={descRef}
            className="mt-2 text-[13.5px] leading-relaxed text-white/66 line-clamp-3"
          >
            {activeSlide.description}
          </p>

          {activeSlide.project && onInspectProject && (
            <button
              type="button"
              onClick={() => onInspectProject(activeSlide.project!)}
              className="studio-pill-btn mt-4 min-h-[40px] bg-[#EE753E] px-5 py-2 text-xs font-medium text-white hover:bg-[#d85d27]"
            >
              <span>Open project</span>
              <ArrowUpRight className="studio-btn-arrow h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Vertical interactive numbered index on desktop / horizontal strip on mobile */}
        <nav
          aria-label="Choose featured project slide"
          className="flex lg:flex-col gap-2 lg:gap-0 overflow-x-auto lg:overflow-x-visible no-scrollbar border-t border-white/10 pt-3 lg:pt-2"
        >
          {slides.map((slide, i) => {
            const isActive = i === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => navigateTo(i)}
                aria-current={isActive ? "true" : undefined}
                className="group min-w-[100px] lg:min-w-0 lg:w-full text-left lg:py-1.5 focus-visible:outline-white shrink-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`truncate font-mono text-[10.5px] uppercase tracking-[0.08em] transition-colors ${
                      isActive
                        ? "text-white font-medium"
                        : "text-white/48 group-hover:text-white/85"
                    }`}
                  >
                    <span className={`mr-2 ${isActive ? "text-[#EE753E]" : "opacity-55"}`}>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {slide.title}
                  </span>
                </div>
                <div className="mt-1.5 h-[1.5px] w-full overflow-hidden rounded-full bg-white/12">
                  <div
                    ref={(el) => {
                      progressBarRefs.current[i] = el;
                    }}
                    className="h-full w-full origin-left rounded-full bg-[#EE753E]"
                    style={{
                      transform: i < activeIndex ? "scaleX(1)" : "scaleX(0)",
                      opacity: isActive ? 1 : 0.32,
                    }}
                  />
                </div>
              </button>
            );
          })}
        </nav>
      </aside>
    </div>
  );
}

export const Component = LuminaInteractiveList;
export default LuminaInteractiveList;
