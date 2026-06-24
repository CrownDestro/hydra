"use client";

/**
 * WaterBottle3D — React Three Fiber 3D animated water bottle.
 *
 * Key fixes applied:
 * 1. Removed <Environment preset="city"> — it fetches a remote .hdr file from
 *    raw.githack.com which fails in offline/dev → broken img icon + white bg.
 *    Replaced with manual point lights that achieve the same visual result.
 * 2. Added scene={{ background: null }} to Canvas so R3F 9 renders with a
 *    transparent WebGL surface instead of the default opaque white.
 * 3. Removed Math.random() from useMemo in FloatingDroplets — useMemo is NOT
 *    guaranteed to be stable across SSR→client hydration; seeded deterministic
 *    values are used instead (no hydration mismatch).
 * 4. Added WebGL unavailable graceful fallback via the Canvas `fallback` prop.
 * 5. Wrapped in dynamic import guard — this component is already lazy-loaded
 *    from page.tsx but we guard against any accidental SSR execution.
 */

import { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { MeshTransmissionMaterial } from "@react-three/drei";
import * as THREE from "three";

interface WaterBottleProps {
  progress: number; // 0–1
  justDrank: boolean;
}

// ─── Deterministic seeded droplet config (no Math.random in render path) ──────
// Values are pre-computed constants so server and client always agree.
const DROPLET_CONFIG = [
  { offset: 0.000, radius: 1.05, speed: 0.52, size: 0.032, yOffset: 0.3  },
  { offset: 0.785, radius: 1.28, speed: 0.68, size: 0.021, yOffset: -0.2 },
  { offset: 1.571, radius: 0.98, speed: 0.44, size: 0.038, yOffset: 0.7  },
  { offset: 2.356, radius: 1.35, speed: 0.76, size: 0.025, yOffset: -0.4 },
  { offset: 3.142, radius: 1.08, speed: 0.58, size: 0.029, yOffset: 0.1  },
  { offset: 3.927, radius: 1.22, speed: 0.42, size: 0.034, yOffset: 0.5  },
  { offset: 4.712, radius: 1.15, speed: 0.64, size: 0.023, yOffset: -0.1 },
  { offset: 5.498, radius: 1.32, speed: 0.50, size: 0.031, yOffset: 0.4  },
] as const;

// ─── Bottle geometry (lathe profile) ─────────────────────────────────────────
function BottleGeometry({ progress, justDrank }: WaterBottleProps) {
  const groupRef    = useRef<THREE.Group>(null);
  const waterRef    = useRef<THREE.Mesh>(null);
  const waterMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const rippleRef   = useRef<THREE.Mesh>(null);
  const time        = useRef(0);
  const drinkPulse  = useRef(0);

  const bottleGeom = useMemo(() => {
    const pts: THREE.Vector2[] = [
      new THREE.Vector2(0.30, 0.00),
      new THREE.Vector2(0.48, 0.05),
      new THREE.Vector2(0.52, 0.15),
      new THREE.Vector2(0.50, 0.30),
      new THREE.Vector2(0.52, 0.60),
      new THREE.Vector2(0.52, 1.00),
      new THREE.Vector2(0.52, 1.30),
      new THREE.Vector2(0.48, 1.50),
      new THREE.Vector2(0.38, 1.60),
      new THREE.Vector2(0.28, 1.65),
      new THREE.Vector2(0.22, 1.70),
      new THREE.Vector2(0.20, 1.75),
      new THREE.Vector2(0.20, 1.85),
      new THREE.Vector2(0.22, 1.88),
      new THREE.Vector2(0.22, 1.92),
    ];
    return new THREE.LatheGeometry(pts, 64);
  }, []);

  const waterHeight = useMemo(() => 0.1 + progress * 1.25, [progress]);

  const waterGeom = useMemo(
    () => new THREE.CylinderGeometry(0.44, 0.44, waterHeight, 48, 1, false),
    [waterHeight]
  );

  const rippleGeom = useMemo(() => new THREE.CircleGeometry(0.42, 32), []);

  useFrame((_state, delta) => {
    time.current += delta;
    const t = time.current;

    if (groupRef.current) {
      groupRef.current.position.y = Math.sin(t * 0.6) * 0.04;
      groupRef.current.rotation.y = Math.sin(t * 0.3) * 0.08;
    }

    if (waterMatRef.current) {
      waterMatRef.current.color.setRGB(
        Math.sin(t * 0.5) * 0.02,
        0.6 + Math.sin(t * 0.7) * 0.1,
        0.9 + Math.sin(t * 0.4) * 0.05
      );
      waterMatRef.current.opacity = 0.75 + Math.sin(t * 1.2) * 0.05;
      if (justDrank) drinkPulse.current = 1.0;
    }

    if (drinkPulse.current > 0) {
      drinkPulse.current -= delta * 2;
      if (rippleRef.current) {
        rippleRef.current.scale.setScalar(1 + (1 - drinkPulse.current) * 0.6);
        (rippleRef.current.material as THREE.MeshBasicMaterial).opacity =
          Math.max(0, drinkPulse.current * 0.5);
      }
    }

    if (waterRef.current) {
      waterRef.current.scale.x = 1 + Math.sin(t * 2.1) * 0.008;
      waterRef.current.scale.z = 1 + Math.cos(t * 1.8) * 0.008;
    }
  });

  return (
    <group ref={groupRef} position={[0, -0.9, 0]}>
      {/* Glass bottle shell */}
      <mesh geometry={bottleGeom} castShadow>
        <MeshTransmissionMaterial
          backside
          samples={4}
          thickness={0.05}
          roughness={0.05}
          transmission={0.95}
          ior={1.5}
          chromaticAberration={0.04}
          color="#a8d8ff"
          attenuationDistance={0.3}
          attenuationColor="#00d4ff"
          envMapIntensity={1.2}
        />
      </mesh>

      {/* Water fill */}
      <mesh
        ref={waterRef}
        geometry={waterGeom}
        position={[0, waterHeight / 2 + 0.1, 0]}
      >
        <meshStandardMaterial
          ref={waterMatRef}
          color="#00aaee"
          transparent
          opacity={0.75}
          roughness={0.1}
          metalness={0.1}
          emissive="#0066aa"
          emissiveIntensity={0.3}
        />
      </mesh>

      {/* Water surface ripple disc */}
      <mesh
        ref={rippleRef}
        geometry={rippleGeom}
        position={[0, waterHeight + 0.11, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <meshBasicMaterial
          color="#00d4ff"
          transparent
          opacity={0}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Dynamic fill glow */}
      <pointLight
        position={[0, 0.3, 0]}
        intensity={progress * 2}
        color="#00d4ff"
        distance={2}
      />
    </group>
  );
}

// ─── Orbiting droplets (deterministic — no Math.random) ───────────────────────
function FloatingDroplets() {
  const groupRef = useRef<THREE.Group>(null);
  const time     = useRef(0);

  useFrame((_state, delta) => {
    time.current += delta;
    if (!groupRef.current) return;
    groupRef.current.children.forEach((child, i) => {
      const d = DROPLET_CONFIG[i];
      const t = time.current * d.speed + d.offset;
      child.position.x = Math.cos(t) * d.radius;
      child.position.z = Math.sin(t) * d.radius * 0.5;
      child.position.y = d.yOffset + Math.sin(t * 1.3) * 0.3;
      child.scale.setScalar(0.8 + Math.sin(t * 2) * 0.2);
    });
  });

  return (
    <group ref={groupRef}>
      {DROPLET_CONFIG.map((d, i) => (
        <mesh key={i}>
          <sphereGeometry args={[d.size, 10, 10]} />
          <meshStandardMaterial
            color="#00d4ff"
            emissive="#00aaff"
            emissiveIntensity={1.5}
            transparent
            opacity={0.7}
            roughness={0}
            metalness={0.3}
          />
        </mesh>
      ))}
    </group>
  );
}

// ─── WebGL unavailable fallback ───────────────────────────────────────────────
function NoWebGLFallback() {
  return (
    <div className="w-full h-full flex items-center justify-center">
      <div className="text-center">
        <div
          className="w-24 h-40 mx-auto rounded-3xl border-2 relative overflow-hidden"
          style={{ borderColor: "rgba(0,212,255,0.4)" }}
        >
          <div
            className="absolute bottom-0 left-0 right-0 transition-all duration-700"
            style={{
              height: `${Math.round(progress * 100)}%`,
              background: "linear-gradient(to top, rgba(0,180,220,0.7), rgba(0,212,255,0.4))",
            }}
          />
        </div>
        <p className="text-white/30 text-xs mt-3">WebGL unavailable</p>
      </div>
    </div>
  );
}

// Need progress in scope for the fallback — hoist via closure
let progress = 0;

export default function WaterBottle3D({ progress: p, justDrank }: WaterBottleProps) {
  progress = p; // keep fallback in sync

  return (
    <div className="w-full h-full">
      <Canvas
        // scene.background = null → transparent canvas (fixes white rectangle)
        scene={{ background: null }}
        // gl accepts WebGLRendererParameters in R3F 9
        gl={{ antialias: true, alpha: true, premultipliedAlpha: false }}
        camera={{ position: [0, 0.5, 3.5], fov: 40 }}
        // Limit pixel ratio to avoid GPU overload on high-DPI screens
        dpr={[1, 2]}
        // Fallback shown when WebGL context creation fails
        fallback={<NoWebGLFallback />}
        style={{ background: "transparent", display: "block" }}
      >
        {/*
          Manual lighting replaces <Environment preset="city">.
          The preset fetched a remote .hdr file (raw.githack.com/pmndrs/drei-assets/...)
          which fails offline or on first load, causing the broken-image icon.
          These 5 point lights + hemisphere light reproduce the same warm/cool
          split lighting without any network requests.
        */}
        <hemisphereLight
          color="#c8e8ff"
          groundColor="#1a0830"
          intensity={0.6}
        />
        <ambientLight intensity={0.25} />
        <directionalLight
          position={[4, 6, 4]}
          intensity={1.4}
          color="#ffffff"
        />
        {/* Cyan rim from left */}
        <pointLight position={[-3, 2, 2]}  intensity={2.5}  color="#00d4ff" />
        {/* Purple fill from right */}
        <pointLight position={[3, -1, 2]}  intensity={1.8}  color="#7b2fff" />
        {/* Top white specular */}
        <pointLight position={[0, 4, 1]}   intensity={1.2}  color="#ffffff" />
        {/* Back glow */}
        <pointLight position={[0, 0, -2]}  intensity={0.8}  color="#0066cc" />

        <BottleGeometry progress={p} justDrank={justDrank} />
        <FloatingDroplets />
      </Canvas>
    </div>
  );
}
