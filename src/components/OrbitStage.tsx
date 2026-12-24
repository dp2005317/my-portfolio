"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { PROJECTS, SITE } from "@/data/portfolio";

export interface StoryStateRef {
  /** Target normalized scroll progress from native window scroll (0..1) */
  targetProgress: number;
  /** Inertially smoothed progress locked across WebGL + DOM (0..1) */
  progress: number;
  /** Scene 01 sub-progress (0..1) */
  s1: number;
  /** Scene 02 sub-progress (0..1) */
  s2: number;
  /** Scene 03 sub-progress (0..1) */
  s3: number;
  /** Scene 04 sub-progress (0..1) */
  s4: number;
  /** Active filter category in Scene 02 (null or "All" = all) */
  activeFilter: string | null;
  /** Hovered / keyboard-focused project ID in Scene 02 */
  previewProjectId: string | null;
  /** Manually selected filmstrip focus index in Scene 02 (null = scroll-driven) */
  manualFocusIndex: number | null;
  /** Selected project IDs matching filter/hover */
  highlightedIds: Set<string>;
  /** Whether auto-orbit is paused by user */
  orbitPaused: boolean;
  /** Whether story canvas is currently visible in viewport */
  inView: boolean;
  invalidate: () => void;
  stripCenter: number;
  stripHeight: number;
}

interface OrbitStageProps {
  stateRef: React.MutableRefObject<StoryStateRef>;
  onSyncDOM?: (progress: number, s1: number, s2: number, s3: number, s4: number) => void;
  onWebGLUnavailable?: () => void;
}

const CARD_VERTEX_SHADER = /* glsl */ `
  uniform float uBend;
  uniform float uBendAxis;
  varying vec2 vUv;
  varying float vWorldZ;
  varying float vNormalZ;
  varying vec2 vScreenNDC;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float nx = (uv.x - 0.5) * 2.0;
    float ny = (uv.y - 0.5) * 2.0;
    float bend = uBend * (1.0 - nx * nx);
    pos.z += mix(bend, uBend * (nx * nx - 0.35), uBendAxis);
    pos.z -= uBend * 0.12 * ny * ny * (1.0 - uBendAxis);

    vec4 worldPos = modelMatrix * vec4(pos, 1.0);
    vWorldZ = worldPos.z;
    vec3 worldNorm = normalize(mat3(modelMatrix) * vec3(-nx * uBend * 1.4, 0.0, 1.0));
    vNormalZ = worldNorm.z;

    vec4 clip = projectionMatrix * viewMatrix * worldPos;
    vScreenNDC = clip.xy / max(clip.w, 0.0001);
    gl_Position = clip;
  }
`;

// Clip only the parts of a card that are physically behind the DOM halftone.
// Use the same alpha cutout, containment, optical centre and fade as the photo.
const OCCLUSION = `
  uniform sampler2D uPortrait;
  uniform vec4 uBounds;
  uniform vec2 uResolution;
  uniform float uPortraitOpacity;
  varying float vWorldZ;
  float visibility() {
    if (uPortraitOpacity <= 0.0 || vWorldZ > 0.05) return 1.;
    vec2 uv = (gl_FragCoord.xy / uResolution - uBounds.xy) / uBounds.zw;
    if (any(lessThan(uv,vec2(0.))) || any(greaterThan(uv,vec2(1.)))) return 1.;
    float mask = texture2D(uPortrait,uv).a;
    return 1. - mask*uPortraitOpacity*(1.-smoothstep(-.05,.05,vWorldZ));
  }
`;

const CARD_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uOpacity;
  uniform float uCornerRadius;
  uniform float uAspect;
  uniform float uDim;        // 0 = normal, 1 = desaturated/dimmed
  uniform float uHighlight;  // 0..1 gentle edge sheen when hovered/front
  uniform vec2 uPointerNDC;  // Cursor in NDC (-1..1)
  uniform float uPointerAmt; // 0..1 smoothed cursor activity

  varying vec2 vUv;
  ${OCCLUSION}
  varying float vNormalZ;
  varying vec2 vScreenNDC;

  float roundedBoxSDF(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + vec2(r);
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {

    // Aspect-corrected rounded-rectangle SDF with crisp screen-space AA
    vec2 centered = vUv - 0.5;
    vec2 p = vec2(centered.x * uAspect, centered.y);
    vec2 halfSize = vec2(0.5 * uAspect, 0.5);
    float d = roundedBoxSDF(p, halfSize, uCornerRadius);
    float aa = max(fwidth(d), 0.0025);
    float mask = 1.0 - smoothstep(-aa, aa, d);

    if (mask * uOpacity < 0.005) discard;

    vec2 sDiff = vScreenNDC - uPointerNDC;
    sDiff.x *= 1.5;
    float sDist = length(sDiff);
    float burstZone = (1.0 - smoothstep(0.0, 0.24, sDist)) * uPointerAmt;

    vec2 sampleUv = vUv;
    float dotMask = 1.0;
    float orangeMix = 0.0;
    if (burstZone > 0.005) {
      vec2 dir = sDist > 0.0005 ? normalize(sDiff) : vec2(0.0);
      sampleUv = clamp(vUv - dir * burstZone * 0.045, 0.0, 1.0);
      // Quantize disturbed pixels into crisp circular halftone dots
      vec2 grid = vec2(44.0, 27.5);
      vec2 cell = fract(vUv * grid) - 0.5;
      float cDist = length(cell);
      float dotR = mix(0.75, 0.34, burstZone);
      dotMask = 1.0 - smoothstep(dotR - 0.08, dotR + 0.04, cDist);
      // Carve subtle crater center while rim dots glow warm coral-orange #EE753E
      float hole = smoothstep(0.0, 0.085, sDist);
      dotMask *= mix(1.0, hole, uPointerAmt * 0.92);
      orangeMix = smoothstep(0.10, 0.85, burstZone);
    }

    vec4 tex = texture2D(uMap, sampleUv);
    vec3 col = tex.rgb;

    // Restrained grayscale mix when filtered out
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(col, mix(vec3(lum), vec3(0.92, 0.90, 0.87), 0.32), uDim * 0.65);

    // Subtle specular bevel along the inner rim (no glossy glare)
    float edge = smoothstep(-0.04, 0.0, d) * mask;
    float topHighlight = smoothstep(0.55, 1.0, vUv.y) * 0.06;
    float sheen = clamp(uHighlight * 0.08 + topHighlight * (0.4 + 0.6 * abs(vNormalZ)), 0.0, 0.14);
    col = mix(col, vec3(1.0), edge * 0.14 + sheen * 0.25);

    // Soft hairline edge darkening for crisp separation on paper & blue
    col *= 1.0 - edge * 0.05;

    // Very gentle atmospheric depth fade on far rear cards (keeps rich true brightness!)
    float depthShade = clamp(0.95 + 0.05 * smoothstep(-4.5, 2.5, vWorldZ), 0.93, 1.0);
    col *= depthShade;

    // Blend coral-orange glow strictly on displaced halftone dots
    vec3 accent = vec3(0.933, 0.459, 0.243);
    col = mix(col, accent, orangeMix * 0.88);
    // Dark matte crater void under scattered dots
    col = mix(vec3(0.04, 0.045, 0.06), col, mix(1.0, dotMask, smoothstep(0.02, 0.28, burstZone)));

    gl_FragColor = vec4(col, mask * uOpacity * visibility());
  }
`;

const SHADOW_FRAGMENT_SHADER = /* glsl */ `
  uniform float uOpacity;
  uniform float uCornerRadius;
  uniform float uAspect;
  varying vec2 vUv;
  ${OCCLUSION}

  float roundedBoxSDF(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + vec2(r);
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    // Scale UV coordinates inward to account for larger 1.44x/1.58x shadow quad
    vec2 p = vec2((vUv.x - 0.5) * uAspect * 1.44, (vUv.y - 0.5) * 1.58);
    float d = roundedBoxSDF(p, vec2(0.46 * uAspect, 0.45), uCornerRadius);
    float alpha = (1.0 - smoothstep(-0.02, 0.22, d)) * uOpacity;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(0.05, 0.05, 0.07, alpha * alpha * visibility());
  }
`;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

interface CardTarget {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  scale: number;
  opacity: number;
  bend: number;
  bendAxis: number;
  dim: number;
  highlight: number;
}

interface CardRig {
  projectId: string;
  index: number;
  group: THREE.Group;
  mesh: THREE.Mesh;
  shadow: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  shMat: THREE.ShaderMaterial;
  cur: CardTarget;
}

const CARD_ASPECT = 1.6;

export function OrbitStage({
  stateRef,
  onSyncDOM,
  onWebGLUnavailable,
}: OrbitStageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onSyncDOMRef = useRef(onSyncDOM);
  onSyncDOMRef.current = onSyncDOM;
  const onUnavailableRef = useRef(onWebGLUnavailable);
  onUnavailableRef.current = onWebGLUnavailable;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      onUnavailableRef.current?.();
      return;
    }

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const dprCap = 1.5;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;

    const scene = new THREE.Scene();
    const camZ = 10;
    const fovDeg = 38;
    const camera = new THREE.PerspectiveCamera(fovDeg, 16 / 9, 0.1, 120);
    camera.position.set(0, 0, camZ);
    camera.lookAt(0, 0, 0);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      onUnavailableRef.current?.();
    };
    canvas.addEventListener("webglcontextlost", handleContextLost);

    let rafId = 0;
    let isDisposed = false;
    let lastTime = performance.now();
    let schedule: () => void = () => {};

    const textureLoader = new THREE.TextureLoader();
    textureLoader.setCrossOrigin("anonymous");
    const textures: THREE.Texture[] = [];
    const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);

    const loadTex = (url: string) => {
      const tex = textureLoader.load(url, (t) => {
        t.needsUpdate = true;
        schedule();
      });
      tex.colorSpace = THREE.NoColorSpace;
      tex.anisotropy = maxAniso;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      textures.push(tex);
      return tex;
    };

    // Cutout alpha texture strictly for rear-card occlusion behind the DOM halftone portrait
    const portraitTex = loadTex(SITE.portrait.webp);
    const resolutionVec = new THREE.Vector2(1, 1);
    const boundsVec = new THREE.Vector4(0, 0, 1, 1);

    const cardGeo = new THREE.PlaneGeometry(CARD_ASPECT, 1, 10, 4);
    const shadowGeo = new THREE.PlaneGeometry(CARD_ASPECT * 1.44, 1.58, 1, 1);

    const cards: CardRig[] = PROJECTS.map((proj, i) => {
      const tex = loadTex(proj.desktopImage);

      const mat = new THREE.ShaderMaterial({
        vertexShader: CARD_VERTEX_SHADER,
        fragmentShader: CARD_FRAGMENT_SHADER,
        transparent: true,
        depthTest: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uMap: { value: tex },
          uOpacity: { value: 0 },
          uCornerRadius: { value: 0.048 },
          uAspect: { value: CARD_ASPECT },
          uDim: { value: 0 },
          uHighlight: { value: 0 },
          uBend: { value: 0 },
          uBendAxis: { value: 0 },
          uPointerNDC: { value: new THREE.Vector2(99, 99) },
          uPointerAmt: { value: 0 },
          uPortrait: { value: portraitTex },
          uBounds: { value: boundsVec },
          uResolution: { value: resolutionVec },
          uPortraitOpacity: { value: 1 },
        },
      });

      const shMat = new THREE.ShaderMaterial({
        vertexShader: CARD_VERTEX_SHADER,
        fragmentShader: SHADOW_FRAGMENT_SHADER,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          uOpacity: { value: 0 },
          uCornerRadius: { value: 0.07 },
          uAspect: { value: CARD_ASPECT },
          uBend: { value: 0 },
          uBendAxis: { value: 0 },
          uPortrait: { value: portraitTex },
          uBounds: { value: boundsVec },
          uResolution: { value: resolutionVec },
          uPortraitOpacity: { value: 1 },
        },
      });

      const group = new THREE.Group();
      const shadow = new THREE.Mesh(shadowGeo, shMat);
      shadow.position.set(0, -0.055, -0.04);
      const mesh = new THREE.Mesh(cardGeo, mat);
      group.add(shadow, mesh);
      scene.add(group);

      return {
        projectId: proj.id,
        index: i,
        group,
        mesh,
        shadow,
        mat,
        shMat,
        cur: {
          x: 0,
          y: -1.8,
          z: 0,
          rx: 0,
          ry: 0,
          rz: 0,
          scale: 0.72,
          opacity: 0,
          bend: 0.06,
          bendAxis: 0,
          dim: 0,
          highlight: 0,
        },
      };
    });

    const pointerTarget = { x: 0, y: 0 };
    const pointerCur = { x: 0, y: 0 };
    const pointerNDCTarget = { x: 99, y: 99 };
    const pointerNDCCur = { x: 99, y: 99 };
    let pointerActiveTarget = 0;
    let pointerActiveCur = 0;
    let isTouch = false;

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch" || prefersReduced) {
        isTouch = true;
        pointerActiveTarget = 0;
        return;
      }
      isTouch = false;
      pointerTarget.x = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      pointerTarget.y = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
      pointerNDCTarget.x = pointerTarget.x;
      pointerNDCTarget.y = -pointerTarget.y;
      pointerActiveTarget = 1;
      schedule();
    };
    const onPointerLeaveWin = () => {
      pointerActiveTarget = 0;
      schedule();
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onPointerLeaveWin, { passive: true });

    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let worldH = 2 * camZ * Math.tan(THREE.MathUtils.degToRad(fovDeg * 0.5));
    let worldW = worldH * (vw / Math.max(vh, 1));
    let portraitWorldW = 1;
    let portraitWorldH = 1;
    let portraitCenterX = 0;
    let portraitCenterY = 0;
    let faceExclusionBottom = -1.2;

    const layoutPortrait = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      const aspect = vw / Math.max(vh, 1);
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(dpr);
      renderer.setSize(vw, vh, false);
      resolutionVec.set(vw * dpr, vh * dpr);

      worldH = 2 * camZ * Math.tan(THREE.MathUtils.degToRad(fovDeg * 0.5));
      worldW = worldH * aspect;

      const cutoutAspect = SITE.portrait.width / SITE.portrait.height;
      let boxW: number;
      let boxH: number;
      let boxCenterFrac: number;
      if (vw >= 1024) {
        boxH = vh * 0.86;
        boxW = Math.min(vw * 0.68, 980);
        boxCenterFrac = 0.55;
      } else if (vw >= 640) {
        boxH = vh * 0.64;
        boxW = vw * 0.94;
        boxCenterFrac = 0.52;
      } else {
        boxH = vh * 0.54;
        boxW = vw * 1.24;
        boxCenterFrac = 0.54;
      }

      const fitScale = Math.min(boxW / SITE.portrait.width, boxH / SITE.portrait.height);
      const imgW = SITE.portrait.width * fitScale;
      const imgH = SITE.portrait.height * fitScale;
      const imgLeft = vw * boxCenterFrac - imgW * 0.5;
      boundsVec.set(imgLeft / vw, 0, imgW / vw, imgH / vh);

      portraitWorldH = (imgH / Math.max(vh, 1)) * worldH;
      portraitWorldW = portraitWorldH * cutoutAspect;
      portraitCenterX = (boxCenterFrac - 0.5) * worldW;
      portraitCenterY = -worldH * 0.5 + portraitWorldH * 0.5;
      const portraitTopY = portraitCenterY + portraitWorldH * 0.5;
      faceExclusionBottom = portraitTopY - portraitWorldH * 0.66;
      schedule();
    };

    layoutPortrait();
    window.addEventListener("resize", layoutPortrait);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(layoutPortrait).catch(() => {});
    }

    let autoPhase = 0.88;
    let capturedPhase = autoPhase;
    let scrollWasActive = false;
    let firstFrameSnapped = false;

    const projectCardTarget = (
      rig: CardRig,
      phaseNow: number,
      st: StoryStateRef,
      out: CardTarget
    ) => {
      const localIdx = rig.index;
      const projCount = PROJECTS.length;
      const isMobile = vw < 768;
      const isTabletPortrait = vw >= 768 && vw < 1024;

      const s1 = clamp(st.s1, 0, 1);
      const widenT = smoothstep(0.32, 0.62, s1);
      const ribbonT = smoothstep(0.56, 0.80, s1);
      const toStackT = smoothstep(0.78, 1.0, s1);

      const scrollAdvance = s1 * ((Math.PI * 2) / 3) * 1.15;
      const theta = phaseNow - scrollAdvance + localIdx * ((Math.PI * 2) / projCount);
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const densityScale = projCount > 6 ? 0.84 : 1.0;
      const orbitCardScale = isMobile
        ? clamp(worldW * 0.21 * densityScale, 0.50, 0.78)
        : isTabletPortrait
          ? clamp(worldW * 0.14 * densityScale, 0.60, 0.84)
          : (clamp(worldW * 0.088, 0.72, 1.02) / (CARD_ASPECT / 1.48)) * densityScale;

      const radiusX = isMobile
        ? worldW * 0.43 * lerp(1, 1.4, widenT)
        : isTabletPortrait
          ? worldW * 0.41 * lerp(1, 1.4, widenT)
          : worldW * 0.385 * lerp(1, 1.42, widenT);
      const radiusZ = isMobile
        ? 1.5 * lerp(1, 1.35, widenT)
        : isTabletPortrait
          ? 1.85 * lerp(1, 1.35, widenT)
          : 2.35 * lerp(1, 1.35, widenT);

      const baseChestY = isMobile
        ? portraitCenterY - portraitWorldH * 0.22
        : isTabletPortrait
          ? portraitCenterY - portraitWorldH * 0.20
          : portraitCenterY - portraitWorldH * 0.25;
      const verticalDrop = isMobile ? 0.34 : isTabletPortrait ? 0.40 : 0.44;
      const slightTilt = isMobile ? 0.04 : 0.08;

      let ox = radiusX * cosT;
      let oy = baseChestY - verticalDrop * sinT + slightTilt * cosT;
      let oz = radiusZ * sinT;

      if (widenT < 0.85) {
        const projScale = camZ / Math.max(camZ - oz, 1.0);
        const halfCardH = 0.5 * orbitCardScale * projScale;
        const projTop = oy * projScale + halfCardH;
        const guardBlend = 1.0 - smoothstep(0.45, 0.85, widenT);
        const faceCenterX = portraitCenterX - portraitWorldW * 0.07;
        const headHalfSpan = portraitWorldW * 0.24;
        const hDist = Math.abs(ox - faceCenterX);
        const xSpan = headHalfSpan + orbitCardScale * 0.92;
        if (hDist < xSpan && projTop > faceExclusionBottom) {
          const xBlend = 1.0 - smoothstep(headHalfSpan * 0.65, xSpan, hDist);
          const pushDown = (projTop - faceExclusionBottom) / projScale;
          oy -= pushDown * guardBlend * xBlend;
        }
      }

      if (!isMobile && !isTouch && !prefersReduced && s1 < 0.45) {
        ox += (6 / Math.max(vw, 1)) * worldW * pointerCur.x * (1 - ribbonT);
        oy += -(6 / Math.max(vh, 1)) * worldH * pointerCur.y * (1 - ribbonT);
      }

      const ory = -sinT * 0.10 + cosT * 0.32 * (sinT > 0 ? -0.55 : 0.55);
      const orx = 0.08 * sinT;
      const orz = -cosT * 0.045;
      const oOpacity = isMobile ? clamp(smoothstep(-0.98, -0.52, sinT), 0.35, 1.0) : 1.0;

      // Zero rotating cards at rest (s1 = 0); emerge smoothly as visitor scrolls
      const scrollReveal = smoothstep(0.03, 0.24, s1);
      const revealedOpacity = oOpacity * scrollReveal;
      const revealedScale = orbitCardScale * lerp(0.70, 1.0, scrollReveal);

      // Sweeping Ribbon state (strictly 8 distinct project cards)
      const projHalf = Math.max((projCount - 1) / 2, 1);
      const ribbonSlot = (localIdx - projHalf) / projHalf;
      const ribbonSpanX = isMobile ? worldW * 1.15 : worldW * 0.78;
      const rxPos = ribbonSlot * ribbonSpanX;
      const ryPos = ribbonSlot * worldH * 0.24 + Math.sin(ribbonSlot * 1.8) * worldH * 0.03;
      const rzPos = Math.cos(ribbonSlot * 1.6) * 0.9 - 0.1;
      const rScale = isMobile
        ? orbitCardScale * 0.92
        : lerp(0.84, 1.08, Math.pow(Math.max(0, Math.cos(ribbonSlot * 1.2)), 1.2));
      const rRotY = -ribbonSlot * 0.18;
      const rRotZ = isMobile ? 0.08 : 0.11;

      let x = lerp(ox, rxPos, ribbonT);
      let y = lerp(oy, ryPos, ribbonT);
      let z = lerp(oz, rzPos, ribbonT);
      let rx = lerp(orx, 0.04, ribbonT);
      let ry = lerp(ory, rRotY, ribbonT);
      let rz = lerp(orz, rRotZ, ribbonT);
      let scale = lerp(revealedScale, rScale, ribbonT);
      let opacity = lerp(revealedOpacity, 1.0, ribbonT);
      let bend = lerp(0.085, 0.06, ribbonT);
      let bendAxis = 0;

      // Scene 02: Clean editorial filmstrip centered inside measured stripCenter/stripHeight
      const scrollFocus = clamp(st.s2, 0, 1) * Math.max(projCount - 1, 0);
      const previewIdx = st.previewProjectId
        ? PROJECTS.findIndex((p) => p.id === st.previewProjectId)
        : -1;
      const focusIdx =
        previewIdx >= 0
          ? previewIdx
          : st.manualFocusIndex !== null
            ? clamp(st.manualFocusIndex, 0, Math.max(projCount - 1, 0))
            : scrollFocus;

      const offset = localIdx - focusIdx;
      const absOff = Math.abs(offset);
      const availStripH = Math.max(0.24, st.stripHeight) * worldH;
      const stripCenterY = (0.5 - st.stripCenter) * worldH;
      // Big, dramatic gallery card scale filling ~70% of the measured open gap (zero tiny 1.18 clamp!)
      const maxFocusScale = isMobile
        ? clamp(availStripH * 0.72, 0.85, 1.35)
        : clamp(
            Math.min(availStripH * 0.68, (worldW * 0.34) / CARD_ASPECT),
            1.45,
            2.65
          );
      const cardSpacing = isMobile
        ? worldW * 0.82
        : maxFocusScale * CARD_ASPECT * 0.88 + 0.55;

      const sx = offset * cardSpacing;
      const sy = stripCenterY - absOff * 0.04;
      const sz = 1.05 - Math.min(absOff, 3.0) * 1.15 - absOff * absOff * 0.06;
      const sry = clamp(-offset * 0.16, -0.34, 0.34);
      const sScale = isMobile
        ? lerp(maxFocusScale, maxFocusScale * 0.62, clamp(absOff, 0, 1.3) / 1.3)
        : lerp(maxFocusScale, maxFocusScale * 0.66, clamp(absOff / 2.0, 0, 1));

      const isMatch = st.highlightedIds.has(rig.projectId);
      const filterActive = Boolean(st.activeFilter && st.activeFilter !== "All");
      let dim = 0;
      let highlight = 0;
      let sOpacity = clamp(1.0 - smoothstep(1.9, 3.1, absOff), 0, 1);

      if (filterActive && !isMatch) {
        dim = 0.85;
        sOpacity *= 0.25;
      } else if (absOff < 0.45) {
        highlight = 1.0 - absOff / 0.45;
      } else {
        dim = clamp(absOff * 0.16, 0, 0.32);
      }

      if (st.progress <= 0.34) {
        x = lerp(x, sx, toStackT);
        y = lerp(y, sy, toStackT);
        z = lerp(z, sz, toStackT);
        rx = lerp(rx, 0, toStackT);
        ry = lerp(ry, sry, toStackT);
        rz = lerp(rz, 0, toStackT);
        scale = lerp(scale, sScale, toStackT);
        opacity = lerp(opacity, sOpacity, toStackT);
        bend = lerp(bend, 0.035, toStackT);
      } else {
        x = sx;
        y = sy;
        z = sz;
        rx = 0;
        ry = sry;
        rz = 0;
        scale = sScale;
        opacity = sOpacity;
        bend = 0.035;
      }

      // Scene 03: Balanced Horizontal Gallery Arc (8 unique cards)
      if (st.s3 > 0) {
        const t3 = smoothstep(0.0, 0.50, st.s3);
        const arcSlot = (localIdx - projHalf) / projHalf;
        const edgeFactor = Math.abs(arcSlot);
        const arcSpread = isMobile ? worldW * 0.85 : worldW * 0.62;
        const ax = arcSlot * arcSpread;
        const ay = isMobile ? 0.0 : -0.18 + edgeFactor * 0.18;
        const az = lerp(-3.6, 1.15, Math.pow(edgeFactor, 1.25));
        const ary = -arcSlot * 0.42;
        const aScale = isMobile
          ? lerp(0.60, 0.96, edgeFactor)
          : lerp(0.58, 0.96, Math.pow(edgeFactor, 1.05));

        x = lerp(x, ax, t3);
        y = lerp(y, ay, t3);
        z = lerp(z, az, t3);
        rx = lerp(rx, 0, t3);
        ry = lerp(ry, ary, t3);
        rz = lerp(rz, 0, t3);
        scale = lerp(scale, aScale, t3);
        bend = lerp(bend, 0.04, t3);
        dim = lerp(dim, 0, t3);
        opacity = lerp(opacity, 1.0, t3);
      }

      // Scene 04: Tuck cards outward & fade as matte obsidian slab slides cleanly over
      if (st.s4 > 0) {
        const s4 = clamp(st.s4, 0, 1);
        const tuckT = smoothstep(0.0, 0.28, s4);
        opacity = lerp(opacity, 0.0, tuckT);
        scale = lerp(scale, scale * 0.88, tuckT);
      }

      out.x = x;
      out.y = y;
      out.z = z;
      out.rx = rx;
      out.ry = ry;
      out.rz = rz;
      out.scale = scale;
      out.opacity = opacity;
      out.bend = bend;
      out.bendAxis = bendAxis;
      out.dim = dim;
      out.highlight = highlight;
    };

    const tempTarget: CardTarget = {
      x: 0,
      y: 0,
      z: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      scale: 1,
      opacity: 0,
      bend: 0,
      bendAxis: 0,
      dim: 0,
      highlight: 0,
    };

    const renderFrame = (now: number) => {
      rafId = 0;
      if (isDisposed) return;

      const dt = Math.min((now - lastTime) * 0.001, 0.05);
      lastTime = now;

      const st = stateRef.current;
      if (document.hidden || !st.inView) {
        if (canvas.style.visibility !== "hidden") {
          canvas.style.visibility = "hidden";
        }
        return;
      }
      if (canvas.style.visibility !== "visible") {
        canvas.style.visibility = "visible";
      }

      let stillMoving = false;
      if (!firstFrameSnapped) {
        st.progress = st.targetProgress;
      } else {
        const diff = st.targetProgress - st.progress;
        if (Math.abs(diff) < 0.00018) {
          st.progress = st.targetProgress;
        } else {
          st.progress += diff * (1 - Math.exp(-9.0 * dt));
          stillMoving = true;
        }
      }

      const p = clamp(st.progress, 0, 1);
      st.s1 = clamp(p / 0.34, 0, 1);
      st.s2 = clamp((p - 0.34) / 0.26, 0, 1);
      st.s3 = clamp((p - 0.60) / 0.14, 0, 1);
      st.s4 = clamp((p - 0.74) / 0.26, 0, 1);
      onSyncDOMRef.current?.(p, st.s1, st.s2, st.s3, st.s4);

      const pDamp = 1 - Math.exp(-8.5 * dt);
      const ptrDamp = 1 - Math.exp(-14.0 * dt);
      if (Math.abs(pointerTarget.x - pointerCur.x) > 0.002 || Math.abs(pointerTarget.y - pointerCur.y) > 0.002) {
        pointerCur.x += (pointerTarget.x - pointerCur.x) * pDamp;
        pointerCur.y += (pointerTarget.y - pointerCur.y) * pDamp;
        if (st.s1 > 0.02 && st.s4 < 0.2) stillMoving = true;
      } else {
        pointerCur.x = pointerTarget.x;
        pointerCur.y = pointerTarget.y;
      }
      if (Math.abs(pointerNDCTarget.x - pointerNDCCur.x) > 0.001 || Math.abs(pointerNDCTarget.y - pointerNDCCur.y) > 0.001) {
        pointerNDCCur.x += (pointerNDCTarget.x - pointerNDCCur.x) * ptrDamp;
        pointerNDCCur.y += (pointerNDCTarget.y - pointerNDCCur.y) * ptrDamp;
        if (st.s1 > 0.02 && st.s4 < 0.2) stillMoving = true;
      }
      if (Math.abs(pointerActiveTarget - pointerActiveCur) > 0.005) {
        pointerActiveCur += (pointerActiveTarget - pointerActiveCur) * pDamp;
        if (st.s1 > 0.02 && st.s4 < 0.2) stillMoving = true;
      } else {
        pointerActiveCur = pointerActiveTarget;
      }

      const isAtRest = st.progress <= 0.002;
      if (!isAtRest && !scrollWasActive) {
        capturedPhase = autoPhase;
        scrollWasActive = true;
      } else if (isAtRest && scrollWasActive) {
        autoPhase = capturedPhase;
        scrollWasActive = false;
      }

      const driftWeight = 1.0 - smoothstep(0.0, 0.04, st.progress);
      if (!st.orbitPaused && !prefersReduced && driftWeight > 0.001 && st.s1 > 0.02) {
        autoPhase -= ((Math.PI * 2) / 48) * dt * driftWeight;
        stillMoving = true;
      }
      const phaseNow = isAtRest ? autoPhase : capturedPhase;
      const portraitOpacity = 1.0 - smoothstep(0.31, 0.55, st.s1);

      const filterDamp = firstFrameSnapped ? 1 - Math.exp(-10.0 * dt) : 1;
      const useDirect = st.s2 < 0.001 || st.s3 > 0.01;
      const order: CardRig[] = [];

      for (let i = 0; i < cards.length; i++) {
        const rig = cards[i];
        projectCardTarget(rig, phaseNow, st, tempTarget);

        const c = rig.cur;
        const k = useDirect ? 1 : filterDamp;
        const delta =
          Math.abs(tempTarget.x - c.x) +
          Math.abs(tempTarget.y - c.y) +
          Math.abs(tempTarget.z - c.z) +
          Math.abs(tempTarget.opacity - c.opacity) +
          Math.abs(tempTarget.dim - c.dim);
        if (delta > 0.002) stillMoving = true;

        c.x += (tempTarget.x - c.x) * k;
        c.y += (tempTarget.y - c.y) * k;
        c.z += (tempTarget.z - c.z) * k;
        c.rx += (tempTarget.rx - c.rx) * k;
        c.ry += (tempTarget.ry - c.ry) * k;
        c.rz += (tempTarget.rz - c.rz) * k;
        c.scale += (tempTarget.scale - c.scale) * k;
        c.opacity += (tempTarget.opacity - c.opacity) * k;
        c.bend += (tempTarget.bend - c.bend) * k;
        c.bendAxis += (tempTarget.bendAxis - c.bendAxis) * k;
        c.dim += (tempTarget.dim - c.dim) * k;
        c.highlight += (tempTarget.highlight - c.highlight) * k;

        const vis = c.opacity > 0.012 && Math.abs(c.x) < worldW * 1.18 + c.scale;
        rig.group.visible = vis;
        if (!vis) continue;

        rig.group.position.set(c.x, c.y, c.z);
        rig.group.rotation.set(c.rx, c.ry, c.rz);
        rig.group.scale.setScalar(c.scale);

        const shAlpha = c.opacity * (st.s4 > 0.12 ? 0.0 : 0.28) * (1 - c.dim * 0.65);
        rig.shadow.visible = shAlpha > 0.01;

        rig.mat.uniforms.uOpacity.value = c.opacity;
        rig.mat.uniforms.uBend.value = c.bend;
        rig.mat.uniforms.uBendAxis.value = c.bendAxis;
        rig.mat.uniforms.uDim.value = c.dim;
        rig.mat.uniforms.uHighlight.value = c.highlight;
        rig.mat.uniforms.uPointerNDC.value.set(pointerNDCCur.x, pointerNDCCur.y);
        rig.mat.uniforms.uPointerAmt.value = st.s4 > 0.15 ? 0 : pointerActiveCur;
        rig.mat.uniforms.uPortraitOpacity.value = portraitOpacity;

        rig.shMat.uniforms.uOpacity.value = shAlpha;
        rig.shMat.uniforms.uBend.value = c.bend;
        rig.shMat.uniforms.uBendAxis.value = c.bendAxis;
        rig.shMat.uniforms.uPortraitOpacity.value = portraitOpacity;

        order.push(rig);
      }

      order.sort((a, b) => a.cur.z - b.cur.z);
      for (let i = 0; i < order.length; i++) {
        order[i].shadow.renderOrder = 10 + i * 2;
        order[i].mesh.renderOrder = 11 + i * 2;
      }

      firstFrameSnapped = true;
      renderer.render(scene, camera);

      if (stillMoving) schedule();
    };

    schedule = () => {
      if (isDisposed || rafId) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(renderFrame);
    };

    stateRef.current.invalidate = schedule;
    schedule();

    return () => {
      isDisposed = true;
      cancelAnimationFrame(rafId);
      stateRef.current.invalidate = () => {};
      window.removeEventListener("resize", layoutPortrait);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onPointerLeaveWin);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      cardGeo.dispose();
      shadowGeo.dispose();
      for (const c of cards) {
        c.mat.dispose();
        c.shMat.dispose();
      }
      for (const t of textures) t.dispose();
      renderer.dispose();
    };
  }, [stateRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 h-full w-full block"
    />
  );
}

