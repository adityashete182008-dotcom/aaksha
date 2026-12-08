import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Float, Lightformer, RoundedBox, useTexture } from '@react-three/drei';
import * as THREE from 'three';

interface WebGLErrorBoundaryState {
  hasError: boolean;
}

class WebGLErrorBoundary extends Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  WebGLErrorBoundaryState
> {
  state: WebGLErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): WebGLErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function CameraModel({
  pointerRef,
  reducedMotion,
}: {
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  reducedMotion: boolean;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const focusRingRef = useRef<THREE.Group>(null);
  const irisRef = useRef<THREE.Group>(null);
  const holoOuterRef = useRef<THREE.Mesh>(null);
  const holoInnerRef = useRef<THREE.Mesh>(null);
  const { viewport } = useThree();

  const scale = useMemo(() => {
    if (viewport.width < 5) return 0.72;
    if (viewport.width < 8) return 0.88;
    return 1.04;
  }, [viewport.width]);

  const irisAngles = useMemo(
    () => Array.from({ length: 8 }, (_, i) => (i * Math.PI * 2) / 8),
    []
  );

  const gripRibs = useMemo(
    () => Array.from({ length: 18 }, (_, i) => (i * Math.PI * 2) / 18),
    []
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (rootRef.current) {
      const targetRotY = (reducedMotion ? 0 : Math.sin(t * 0.32) * 0.24) + pointerRef.current.x * 0.34 - 0.28;
      const targetRotX = (reducedMotion ? 0 : Math.cos(t * 0.25) * 0.06) - pointerRef.current.y * 0.2 + 0.08;
      rootRef.current.rotation.y = THREE.MathUtils.damp(rootRef.current.rotation.y, targetRotY, 4.5, dt);
      rootRef.current.rotation.x = THREE.MathUtils.damp(rootRef.current.rotation.x, targetRotX, 4.5, dt);
    }

    if (!reducedMotion) {
      if (focusRingRef.current) {
        focusRingRef.current.rotation.z = Math.sin(t * 0.6) * 0.35;
      }
      if (irisRef.current) {
        irisRef.current.rotation.z += dt * 0.28;
      }
      if (holoOuterRef.current) {
        holoOuterRef.current.rotation.z -= dt * 0.22;
      }
      if (holoInnerRef.current) {
        holoInnerRef.current.rotation.z += dt * 0.35;
      }
    }
  });

  return (
    <group ref={rootRef} scale={scale} position={[0, -0.05, 0]}>
      {/* Main Magnesium-Alloy Camera Chassis */}
      <RoundedBox args={[2.7, 1.68, 0.96]} radius={0.14} smoothness={4} castShadow receiveShadow>
        <meshStandardMaterial color="#161420" roughness={0.44} metalness={0.58} />
      </RoundedBox>

      {/* Top Brushed Titanium Deck */}
      <RoundedBox args={[2.62, 0.26, 0.9]} radius={0.07} smoothness={3} position={[0, 0.78, 0]}>
        <meshStandardMaterial color="#252134" roughness={0.26} metalness={0.86} />
      </RoundedBox>

      {/* Ergonomic Right-Hand Grip */}
      <RoundedBox args={[0.62, 1.56, 1.14]} radius={0.18} smoothness={4} position={[-1.08, -0.05, 0.12]}>
        <meshStandardMaterial color="#100f18" roughness={0.82} metalness={0.15} />
      </RoundedBox>

      {/* EVF Electronic Viewfinder Hump */}
      <RoundedBox args={[0.92, 0.42, 0.88]} radius={0.09} smoothness={3} position={[0.14, 1.02, -0.04]}>
        <meshStandardMaterial color="#1c1928" roughness={0.32} metalness={0.78} />
      </RoundedBox>

      {/* Viewfinder Rear Eyecup Glass Accent */}
      <mesh position={[0.14, 1.02, -0.49]}>
        <circleGeometry args={[0.14, 24]} />
        <meshStandardMaterial color="#09090F" roughness={0.1} metalness={0.9} emissive="#A855F7" emissiveIntensity={0.35} />
      </mesh>

      {/* Hot Shoe Mount */}
      <mesh position={[0.14, 1.24, 0.02]}>
        <boxGeometry args={[0.42, 0.05, 0.36]} />
        <meshStandardMaterial color="#d4d4dc" roughness={0.22} metalness={0.92} />
      </mesh>

      {/* Mode Dial (Right) */}
      <mesh position={[-0.74, 0.97, -0.08]}>
        <cylinderGeometry args={[0.21, 0.22, 0.14, 32]} />
        <meshStandardMaterial color="#2f2a40" roughness={0.28} metalness={0.88} />
      </mesh>

      {/* Exposure / ISO Dial (Left) */}
      <mesh position={[0.94, 0.96, -0.06]}>
        <cylinderGeometry args={[0.18, 0.19, 0.12, 28]} />
        <meshStandardMaterial color="#2f2a40" roughness={0.28} metalness={0.88} />
      </mesh>

      {/* Shutter Release Collar + Glowing Pink Shutter Button */}
      <mesh position={[-1.04, 0.93, 0.28]}>
        <cylinderGeometry args={[0.15, 0.17, 0.08, 28]} />
        <meshStandardMaterial color="#d8d6e2" roughness={0.2} metalness={0.9} />
      </mesh>
      <mesh position={[-1.04, 0.99, 0.28]}>
        <cylinderGeometry args={[0.1, 0.1, 0.07, 28]} />
        <meshStandardMaterial
          color="#FF72A8"
          emissive="#FF72A8"
          emissiveIntensity={0.85}
          roughness={0.25}
          metalness={0.4}
        />
      </mesh>

      {/* Front AF Assist Lamp */}
      <mesh position={[-0.64, 0.42, 0.49]}>
        <sphereGeometry args={[0.055, 16, 16]} />
        <meshStandardMaterial
          color="#FFB36B"
          emissive="#FFB36B"
          emissiveIntensity={1.2}
          roughness={0.2}
        />
      </mesh>

      {/* Lens Mount Bayonet Ring */}
      <mesh position={[0.16, -0.04, 0.5]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.8, 0.82, 0.1, 48]} />
        <meshStandardMaterial color="#d9d8e3" roughness={0.18} metalness={0.95} />
      </mesh>

      {/* Main Optical Lens Assembly */}
      <group position={[0.16, -0.04, 0.54]}>
        {/* Rear Lens Barrel */}
        <mesh position={[0, 0, 0.26]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.74, 0.77, 0.52, 48]} />
          <meshStandardMaterial color="#181523" roughness={0.35} metalness={0.74} />
        </mesh>

        {/* Rotating Knurled Focus Ring */}
        <group ref={focusRingRef} position={[0, 0, 0.58]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.76, 0.76, 0.34, 48]} />
            <meshStandardMaterial color="#231f33" roughness={0.45} metalness={0.65} />
          </mesh>
          {gripRibs.map((angle, idx) => (
            <mesh
              key={idx}
              position={[Math.cos(angle) * 0.765, Math.sin(angle) * 0.765, 0]}
              rotation={[0, 0, angle]}
            >
              <boxGeometry args={[0.025, 0.04, 0.28]} />
              <meshStandardMaterial color="#38324d" roughness={0.4} metalness={0.7} />
            </mesh>
          ))}
        </group>

        {/* Neon Pink-Purple Signature Optical Ring */}
        <mesh position={[0, 0, 0.78]}>
          <torusGeometry args={[0.75, 0.018, 16, 64]} />
          <meshStandardMaterial
            color="#FF72A8"
            emissive="#FF72A8"
            emissiveIntensity={1.6}
            toneMapped={false}
          />
        </mesh>

        {/* Front Hood Rim */}
        <mesh position={[0, 0, 0.9]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.74, 0.75, 0.24, 48, 1, true]} />
          <meshStandardMaterial color="#14111d" roughness={0.3} metalness={0.85} side={THREE.DoubleSide} />
        </mesh>

        {/* Deep Optical Sensor / Coating Chamber */}
        <mesh position={[0, 0, 0.76]}>
          <circleGeometry args={[0.64, 48]} />
          <meshStandardMaterial
            color="#0c0714"
            roughness={0.12}
            metalness={0.9}
            emissive="#4c1d95"
            emissiveIntensity={0.42}
          />
        </mesh>

        {/* Rotating 8-Blade Aperture Iris */}
        <group ref={irisRef} position={[0, 0, 0.8]}>
          {irisAngles.map((angle, idx) => (
            <mesh
              key={idx}
              position={[Math.cos(angle) * 0.38, Math.sin(angle) * 0.38, 0]}
              rotation={[0, 0, angle + 0.42]}
            >
              <boxGeometry args={[0.38, 0.16, 0.015]} />
              <meshStandardMaterial color="#1c1828" roughness={0.35} metalness={0.85} />
            </mesh>
          ))}
          <mesh>
            <torusGeometry args={[0.24, 0.01, 12, 48]} />
            <meshStandardMaterial
              color="#A855F7"
              emissive="#A855F7"
              emissiveIntensity={1.4}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* Multi-Coated Convex Front Glass Element */}
        <mesh position={[0, 0, 0.78]} scale={[1, 1, 0.38]}>
          <sphereGeometry args={[0.66, 48, 32, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
          <meshPhysicalMaterial
            color="#e9d5ff"
            transmission={0.88}
            opacity={1}
            transparent
            roughness={0.04}
            metalness={0.05}
            ior={1.52}
            thickness={0.45}
            clearcoat={1}
            clearcoatRoughness={0.04}
            iridescence={0.95}
            iridescenceIOR={1.38}
            envMapIntensity={2.1}
          />
        </mesh>

        {/* Holographic AI Reticle Rings around Lens Axis */}
        <mesh ref={holoOuterRef} position={[0, 0, 1.18]}>
          <ringGeometry args={[0.96, 0.985, 64, 1, 0, Math.PI * 1.45]} />
          <meshBasicMaterial
            color="#FF72A8"
            transparent
            opacity={0.7}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh ref={holoInnerRef} position={[0, 0, 1.32]}>
          <ringGeometry args={[0.82, 0.838, 64, 1, 0.4, Math.PI * 1.2]} />
          <meshBasicMaterial
            color="#A855F7"
            transparent
            opacity={0.65}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>
    </group>
  );
}

function FloatingPhotoFrame({
  imageUrl,
  position,
  rotation,
  accentColor,
  speed = 1.4,
}: {
  imageUrl: string;
  position: [number, number, number];
  rotation: [number, number, number];
  accentColor: string;
  speed?: number;
}) {
  const texture = useTexture(imageUrl);
  texture.colorSpace = THREE.SRGBColorSpace;

  return (
    <Float speed={speed} rotationIntensity={0.22} floatIntensity={0.45}>
      <group position={position} rotation={rotation}>
        {/* Glassmorphic Backing Frame */}
        <RoundedBox args={[1.38, 1.02, 0.05]} radius={0.07} smoothness={3}>
          <meshPhysicalMaterial
            color="#15131c"
            roughness={0.18}
            metalness={0.35}
            clearcoat={1}
            clearcoatRoughness={0.1}
          />
        </RoundedBox>
        {/* Photo Canvas */}
        <mesh position={[0, 0, 0.03]}>
          <planeGeometry args={[1.24, 0.88]} />
          <meshBasicMaterial map={texture} toneMapped={false} />
        </mesh>
        {/* Glowing Accent Strip */}
        <mesh position={[0, -0.49, 0.03]}>
          <boxGeometry args={[0.64, 0.018, 0.015]} />
          <meshStandardMaterial
            color={accentColor}
            emissive={accentColor}
            emissiveIntensity={1.5}
            toneMapped={false}
          />
        </mesh>
      </group>
    </Float>
  );
}

function RefractivePrisms({ reducedMotion }: { reducedMotion: boolean }) {
  const prismA = useRef<THREE.Mesh>(null);
  const prismB = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (reducedMotion) return;
    const dt = Math.min(delta, 0.05);
    if (prismA.current) {
      prismA.current.rotation.x += dt * 0.25;
      prismA.current.rotation.y += dt * 0.35;
    }
    if (prismB.current) {
      prismB.current.rotation.y -= dt * 0.3;
      prismB.current.rotation.z += dt * 0.2;
    }
  });

  return (
    <>
      <Float speed={1.6} floatIntensity={0.6}>
        <mesh ref={prismA} position={[-2.45, -1.05, -0.5]}>
          <octahedronGeometry args={[0.32, 0]} />
          <meshPhysicalMaterial
            color="#f5d0fe"
            transmission={0.9}
            ior={1.6}
            roughness={0.05}
            thickness={0.7}
            iridescence={1}
          />
        </mesh>
      </Float>
      <Float speed={1.3} floatIntensity={0.55}>
        <mesh ref={prismB} position={[2.55, 1.25, -0.7]}>
          <octahedronGeometry args={[0.26, 0]} />
          <meshPhysicalMaterial
            color="#fed7aa"
            transmission={0.9}
            ior={1.55}
            roughness={0.06}
            thickness={0.6}
            iridescence={0.9}
          />
        </mesh>
      </Float>
    </>
  );
}

function StaticFallbackHero() {
  return (
    <div className="relative flex h-full w-full items-center justify-center rounded-3xl glass-panel border-gradient-glow p-6">
      <img
        src="/samples/macro-prism.jpg"
        alt="AAKSHA Optical Lens and Prism"
        className="h-full max-h-[380px] w-full rounded-2xl object-cover opacity-90"
      />
      <div className="absolute bottom-6 left-6 rounded-xl glass-pill px-3 py-1.5 text-xs text-white/80">
        Optical Preview Mode
      </div>
    </div>
  );
}

export function HeroCameraScene({ reducedMotion }: { reducedMotion: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const [isMobile, setIsMobile] = useState(false);
  const [isInView, setIsInView] = useState(true);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]) {
          setIsInView(entries[0].isIntersecting);
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    pointerRef.current = { x: nx, y: ny };
  };

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => {
        pointerRef.current = { x: 0, y: 0 };
      }}
      className="relative h-[400px] w-full sm:h-[480px] lg:h-[560px]"
    >
      {/* Ambient Radial Rim Glow behind 3D Camera */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-8 rounded-full opacity-60 blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(255,114,168,0.28) 0%, rgba(168,85,247,0.24) 48%, transparent 75%)',
        }}
      />

      <WebGLErrorBoundary fallback={<StaticFallbackHero />}>
        <Canvas
          frameloop={isInView ? 'always' : 'never'}
          dpr={[1, isMobile ? 1.35 : 1.75]}
          camera={{ position: [0, 0.25, 6.2], fov: 38 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <ambientLight intensity={0.45} />
          <pointLight position={[3.8, 2.8, 4]} intensity={26} color="#FF72A8" distance={14} />
          <pointLight position={[-4.2, -1.8, 3.5]} intensity={24} color="#A855F7" distance={14} />
          <pointLight position={[0.5, 3.8, -2]} intensity={18} color="#FFB36B" distance={14} />
          <spotLight position={[0, 4.5, 5]} angle={0.48} penumbra={0.8} intensity={30} color="#ffffff" />

          {/* Procedural Studio Environment — zero network HDR dependency */}
          <Environment resolution={128}>
            <Lightformer
              form="rect"
              intensity={3}
              color="#FF72A8"
              position={[-4, 2, 3]}
              scale={[4, 2, 1]}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="rect"
              intensity={2.6}
              color="#A855F7"
              position={[4, -1, 3]}
              scale={[4, 2, 1]}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="ring"
              intensity={2.2}
              color="#FFB36B"
              position={[0, 4, 2]}
              scale={[3, 3, 1]}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="rect"
              intensity={1.8}
              color="#ffffff"
              position={[0, 1, 6]}
              scale={[6, 1.2, 1]}
              target={[0, 0, 0]}
            />
          </Environment>

          <Suspense fallback={null}>
            <CameraModel pointerRef={pointerRef} reducedMotion={reducedMotion} />

            {!isMobile && (
              <>
                <FloatingPhotoFrame
                  imageUrl="/samples/neon-portrait.jpg"
                  position={[-2.55, 1.15, -0.95]}
                  rotation={[0.08, 0.36, -0.06]}
                  accentColor="#FF72A8"
                  speed={1.35}
                />
                <FloatingPhotoFrame
                  imageUrl="/samples/golden-architecture.jpg"
                  position={[2.5, -0.95, -0.8]}
                  rotation={[-0.06, -0.34, 0.05]}
                  accentColor="#FFB36B"
                  speed={1.5}
                />
                <FloatingPhotoFrame
                  imageUrl="/samples/misty-peaks.jpg"
                  position={[2.15, 1.48, -1.7]}
                  rotation={[0.05, -0.26, -0.04]}
                  accentColor="#A855F7"
                  speed={1.2}
                />
                <RefractivePrisms reducedMotion={reducedMotion} />
              </>
            )}
          </Suspense>
        </Canvas>
      </WebGLErrorBoundary>

      {/* Subtle Interactive Hint Pill */}
      <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full glass-pill px-3.5 py-1 text-[11px] font-medium tracking-wide text-white/65">
        Interactive 3D Optical Rig · Move cursor to tilt
      </div>
    </div>
  );
}

