import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// Sun corona/glow shader
const coronaVertexShader = `
  varying vec3 vNormal;
  varying vec3 vPosition;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vPosition = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const coronaFragmentShader = `
  varying vec3 vNormal;
  varying vec3 vPosition;
  uniform float uTime;
  
  void main() {
    float intensity = pow(0.65 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.5);
    vec3 color = mix(vec3(1.0, 0.85, 0.3), vec3(1.0, 0.4, 0.1), intensity);
    
    // Pulsing effect
    float pulse = 0.9 + 0.1 * sin(uTime * 1.5);
    
    gl_FragColor = vec4(color * pulse, intensity * 0.8);
  }
`;

export default function Sun() {
  const coronaRef = useRef();
  const coronaMatRef = useRef();
  const innerGlowRef = useRef();

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (coronaMatRef.current) {
      coronaMatRef.current.uniforms.uTime.value = t;
    }
    // Slow rotation of corona
    if (coronaRef.current) {
      coronaRef.current.rotation.y = t * 0.05;
      coronaRef.current.rotation.z = t * 0.03;
    }
  });

  const coronaUniforms = useMemo(() => ({
    uTime: { value: 0 },
  }), []);

  return (
    <group>
      {/* Core sun sphere */}
      <mesh>
        <sphereGeometry args={[2.5, 64, 64]} />
        <meshBasicMaterial 
          color="#fff5d0" 
          toneMapped={false}
        />
      </mesh>

      {/* Inner glow layer */}
      <mesh ref={innerGlowRef} scale={1.15}>
        <sphereGeometry args={[2.5, 32, 32]} />
        <meshBasicMaterial
          color="#ffcc44"
          transparent
          opacity={0.4}
          toneMapped={false}
        />
      </mesh>

      {/* Corona glow */}
      <mesh ref={coronaRef} scale={1.6}>
        <sphereGeometry args={[2.5, 32, 32]} />
        <shaderMaterial
          ref={coronaMatRef}
          vertexShader={coronaVertexShader}
          fragmentShader={coronaFragmentShader}
          uniforms={coronaUniforms}
          transparent
          side={THREE.BackSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Point light (actual light source) */}
      <pointLight
        color="#fff5e0"
        intensity={3}
        distance={200}
        decay={0.5}
      />

      {/* Secondary warmer light for softer fill */}
      <pointLight
        color="#ffaa44"
        intensity={0.8}
        distance={100}
        decay={1}
      />
    </group>
  );
}
