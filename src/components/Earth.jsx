import React, { useRef, useMemo } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import { useSeason } from '../context/SeasonContext';

// Earth day/night blending shader
const earthVertexShader = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPosition;
  varying vec3 vViewDir;
  
  void main() {
    vUv = uv;
    vNormal = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPos.xyz;
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const earthFragmentShader = `
  uniform sampler2D uDayMap;
  uniform sampler2D uNightMap;
  uniform sampler2D uBumpMap;
  uniform sampler2D uSpecularMap;
  uniform vec3 uSunDirection;
  uniform float uShowHeatmap;
  uniform float uSolarDeclination;
  
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPosition;
  varying vec3 vViewDir;
  
  // Compute solar intensity for heatmap
  vec3 heatmapColor(float intensity) {
    // cold (blue) to hot (red)
    vec3 cold = vec3(0.1, 0.2, 0.6);
    vec3 cool = vec3(0.0, 0.7, 1.0);
    vec3 mid = vec3(0.2, 0.9, 0.2);
    vec3 warm = vec3(1.0, 0.8, 0.0);
    vec3 hot = vec3(1.0, 0.2, 0.1);
    
    if (intensity < 0.25) return mix(cold, cool, intensity / 0.25);
    if (intensity < 0.5) return mix(cool, mid, (intensity - 0.25) / 0.25);
    if (intensity < 0.75) return mix(mid, warm, (intensity - 0.5) / 0.25);
    return mix(warm, hot, (intensity - 0.75) / 0.25);
  }
  
  void main() {
    vec3 dayColor = texture2D(uDayMap, vUv).rgb;
    vec3 nightColor = texture2D(uNightMap, vUv).rgb;
    float specMask = texture2D(uSpecularMap, vUv).r;
    
    // Sun illumination
    float sunDot = dot(normalize(vNormal), normalize(uSunDirection));
    
    // Smooth terminator transition (twilight zone)
    float dayFactor = smoothstep(-0.15, 0.2, sunDot);
    
    // Blend day and night
    vec3 surfaceColor = mix(nightColor * 1.5, dayColor, dayFactor);
    
    // Specular highlight on oceans (dayside only)
    vec3 halfDir = normalize(normalize(uSunDirection) + vViewDir);
    float spec = pow(max(dot(normalize(vNormal), halfDir), 0.0), 40.0);
    surfaceColor += vec3(0.5, 0.55, 0.6) * spec * specMask * dayFactor * 0.6;
    
    // Heatmap overlay
    if (uShowHeatmap > 0.5) {
      // Calculate latitude-based solar intensity
      // latitude from the UV (v = 0 at south pole, v = 1 at north pole)
      float latitude = (vUv.y - 0.5) * 3.14159;
      float decRad = uSolarDeclination * 3.14159 / 180.0;
      
      // Solar intensity approximation based on angle of incidence
      float cosAngle = sin(latitude) * sin(decRad) + cos(latitude) * cos(decRad);
      float solarIntensity = max(0.0, cosAngle);
      
      vec3 heatColor = heatmapColor(solarIntensity);
      surfaceColor = mix(surfaceColor, heatColor, 0.65);
    }
    
    // Subtle rim lighting
    float rim = 1.0 - max(dot(vViewDir, normalize(vNormal)), 0.0);
    rim = pow(rim, 4.0);
    surfaceColor += vec3(0.1, 0.3, 0.6) * rim * 0.3;
    
    gl_FragColor = vec4(surfaceColor, 1.0);
  }
`;

// Cloud layer shader (transparent, only lit side)
const cloudVertexShader = `
  varying vec2 vUv;
  varying vec3 vNormal;
  void main() {
    vUv = uv;
    vNormal = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const cloudFragmentShader = `
  uniform sampler2D uCloudMap;
  uniform vec3 uSunDirection;
  
  varying vec2 vUv;
  varying vec3 vNormal;
  
  void main() {
    float cloudAlpha = texture2D(uCloudMap, vUv).r;
    float sunDot = dot(normalize(vNormal), normalize(uSunDirection));
    float lit = smoothstep(-0.1, 0.3, sunDot);
    
    vec3 cloudColor = vec3(1.0) * lit;
    gl_FragColor = vec4(cloudColor, cloudAlpha * 0.35 * lit);
  }
`;

// Texture URLs from Solar System Scope (NASA-derived)
const TEXTURE_BASE = 'https://upload.wikimedia.org/wikipedia/commons/';
const TEXTURES = {
  day: 'https://unpkg.com/three-globe@2.41.12/example/img/earth-blue-marble.jpg',
  night: 'https://unpkg.com/three-globe@2.41.12/example/img/earth-night.jpg',
  bump: 'https://unpkg.com/three-globe@2.41.12/example/img/earth-topology.png',
  // We'll generate a specular map from the day texture
};

export default function Earth({ sunDirection = [1, 0, 0] }) {
  const earthRef = useRef();
  const cloudRef = useRef();
  const earthMatRef = useRef();
  const cloudMatRef = useRef();
  const { showHeatmap, solarDeclination } = useSeason();

  // Load textures
  const [dayMap, nightMap, bumpMap] = useLoader(THREE.TextureLoader, [
    TEXTURES.day,
    TEXTURES.night,
    TEXTURES.bump,
  ]);

  // Create a simple specular map (we use bump as approximation)
  const specularMap = useMemo(() => {
    // Use the bump map as a rough specular (lighter = ocean = specular)
    return bumpMap;
  }, [bumpMap]);

  // Cloud texture — reuse day map with adjustments (or skip)
  const cloudMap = useMemo(() => {
    // Create a procedural cloud-like texture
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size / 2;
    const ctx = canvas.getContext('2d');

    // Generate simple cloud pattern
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, size, size / 2);

    // Draw some cloud-like white blobs
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    const rng = (seed) => {
      let s = seed;
      return () => {
        s = (s * 16807 + 0) % 2147483647;
        return s / 2147483647;
      };
    };
    const random = rng(42);
    for (let i = 0; i < 200; i++) {
      const x = random() * size;
      const y = random() * (size / 2);
      const r = random() * 40 + 10;
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
      gradient.addColorStop(0, `rgba(255,255,255,${random() * 0.3 + 0.1})`);
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }, []);

  const earthUniforms = useMemo(() => ({
    uDayMap: { value: null },
    uNightMap: { value: null },
    uBumpMap: { value: null },
    uSpecularMap: { value: null },
    uSunDirection: { value: new THREE.Vector3(1, 0, 0) },
    uShowHeatmap: { value: 0 },
    uSolarDeclination: { value: 0 },
  }), []);

  const cloudUniforms = useMemo(() => ({
    uCloudMap: { value: null },
    uSunDirection: { value: new THREE.Vector3(1, 0, 0) },
  }), []);

  // Update uniforms every frame
  useFrame((state, delta) => {
    // Slow self-rotation
    if (earthRef.current) {
      earthRef.current.rotation.y += delta * 0.05;
    }
    if (cloudRef.current) {
      cloudRef.current.rotation.y += delta * 0.07;
    }

    // Update shader uniforms
    if (earthMatRef.current) {
      earthMatRef.current.uniforms.uDayMap.value = dayMap;
      earthMatRef.current.uniforms.uNightMap.value = nightMap;
      earthMatRef.current.uniforms.uBumpMap.value = bumpMap;
      earthMatRef.current.uniforms.uSpecularMap.value = specularMap;
      earthMatRef.current.uniforms.uSunDirection.value.set(...sunDirection).normalize();
      earthMatRef.current.uniforms.uShowHeatmap.value = showHeatmap ? 1.0 : 0.0;
      earthMatRef.current.uniforms.uSolarDeclination.value = solarDeclination;
    }
    if (cloudMatRef.current) {
      cloudMatRef.current.uniforms.uCloudMap.value = cloudMap;
      cloudMatRef.current.uniforms.uSunDirection.value.set(...sunDirection).normalize();
    }
  });

  return (
    <group>
      {/* Earth sphere */}
      <mesh ref={earthRef}>
        <sphereGeometry args={[1, 64, 64]} />
        <shaderMaterial
          ref={earthMatRef}
          vertexShader={earthVertexShader}
          fragmentShader={earthFragmentShader}
          uniforms={earthUniforms}
        />
      </mesh>

      {/* Cloud layer */}
      <mesh ref={cloudRef} scale={1.015}>
        <sphereGeometry args={[1, 32, 32]} />
        <shaderMaterial
          ref={cloudMatRef}
          vertexShader={cloudVertexShader}
          fragmentShader={cloudFragmentShader}
          uniforms={cloudUniforms}
          transparent
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
