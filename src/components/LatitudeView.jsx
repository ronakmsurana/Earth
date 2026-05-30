import React, { useRef, useMemo, Suspense } from 'react';
import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';
import { useSeason } from '../context/SeasonContext';

const AXIAL_TILT_RAD = (23.5 * Math.PI) / 180;
const GLOBE_RADIUS = 1.2;

// Key latitude lines
const LATITUDE_LINES = [
  { lat: 90, label: 'N Pole', color: '#00e5ff', dashed: true },
  { lat: 66.5, label: 'Arctic Circle', color: '#06b6d4', dashed: false },
  { lat: 23.5, label: 'Tropic of Cancer', color: '#ffaa00', dashed: false },
  { lat: 0, label: 'Equator', color: '#34d399', dashed: false },
  { lat: -23.5, label: 'Tropic of Capricorn', color: '#ffaa00', dashed: false },
  { lat: -66.5, label: 'Antarctic Circle', color: '#06b6d4', dashed: false },
  { lat: -90, label: 'S Pole', color: '#00e5ff', dashed: true },
];

function LatitudeCircle({ latitude, color, radius = GLOBE_RADIUS }) {
  const geometry = useMemo(() => {
    const points = [];
    const latRad = (latitude * Math.PI) / 180;
    const r = Math.cos(latRad) * radius;
    const y = Math.sin(latRad) * radius;
    const segments = 80;

    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      points.push(new THREE.Vector3(
        Math.cos(angle) * r,
        y,
        Math.sin(angle) * r
      ));
    }
    return new THREE.BufferGeometry().setFromPoints(points);
  }, [latitude, radius]);

  return (
    <line geometry={geometry}>
      <lineBasicMaterial color={color} transparent opacity={0.7} />
    </line>
  );
}

// Longitude lines to make it feel more like a full globe
function LongitudeLines({ radius = GLOBE_RADIUS, count = 12 }) {
  const geometries = useMemo(() => {
    const geos = [];
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const points = [];
      const segments = 64;
      for (let j = 0; j <= segments; j++) {
        const latAngle = (j / segments) * Math.PI - Math.PI / 2;
        points.push(new THREE.Vector3(
          Math.cos(latAngle) * Math.cos(angle) * radius,
          Math.sin(latAngle) * radius,
          Math.cos(latAngle) * Math.sin(angle) * radius
        ));
      }
      geos.push(new THREE.BufferGeometry().setFromPoints(points));
    }
    return geos;
  }, [radius, count]);

  return (
    <group>
      {geometries.map((geo, i) => (
        <line key={i} geometry={geo}>
          <lineBasicMaterial color="#ffffff" transparent opacity={0.06} />
        </line>
      ))}
    </group>
  );
}

// Parallel sun rays coming from the left
function SunRaysLatitude({ solarDeclination }) {
  const raysRef = useRef();
  const matRef = useRef();
  const decRad = (solarDeclination * Math.PI) / 180;

  const { geometries, arrowGeos } = useMemo(() => {
    const geos = [];
    const arrows = [];
    const numRays = 18;
    const startX = -3.5;
    const length = 6.0;

    for (let i = 0; i < numRays; i++) {
      const t = i / (numRays - 1);
      const y = (t - 0.5) * 4.0;

      // Main ray line
      const points = [
        new THREE.Vector3(startX, y, 0),
        new THREE.Vector3(startX + length, y, 0),
      ];
      geos.push(new THREE.BufferGeometry().setFromPoints(points));

      // Small arrowhead
      const arrowPoints = [
        new THREE.Vector3(startX + length, y, 0),
        new THREE.Vector3(startX + length - 0.15, y + 0.08, 0),
        new THREE.Vector3(startX + length, y, 0),
        new THREE.Vector3(startX + length - 0.15, y - 0.08, 0),
      ];
      arrows.push(new THREE.BufferGeometry().setFromPoints(arrowPoints));
    }
    return { geometries: geos, arrowGeos: arrows };
  }, []);

  // Animate ray opacity (subtle pulse)
  useFrame((state) => {
    if (matRef.current) {
      const t = state.clock.getElapsedTime();
      matRef.current.opacity = 0.35 + Math.sin(t * 2) * 0.08;
    }
  });

  return (
    <group ref={raysRef}>
      {geometries.map((geo, i) => (
        <line key={`ray-${i}`} geometry={geo}>
          <lineBasicMaterial
            ref={i === 0 ? matRef : undefined}
            color="#ffdd44"
            transparent
            opacity={0.35}
            linewidth={1}
          />
        </line>
      ))}
      {arrowGeos.map((geo, i) => (
        <line key={`arrow-${i}`} geometry={geo}>
          <lineBasicMaterial
            color="#ffdd44"
            transparent
            opacity={0.5}
          />
        </line>
      ))}

      {/* Sun label */}
      <Html position={[-3.5, 2.3, 0]} center style={{ pointerEvents: 'none' }}>
        <div style={{
          color: '#ffdd44',
          fontSize: '9px',
          fontFamily: 'Space Grotesk, sans-serif',
          fontWeight: 600,
          letterSpacing: '0.1em',
          textTransform: 'uppercase',
          opacity: 0.7,
        }}>
          ☀ Sunlight
        </div>
      </Html>
    </group>
  );
}

// Subsolar point with animated pulsing
function SubsolarPoint({ solarDeclination, radius = GLOBE_RADIUS }) {
  const ringRef = useRef();
  const latRad = (solarDeclination * Math.PI) / 180;
  const y = Math.sin(latRad) * radius;
  const r = Math.cos(latRad) * radius;

  useFrame((state) => {
    if (ringRef.current) {
      const s = 1 + Math.sin(state.clock.getElapsedTime() * 3) * 0.2;
      ringRef.current.scale.set(s, s, s);
    }
  });

  return (
    <group position={[r, y, 0]}>
      {/* Core dot */}
      <mesh>
        <sphereGeometry args={[0.04, 16, 16]} />
        <meshBasicMaterial color="#ff3333" toneMapped={false} />
      </mesh>
      {/* Pulsing glow ring */}
      <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.06, 0.1, 32]} />
        <meshBasicMaterial color="#ff4444" transparent opacity={0.5} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      {/* Label */}
      <Html position={[0.2, 0.15, 0]} center style={{ pointerEvents: 'none' }}>
        <div style={{
          color: '#ff6666',
          fontSize: '8px',
          fontFamily: 'Inter, sans-serif',
          fontWeight: 600,
          whiteSpace: 'nowrap',
          letterSpacing: '0.05em',
        }}>
          Subsolar
        </div>
      </Html>
    </group>
  );
}

// Terminator line (day/night boundary on the globe)
function TerminatorLine({ solarDeclination, radius = GLOBE_RADIUS }) {
  const geometry = useMemo(() => {
    const points = [];
    const decRad = (solarDeclination * Math.PI) / 180;
    const segments = 64;

    for (let i = 0; i <= segments; i++) {
      const t = (i / segments) * Math.PI * 2;
      // The terminator is the great circle perpendicular to the sun direction
      // shifted by the solar declination
      const x = 0;
      const y = Math.sin(t) * radius;
      const z = Math.cos(t) * radius;

      // Rotate by declination around Z axis
      const cosD = Math.cos(decRad);
      const sinD = Math.sin(decRad);
      const rx = x * cosD - y * sinD;
      const ry = x * sinD + y * cosD;

      points.push(new THREE.Vector3(rx, ry, z));
    }
    return new THREE.BufferGeometry().setFromPoints(points);
  }, [solarDeclination, radius]);

  return (
    <line geometry={geometry}>
      <lineBasicMaterial color="#ff6b9d" transparent opacity={0.4} linewidth={1} />
    </line>
  );
}

function LatitudeGlobe() {
  const globeRef = useRef();
  const { solarDeclination } = useSeason();

  // Load earth texture
  const dayMap = useLoader(THREE.TextureLoader,
    'https://unpkg.com/three-globe@2.41.12/example/img/earth-blue-marble.jpg'
  );

  // Axis line
  const axisGeometry = useMemo(() => {
    const points = [
      new THREE.Vector3(0, -1.8, 0),
      new THREE.Vector3(0, 1.8, 0),
    ];
    return new THREE.BufferGeometry().setFromPoints(points);
  }, []);

  return (
    <>
      {/* Lighting — even from all sides so all countries are visible */}
      <ambientLight intensity={1.2} color="#ffffff" />
      <hemisphereLight
        color="#ffffff"
        groundColor="#8899bb"
        intensity={0.8}
      />
      <directionalLight position={[-5, 2, 2]} intensity={0.8} color="#fff5e0" />
      <directionalLight position={[5, -1, -3]} intensity={0.5} color="#aabbdd" />
      <directionalLight position={[0, 5, 0]} intensity={0.3} color="#ffffff" />

      {/* Tilted earth group */}
      <group rotation={[0, 0, AXIAL_TILT_RAD]}>
        {/* Earth globe with texture */}
        <mesh ref={globeRef}>
          <sphereGeometry args={[GLOBE_RADIUS, 64, 64]} />
          <meshStandardMaterial
            map={dayMap}
            roughness={0.85}
            metalness={0.05}
          />
        </mesh>

        {/* Semi-transparent atmosphere */}
        <mesh>
          <sphereGeometry args={[GLOBE_RADIUS * 1.03, 32, 32]} />
          <meshBasicMaterial
            color="#4488ff"
            transparent
            opacity={0.05}
            side={THREE.BackSide}
          />
        </mesh>

        {/* Longitude lines (grid) */}
        <LongitudeLines radius={GLOBE_RADIUS * 1.003} count={12} />

        {/* Latitude lines */}
        {LATITUDE_LINES.filter(l => Math.abs(l.lat) < 90).map((line, i) => (
          <LatitudeCircle
            key={i}
            latitude={line.lat}
            color={line.color}
            radius={GLOBE_RADIUS * 1.003}
          />
        ))}

        {/* Latitude labels — positioned on the visible side */}
        {LATITUDE_LINES.filter(l => Math.abs(l.lat) < 90).map((line, i) => {
          const latRad = (line.lat * Math.PI) / 180;
          const y = Math.sin(latRad) * GLOBE_RADIUS;
          const x = Math.cos(latRad) * GLOBE_RADIUS;
          return (
            <Html
              key={`label-${i}`}
              position={[0, y, x * 0.8 + 0.35]}
              center
              style={{ pointerEvents: 'none' }}
            >
              <div style={{
                color: line.color,
                fontSize: '7px',
                fontFamily: 'Inter, sans-serif',
                fontWeight: 600,
                whiteSpace: 'nowrap',
                letterSpacing: '0.05em',
                opacity: 0.9,
                textShadow: '0 0 6px rgba(0,0,0,0.8)',
              }}>
                {line.label} ({line.lat > 0 ? `${line.lat}°N` : line.lat < 0 ? `${Math.abs(line.lat)}°S` : '0°'})
              </div>
            </Html>
          );
        })}

        {/* Axis line */}
        <line geometry={axisGeometry}>
          <lineBasicMaterial color="#00e5ff" transparent opacity={0.4} />
        </line>

        {/* N/S pole labels */}
        <Html position={[0, 1.9, 0]} center style={{ pointerEvents: 'none' }}>
          <div style={{
            color: '#00e5ff',
            fontSize: '8px',
            fontFamily: 'Inter, sans-serif',
            fontWeight: 700,
            letterSpacing: '0.1em',
            textShadow: '0 0 8px rgba(0,229,255,0.5)',
          }}>
            N
          </div>
        </Html>
        <Html position={[0, -1.9, 0]} center style={{ pointerEvents: 'none' }}>
          <div style={{
            color: '#00e5ff',
            fontSize: '8px',
            fontFamily: 'Inter, sans-serif',
            fontWeight: 700,
            letterSpacing: '0.1em',
            opacity: 0.6,
          }}>
            S
          </div>
        </Html>

        {/* Subsolar point */}
        <SubsolarPoint solarDeclination={solarDeclination} />

        {/* Terminator line */}
        <TerminatorLine solarDeclination={solarDeclination} />
      </group>

      {/* Sun rays (in world space, parallel and horizontal) */}
      <SunRaysLatitude solarDeclination={solarDeclination} />
    </>
  );
}

export default function LatitudeView() {
  const { showLatitudeView, solarDeclination } = useSeason();

  if (!showLatitudeView) return null;

  const decStr = solarDeclination > 0
    ? `${solarDeclination.toFixed(1)}°N`
    : `${Math.abs(solarDeclination).toFixed(1)}°S`;

  return (
    <div className="latitude-view-container">
      <div className="latitude-view-header">
        <span className="latitude-view-title">Sunlight Analysis</span>
        <span className="latitude-view-subtitle">Decl: {decStr}</span>
      </div>
      <Canvas
        className="latitude-view-canvas"
        camera={{
          position: [3.2, 1.0, 2.5],
          fov: 32,
          near: 0.1,
          far: 50,
        }}
        gl={{ antialias: true, alpha: true }}
      >
        <Suspense fallback={null}>
          <LatitudeGlobe />
        </Suspense>
        <OrbitControls
          enablePan={false}
          enableZoom={true}
          minDistance={2.5}
          maxDistance={8}
          enableDamping
          dampingFactor={0.05}
          rotateSpeed={0.6}
          target={[0, 0, 0]}
        />
      </Canvas>
    </div>
  );
}
