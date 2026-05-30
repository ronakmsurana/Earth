import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const atmosphereVertexShader = `
  varying vec3 vNormal;
  varying vec3 vWorldPosition;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const atmosphereFragmentShader = `
  varying vec3 vNormal;
  varying vec3 vWorldPosition;
  uniform vec3 uSunDirection;
  
  void main() {
    // Fresnel effect — stronger glow at edges
    vec3 viewDir = normalize(cameraPosition - vWorldPosition);
    float fresnel = 1.0 - dot(viewDir, vNormal);
    fresnel = pow(fresnel, 3.0);
    
    // Slight blue-cyan tint
    vec3 atmosphereColor = vec3(0.3, 0.7, 1.0);
    
    // Sunlit side is slightly brighter
    float sunFacing = dot(vNormal, uSunDirection);
    float sunEffect = smoothstep(-0.2, 0.6, sunFacing);
    
    vec3 finalColor = mix(atmosphereColor * 0.4, atmosphereColor, sunEffect);
    float alpha = fresnel * (0.35 + 0.3 * sunEffect);
    
    gl_FragColor = vec4(finalColor, alpha);
  }
`;

export default function Atmosphere({ sunDirection = [1, 0, 0] }) {
  const matRef = useRef();

  const uniforms = useMemo(() => ({
    uSunDirection: { value: new THREE.Vector3(1, 0, 0) },
  }), []);

  useFrame(() => {
    if (matRef.current) {
      matRef.current.uniforms.uSunDirection.value.set(...sunDirection).normalize();
    }
  });

  return (
    <mesh scale={1.06}>
      <sphereGeometry args={[1, 64, 64]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={atmosphereVertexShader}
        fragmentShader={atmosphereFragmentShader}
        uniforms={uniforms}
        transparent
        side={THREE.BackSide}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}
