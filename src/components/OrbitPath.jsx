import React, { useMemo } from 'react';
import * as THREE from 'three';

export default function OrbitPath({ radius = 18 }) {
  const geometry = useMemo(() => {
    const points = [];
    const segments = 256;
    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      points.push(
        new THREE.Vector3(
          Math.cos(angle) * radius,
          0,
          Math.sin(angle) * radius
        )
      );
    }
    return new THREE.BufferGeometry().setFromPoints(points);
  }, [radius]);

  return (
    <line geometry={geometry}>
      <lineBasicMaterial
        color="#ffffffff"
        transparent
        opacity={0.5}
        linewidth={1}
      />
    </line>
  );
}
