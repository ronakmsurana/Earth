import React, { useRef, useMemo, Suspense, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Stars, Html } from '@react-three/drei';
import * as THREE from 'three';
import Sun from './Sun';
import Earth from './Earth';
import Atmosphere from './Atmosphere';
import OrbitPath from './OrbitPath';
import SunRays from './SunRays';
import { useSeason } from '../context/SeasonContext';

const ORBIT_RADIUS = 18;
const EARTH_SCALE = 1.2;
const AXIAL_TILT_RAD = (23.5 * Math.PI) / 180;
const LERP_SPEED = 0.06;

// Camera controller with 3 modes: earth, sun, free
function CameraController() {
  const controlsRef = useRef();
  const { orbitalAngle, cameraMode } = useSeason();
  const { camera } = useThree();
  const prevAngle = useRef(orbitalAngle);
  const prevMode = useRef(cameraMode);
  const initialized = useRef(false);

  const earthX = Math.cos(orbitalAngle) * ORBIT_RADIUS;
  const earthZ = Math.sin(orbitalAngle) * ORBIT_RADIUS;

  // On first mount, position camera
  useEffect(() => {
    if (controlsRef.current && !initialized.current) {
      initialized.current = true;
      controlsRef.current.target.set(earthX, 0, earthZ);
      camera.position.set(earthX + 6, 5, earthZ + 10);
      controlsRef.current.update();
    }
  }, []);

  // When mode changes, smoothly animate to the new target
  useEffect(() => {
    if (prevMode.current !== cameraMode && controlsRef.current) {
      prevMode.current = cameraMode;
      // We'll let useFrame handle the smooth transition
    }
  }, [cameraMode]);

  useFrame(() => {
    if (!controlsRef.current) return;
    const controls = controlsRef.current;
    const target = controls.target;

    if (cameraMode === 'earth') {
      // Smoothly move target to Earth
      target.x += (earthX - target.x) * LERP_SPEED;
      target.y += (0 - target.y) * LERP_SPEED;
      target.z += (earthZ - target.z) * LERP_SPEED;

      // Keep camera at a nice offset from Earth
      const desiredPos = new THREE.Vector3(earthX + 6, 5, earthZ + 10);
      camera.position.lerp(desiredPos, LERP_SPEED * 0.5);

      controls.update();

    } else if (cameraMode === 'sun') {
      // Smoothly move target to Sun (origin)
      target.x += (0 - target.x) * LERP_SPEED;
      target.y += (0 - target.y) * LERP_SPEED;
      target.z += (0 - target.z) * LERP_SPEED;

      // Camera looking down at the solar system from above-side
      const desiredPos = new THREE.Vector3(0, 22, 32);
      camera.position.lerp(desiredPos, LERP_SPEED * 0.5);

      controls.update();

    } else {
      // Free mode — camera stays where user puts it
      // But still track Earth's orbital movement so it doesn't fly away during playback
      const angleDelta = orbitalAngle - prevAngle.current;
      if (Math.abs(angleDelta) > 0.0005) {
        const dx = Math.cos(orbitalAngle) * ORBIT_RADIUS - Math.cos(prevAngle.current) * ORBIT_RADIUS;
        const dz = Math.sin(orbitalAngle) * ORBIT_RADIUS - Math.sin(prevAngle.current) * ORBIT_RADIUS;
        // Don't move in free mode — let user have full control
      }
    }

    prevAngle.current = orbitalAngle;
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={true}
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.5}
      panSpeed={0.8}
      zoomSpeed={1.2}
      minDistance={1.5}
      maxDistance={150}
    />
  );
}

function EarthSystem() {
  const groupRef = useRef();
  const tiltGroupRef = useRef();
  const { orbitalAngle, isPlaying, playSpeed, setDayOfYear } = useSeason();

  const earthX = Math.cos(orbitalAngle) * ORBIT_RADIUS;
  const earthZ = Math.sin(orbitalAngle) * ORBIT_RADIUS;

  const sunDir = useMemo(() => {
    return new THREE.Vector3(-earthX, 0, -earthZ).normalize();
  }, [earthX, earthZ]);

  const tiltedSunDir = useMemo(() => {
    const tiltQuat = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(0, 0, 1),
      -AXIAL_TILT_RAD
    );
    const dir = sunDir.clone().applyQuaternion(tiltQuat);
    return [dir.x, dir.y, dir.z];
  }, [sunDir]);

  useFrame((_, delta) => {
    if (isPlaying) {
      setDayOfYear(prev => (prev + delta * 30 * playSpeed) % 365);
    }
  });

  const axisGeometry = useMemo(() => {
    const points = [
      new THREE.Vector3(0, -1.8, 0),
      new THREE.Vector3(0, 1.8, 0),
    ];
    return new THREE.BufferGeometry().setFromPoints(points);
  }, []);

  // Latitude line geometries
  const latitudeLines = useMemo(() => {
    const lats = [
      { deg: 66.5, color: '#06b6d4', label: 'Arctic' },
      { deg: 23.5, color: '#ffaa00', label: 'Cancer' },
      { deg: 0, color: '#34d399', label: 'Equator' },
      { deg: -23.5, color: '#ffaa00', label: 'Capricorn' },
      { deg: -66.5, color: '#06b6d4', label: 'Antarctic' },
    ];
    return lats.map(({ deg, color, label }) => {
      const latRad = (deg * Math.PI) / 180;
      const r = Math.cos(latRad) * EARTH_SCALE * 1.005;
      const y = Math.sin(latRad) * EARTH_SCALE * 1.005;
      const points = [];
      const segs = 80;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        points.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
      }
      return { geo: new THREE.BufferGeometry().setFromPoints(points), color, label, y, deg };
    });
  }, []);

  return (
    <group position={[earthX, 0, earthZ]} ref={groupRef}>
      <group rotation={[0, 0, AXIAL_TILT_RAD]} ref={tiltGroupRef}>
        <group scale={EARTH_SCALE}>
          <Earth sunDirection={tiltedSunDir} />
          <Atmosphere sunDirection={tiltedSunDir} />
        </group>

        {/* Latitude lines on globe */}
        {latitudeLines.map((lat, i) => (
          <line key={`lat-${i}`} geometry={lat.geo}>
            <lineBasicMaterial color={lat.color} transparent opacity={0.45} />
          </line>
        ))}

        {/* Latitude labels */}
        {latitudeLines.map((lat, i) => (
          <Html
            key={`lat-label-${i}`}
            position={[EARTH_SCALE * 1.08, lat.y, 0]}
            center
            style={{ pointerEvents: 'none' }}
          >
            <div style={{
              color: lat.color,
              fontSize: '7px',
              fontFamily: 'Inter, sans-serif',
              fontWeight: 600,
              whiteSpace: 'nowrap',
              letterSpacing: '0.04em',
              opacity: 0.75,
              textShadow: '0 0 4px rgba(0,0,0,0.9)',
            }}>
              {lat.label} {lat.deg !== 0 ? `${Math.abs(lat.deg)}°${lat.deg > 0 ? 'N' : 'S'}` : '0°'}
            </div>
          </Html>
        ))}

        {/* Axis line */}
        <line geometry={axisGeometry}>
          <lineBasicMaterial color="#00e5ff" transparent opacity={0.25} linewidth={1} />
        </line>

        {/* North pole label */}
        <Html position={[0, 2.0, 0]} center style={{ pointerEvents: 'none' }}>
          <div style={{
            color: 'rgba(0, 229, 255, 0.6)',
            fontSize: '9px',
            fontFamily: 'Inter, sans-serif',
            fontWeight: 600,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
          }}>
            N
          </div>
        </Html>
      </group>
    </group>
  );
}

function SceneContent() {
  return (
    <>
      <ambientLight intensity={0.04} color="#334466" />
      <Stars radius={150} depth={80} count={6000} factor={5} saturation={0.1} fade speed={0.3} />
      <Sun />
      <OrbitPath radius={ORBIT_RADIUS} />
      <SunRays />
      <EarthSystem />
    </>
  );
}

export default function SolarSystem() {
  return (
    <Canvas
      camera={{ position: [0, 20, 35], fov: 45, near: 0.1, far: 500 }}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.2,
      }}
      style={{ background: '#060610' }}
    >
      <Suspense fallback={null}>
        <SceneContent />
      </Suspense>
      <CameraController />
    </Canvas>
  );
}
