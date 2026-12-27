"use client";

import React, { useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";


const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/** Clip-path section & card entrance reveal */
export function ClipReveal({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;

  return (
    <motion.div
      initial={{ clipPath: "inset(0 0 14% 0 round 12px)", opacity: 0, y: 12 }}
      whileInView={{ clipPath: "inset(0 0 0% 0 round 12px)", opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.55, delay, ease: EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Tactile spring-physics button with optional subtle magnetic pointer pull */
export function PhysicsButton({
  children,
  onClick,
  type = "button",
  variant = "primary",
  magnetic = false,
  disabled = false,
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: "button" | "submit" | "reset";
  variant?: "primary" | "secondary" | "ivory" | "ghost";
  magnetic?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLButtonElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const variants: Record<string, string> = {
    primary:
      "bg-[#00105B] text-[#FCF9EC] hover:bg-[#0D2078] border border-[#00105B] shadow-[inset_0_1px_0_rgba(252,249,236,0.16)]",
    secondary:
      "bg-[#6061B6] text-[#FCF9EC] hover:bg-[#5253A6] border border-[#6061B6] shadow-[inset_0_1px_0_rgba(252,249,236,0.18)]",
    ivory:
      "bg-[#FCF9EC] text-[#00105B] hover:bg-[#F3EEDB] border border-[#FCF9EC]",
    ghost:
      "bg-transparent text-current border border-current/20 hover:bg-[#C9B5E0]/15",
  };

  function handleMouseMove(e: React.MouseEvent<HTMLButtonElement>) {
    if (!magnetic || reduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.14;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.14;
    setOffset({ x: Math.max(-6, Math.min(6, dx)), y: Math.max(-4, Math.min(4, dy)) });
  }

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setOffset({ x: 0, y: 0 })}
      animate={reduced ? undefined : { x: offset.x, y: offset.y }}
      whileTap={reduced ? undefined : { scale: 0.97 }}
      transition={{ type: "spring", stiffness: 420, damping: 28, mass: 0.6 }}
      className={`inline-flex items-center justify-center gap-2 rounded-[10px] px-5 py-2.5 text-sm font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none cursor-pointer ${variants[variant]} ${className}`}
    >
      {children}
    </motion.button>
  );
}

/** Cursor-following radial illumination card */
export function CursorRevealCard({
  children,
  className = "",
  dark = false,
}: {
  children: React.ReactNode;
  className?: string;
  dark?: boolean;
}) {
  const reduced = useReducedMotion();
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  return (
    <div
      onMouseMove={(e) => {
        if (reduced) return;
        const rect = e.currentTarget.getBoundingClientRect();
        setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      }}
      onMouseLeave={() => setPos(null)}
      className={`relative overflow-hidden ${className}`}
    >
      {pos && !reduced && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-200"
          style={{
            background: dark
              ? `radial-gradient(280px circle at ${pos.x}px ${pos.y}px, rgba(201, 181, 224, 0.16), transparent 72%)`
              : `radial-gradient(280px circle at ${pos.x}px ${pos.y}px, rgba(96, 97, 182, 0.12), transparent 72%)`,
          }}
        />
      )}
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

/** Subtle perspective 3D hover tilt card (disabled on reduced motion & touch) */
export function Tilt3DCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  return (
    <motion.div
      onMouseMove={(e) => {
        if (reduced) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        setTilt({ rx: -py * 6, ry: px * 6 });
      }}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
      animate={reduced ? undefined : { rotateX: tilt.rx, rotateY: tilt.ry }}
      transition={{ type: "spring", stiffness: 280, damping: 24 }}
      style={{ transformStyle: "preserve-3d", perspective: 900 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
