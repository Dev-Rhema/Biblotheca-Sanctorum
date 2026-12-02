import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils } from "three";
import vertexShader from "./shaders/floating-particles/vertex-shader.glsl?raw";
import fragmentShader from "./shaders/floating-particles/fragment-shader.glsl?raw";

const COUNT = 50;
const RADIUS = 2.5;

const createPositions = () => {
  const positions = new Float32Array(COUNT * 3);

  for (let i = 0; i < COUNT; i++) {
    const distance = Math.sqrt(Math.random() + 0.2) * RADIUS;
    const theta = MathUtils.randFloatSpread(360);
    const phi = MathUtils.randFloatSpread(360);

    positions.set(
      [
        distance * Math.sin(theta) * Math.cos(phi),
        distance * Math.sin(theta) * Math.sin(phi),
        distance * Math.cos(theta),
      ],
      i * 3,
    );
  }

  return positions;
};

function FloatingParticles() {
  const material = useRef();
  const positions = useMemo(() => createPositions(), []);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uRadius: { value: RADIUS } }), []);

  useFrame((_, delta) => {
    material.current.uniforms.uTime.value += delta;
  });

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <shaderMaterial
        ref={material}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
      />
    </points>
  );
}

export default FloatingParticles;
