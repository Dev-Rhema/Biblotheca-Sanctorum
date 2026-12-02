import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { responsive } from "./utils";
import vertexShader from "./shaders/sparkles/vertex-shader.glsl?raw";
import fragmentShader from "./shaders/sparkles/fragment-shader.glsl?raw";

const LIFETIME = 2;

const createParticles = (count) => {
  const offsets = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const velocities = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const startTimes = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    offsets.set([(Math.random() - 0.5) * 0.05, (Math.random() - 0.5) * 0.05, (Math.random() - 0.5) * 0.05], i * 3);
    colors.set([0.9882, 1, 0.4], i * 3);
    velocities.set([(Math.random() - 0.5) * 0.1, Math.random() * 0.5, (Math.random() - 0.5) * 0.1], i * 3);
    seeds[i] = Math.random();
    startTimes[i] = Math.random() * LIFETIME;
  }

  return { positions: new Float32Array(count * 3), offsets, colors, velocities, seeds, startTimes };
};

function Sparkles({ count }) {
  const material = useRef();
  const particles = useMemo(() => createParticles(count ?? responsive(30, 70)), [count]);
  const uniforms = useMemo(() => ({ time: { value: 0 } }), []);

  useFrame((_, delta) => {
    const { time } = material.current.uniforms;
    time.value = (time.value + delta * 0.5) % LIFETIME;
  });

  return (
    <points position-y={0.002}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[particles.positions, 3]} />
        <bufferAttribute attach="attributes-instanceOffset" args={[particles.offsets, 3]} />
        <bufferAttribute attach="attributes-instanceColor" args={[particles.colors, 3]} />
        <bufferAttribute attach="attributes-instanceVelocity" args={[particles.velocities, 3]} />
        <bufferAttribute attach="attributes-instanceSeed" args={[particles.seeds, 1]} />
        <bufferAttribute attach="attributes-instanceStartTime" args={[particles.startTimes, 1]} />
      </bufferGeometry>
      <shaderMaterial
        ref={material}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </points>
  );
}

export default Sparkles;
