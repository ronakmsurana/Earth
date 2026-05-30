import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSeason } from '../context/SeasonContext';

const ORBIT_RADIUS = 18;
const NUM_RAYS = 14;
const RAY_SPREAD = 1.8;

export default function SunRays() {
  const groupRef = useRef();
  const centralGlowRef = useRef();
  const { orbitalAngle } = useSeason();

  const earthX = Math.cos(orbitalAngle) * ORBIT_RADIUS;
  const earthZ = Math.sin(orbitalAngle) * ORBIT_RADIUS;

  // Central ray — direct line from sun to earth
  const centralRayGeo = useMemo(() => {
    const dir = new THREE.Vector3(earthX, 0, earthZ).normalize();
    const start = dir.clone().multiplyScalar(2.8);
    const end = new THREE.Vector3(earthX, 0, earthZ);
    return new THREE.BufferGeometry().setFromPoints([start, end]);
  }, [earthX, earthZ]);

  // Central ray glow tube (thicker visual using a cylinder)
  const centralGlowGeo = useMemo(() => {
    const dir = new THREE.Vector3(earthX, 0, earthZ);
    const len = dir.length() - 2.8;
    return { length: len, dir: dir.normalize() };
  }, [earthX, earthZ]);

  // Build secondary ray geometries
  const { geometries, opacities } = useMemo(() => {
    const geos = [];
    const ops = [];
    const sunRadius = 2.8;

    for (let i = 0; i < NUM_RAYS; i++) {
      const t = (i / (NUM_RAYS - 1)) - 0.5;
      const spreadY = t * RAY_SPREAD * 2;
      const spreadZ = ((i % 3) - 1) * 0.3;

      // Skip center ray (it's drawn separately)
      if (Math.abs(t) < 0.04) continue;

      const dir = new THREE.Vector3(earthX, 0, earthZ).normalize();
      const perp = new THREE.Vector3(0, 1, 0);
      const perpZ = new THREE.Vector3().crossVectors(dir, perp).normalize();

      const startOffset = dir.clone().multiplyScalar(sunRadius);
      const start = startOffset.clone().add(
        perp.clone().multiplyScalar(spreadY * 0.15)
      ).add(
        perpZ.clone().multiplyScalar(spreadZ * 0.15)
      );

      const end = new THREE.Vector3(
        earthX + perp.clone().multiplyScalar(spreadY).x,
        spreadY,
        earthZ + perpZ.clone().multiplyScalar(spreadZ).z
      );

      geos.push(new THREE.BufferGeometry().setFromPoints([start, end]));
      ops.push(0.06 + (1 - Math.abs(t) * 2) * 0.08);
    }
    return { geometries: geos, opacities: ops };
  }, [earthX, earthZ]);

  // Animate central glow pulse
  useFrame((state) => {
    if (centralGlowRef.current) {
      const t = state.clock.getElapsedTime();
      centralGlowRef.current.material.opacity = 0.12 + Math.sin(t * 3) * 0.04;
    }
  });

  // Cylinder orientation — point from sun to earth
  const cylinderProps = useMemo(() => {
    const start = new THREE.Vector3(earthX, 0, earthZ).normalize().multiplyScalar(2.8);
    const end = new THREE.Vector3(earthX, 0, earthZ);
    const mid = start.clone().add(end).multiplyScalar(0.5);
    const dir = end.clone().sub(start);
    const len = dir.length();

    // Quaternion to orient cylinder along direction
    const quat = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    quat.setFromUnitVectors(up, dir.normalize());

    return { position: [mid.x, mid.y, mid.z], quaternion: quat, length: len };
  }, [earthX, earthZ]);

  return (
    <group ref={groupRef}>
      {/* CENTRAL RAY — bright highlighted line */}
      <line geometry={centralRayGeo}>
        <lineBasicMaterial
          color="#ffffff"
          transparent
          opacity={0.6}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </line>

      {/* Central ray glow tube */}
      <mesh
        ref={centralGlowRef}
        position={cylinderProps.position}
        quaternion={cylinderProps.quaternion}
      >
        <cylinderGeometry args={[0.06, 0.06, cylinderProps.length, 8, 1, true]} />
        <meshBasicMaterial
          color="#ffdd66"
          transparent
          opacity={0.14}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Outer glow tube (wider, dimmer) */}
      <mesh
        position={cylinderProps.position}
        quaternion={cylinderProps.quaternion}
      >
        <cylinderGeometry args={[0.2, 0.2, cylinderProps.length, 8, 1, true]} />
        <meshBasicMaterial
          color="#ffcc44"
          transparent
          opacity={0.04}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Secondary rays */}
      {geometries.map((geo, i) => (
        <line key={i} geometry={geo}>
          <lineBasicMaterial
            color="#fff5a0"
            transparent
            opacity={opacities[i]}
            linewidth={1}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </line>
      ))}
    </group>
  );
}
