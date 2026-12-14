"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import * as THREE from "three";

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

/** Three.js Particle Vortex & Warehouse Coordinate Field with real Cursor Repel */
export function WarehouseParticleVortex({ className = "" }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 460;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 100);
    camera.position.set(0, 0.8, 7.2);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // Build panoramic warehouse particle vortex spanning the full hero backdrop
    const count = 680;
    const basePositions = new Float32Array(count * 3);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const colIndigo = new THREE.Color("#6061B6");
    const colLavender = new THREE.Color("#C9B5E0");
    const colCream = new THREE.Color("#FCF9EC");

    for (let i = 0; i < count; i++) {
      const arm = i % 4;
      const t = i / count;
      const radius = 0.9 + t * 5.6;
      const angle = t * Math.PI * 6.0 + (arm * Math.PI * 2) / 4;
      const x = Math.cos(angle) * radius * 1.15;
      const y = Math.sin(t * Math.PI * 3.5) * 0.8 + ((i % 9) - 4) * 0.2;
      const z = Math.sin(angle) * radius * 0.72;

      basePositions[i * 3] = x;
      basePositions[i * 3 + 1] = y;
      basePositions[i * 3 + 2] = z;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      const c = i % 8 === 0 ? colCream : i % 2 === 0 ? colLavender : colIndigo;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: 0.085,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
    });
    const points = new THREE.Points(geometry, material);
    scene.add(points);

    // Subtle geometric warehouse rack wireframe positioned cleanly toward the right open canvas
    const rackGeo = new THREE.BoxGeometry(2.6, 1.65, 1.8, 3, 2, 2);
    const wire = new THREE.LineSegments(
      new THREE.WireframeGeometry(rackGeo),
      new THREE.LineBasicMaterial({ color: 0xc9b5e0, transparent: true, opacity: 0.2 })
    );
    wire.position.set(width >= 768 ? 2.1 : 0, 0.05, 0.2);
    scene.add(wire);

    const pointer = new THREE.Vector2(99, 99);
    const eventHost = container.parentElement ?? container;
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };
    const onPointerLeave = () => pointer.set(99, 99);

    eventHost.addEventListener("pointermove", onPointerMove);
    eventHost.addEventListener("pointerleave", onPointerLeave);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 460;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      wire.position.x = w >= 768 ? 2.1 : 0;
    };
    window.addEventListener("resize", onResize);

    let rafId = 0;
    let time = 0;
    const renderFrame = () => {
      if (!reduced) {
        time += 0.006;
        points.rotation.y = time * 0.45;
        wire.rotation.y = -time * 0.25;
      }

      const posAttr = geometry.getAttribute("position") as THREE.BufferAttribute;
      const px = pointer.x * 4.0;
      const py = pointer.y * 2.5;

      for (let i = 0; i < count; i++) {
        const bx = basePositions[i * 3];
        const by = basePositions[i * 3 + 1];
        const bz = basePositions[i * 3 + 2];

        // Transform base point roughly into screen space for cursor repel
        const cosR = Math.cos(points.rotation.y);
        const sinR = Math.sin(points.rotation.y);
        const wx = bx * cosR - bz * sinR;

        const dx = wx - px;
        const dy = by - py;
        const dist = Math.hypot(dx, dy);

        let targetX = bx;
        let targetY = by;
        if (!reduced && dist < 1.8 && dist > 0.001) {
          const force = (1.8 - dist) * 0.65;
          targetX += (dx / dist) * force * cosR;
          targetY += (dy / dist) * force;
        }

        // Smooth spring recovery
        const curX = posAttr.getX(i);
        const curY = posAttr.getY(i);
        posAttr.setXY(i, curX + (targetX - curX) * 0.12, curY + (targetY - curY) * 0.12);
      }
      posAttr.needsUpdate = true;

      renderer.render(scene, camera);
      if (!reduced) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      cancelAnimationFrame(rafId);
      eventHost.removeEventListener("pointermove", onPointerMove);
      eventHost.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("resize", onResize);
      geometry.dispose();
      material.dispose();
      rackGeo.dispose();
      renderer.dispose();
    };
  }, [reduced]);

  return (
    <div
      ref={containerRef}
      aria-label="Interactive 3D warehouse coordinate particle field"
      className={`relative h-full w-full ${className}`}
    />
  );
}
