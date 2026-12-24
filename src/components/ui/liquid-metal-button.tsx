"use client";

import { liquidMetalFragmentShader, ShaderMount } from "@paper-design/shaders";
import { Sparkles } from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";

export interface LiquidMetalButtonProps {
  label?: string;
  onClick?: () => void;
  viewMode?: "text" | "icon";
  type?: "button" | "submit" | "reset";
  width?: number;
}

export function LiquidMetalButton({
  label = "Get Started",
  onClick,
  viewMode = "text",
  type = "button",
  width,
}: LiquidMetalButtonProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const [ripples, setRipples] = useState<
    Array<{ x: number; y: number; id: number }>
  >([]);
  const shaderRef = useRef<HTMLDivElement>(null);
  const shaderMount = useRef<{ destroy?: () => void; setSpeed?: (s: number) => void } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const hoveredRef = useRef(false);
  const rippleId = useRef(0);

  const dimensions = useMemo(() => {
    if (viewMode === "icon") {
      return { width: 44, height: 44, innerWidth: 40, innerHeight: 40 };
    }
    const w = width ?? Math.max(142, Math.ceil(label.length * 8.2 + 44));
    return { width: w, height: 42, innerWidth: w - 4, innerHeight: 38 };
  }, [viewMode, label, width]);

  useEffect(() => {
    const styleId = "shader-canvas-style-lm";
    if (!document.getElementById(styleId)) {
      const style = document.createElement("style");
      style.id = styleId;
      style.textContent = `
        .shader-container-lm canvas {
          width: 100% !important;
          height: 100% !important;
          display: block !important;
          position: absolute !important;
          inset: 0 !important;
          border-radius: 9999px !important;
        }
        @keyframes lm-ripple {
          0% { transform: translate(-50%, -50%) scale(0); opacity: 0.5; }
          100% { transform: translate(-50%, -50%) scale(4); opacity: 0; }
        }
      `;
      document.head.appendChild(style);
    }

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    try {
      if (shaderRef.current) {
        shaderMount.current?.destroy?.();
        shaderMount.current = new ShaderMount(
          shaderRef.current,
          liquidMetalFragmentShader,
          {
            u_repetition: 4,
            u_softness: 0.5,
            u_shiftRed: 0.3,
            u_shiftBlue: 0.3,
            u_distortion: 0,
            u_contour: 0,
            u_angle: 45,
            u_scale: 8,
            u_shape: 1,
            u_offsetX: 0.1,
            u_offsetY: -0.1,
          },
          undefined,
          reducedMotion ? 0 : 0.32
        );
      }
    } catch (error) {
      console.error("[LiquidMetalButton] Shader init failed:", error);
    }

    return () => {
      shaderMount.current?.destroy?.();
      shaderMount.current = null;
    };
  }, []);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (shaderMount.current?.setSpeed) {
      shaderMount.current.setSpeed(1.6);
      setTimeout(() => {
        shaderMount.current?.setSpeed?.(hoveredRef.current ? 0.85 : 0.32);
      }, 280);
    }

    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const id = rippleId.current++;
      setRipples((prev) => [...prev, { x: e.clientX - rect.left, y: e.clientY - rect.top, id }]);
      setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 520);
    }
    onClick?.();
  };

  return (
    <div
      className="relative inline-block"
      style={{
        width: `${dimensions.width}px`,
        height: `${dimensions.height}px`,
        transform: isPressed ? "scale(0.97)" : "scale(1)",
        transition: "transform 0.16s cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      {/* Liquid metal ring border */}
      <div
        aria-hidden="true"
        className="shader-container-lm absolute inset-0 overflow-hidden rounded-full"
        style={{
          boxShadow: isHovered
            ? "0 0 0 1px rgba(0,0,0,0.32), 0 8px 18px rgba(0,0,0,0.16)"
            : "0 0 0 1px rgba(0,0,0,0.24), 0 6px 16px rgba(0,0,0,0.12)",
          transition: "box-shadow 0.2s ease",
        }}
      >
        <div ref={shaderRef} className="h-full w-full" />
      </div>

      {/* Crisp dark inner capsule */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute rounded-full"
        style={{
          top: 2,
          left: 2,
          width: `${dimensions.innerWidth}px`,
          height: `${dimensions.innerHeight}px`,
          background: "linear-gradient(180deg, #1d1e22 0%, #07080a 100%)",
        }}
      />

      {/* Interactive button face */}
      <button
        ref={buttonRef}
        type={type}
        aria-label={label}
        onClick={handleClick}
        onMouseEnter={() => {
          hoveredRef.current = true;
          setIsHovered(true);
          shaderMount.current?.setSpeed?.(0.85);
        }}
        onMouseLeave={() => {
          hoveredRef.current = false;
          setIsHovered(false);
          setIsPressed(false);
          shaderMount.current?.setSpeed?.(0.32);
        }}
        onMouseDown={() => setIsPressed(true)}
        onMouseUp={() => setIsPressed(false)}
        className="relative z-10 flex h-full w-full cursor-pointer items-center justify-center overflow-hidden rounded-full bg-transparent text-[13px] font-medium tracking-[-0.01em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#163ED4]"
        style={{
          color: isHovered ? "#ffffff" : "#e4e4e7",
          transition: "color 0.18s ease",
        }}
      >
        {viewMode === "icon" ? (
          <Sparkles size={16} aria-hidden="true" />
        ) : (
          <span className="whitespace-nowrap">{label}</span>
        )}
        {ripples.map((r) => (
          <span
            key={r.id}
            aria-hidden="true"
            style={{
              position: "absolute",
              left: `${r.x}px`,
              top: `${r.y}px`,
              width: "18px",
              height: "18px",
              borderRadius: "50%",
              background:
                "radial-gradient(circle, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0) 70%)",
              pointerEvents: "none",
              animation: "lm-ripple 0.5s ease-out",
            }}
          />
        ))}
      </button>
    </div>
  );
}
