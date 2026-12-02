import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CatmullRomCurve3, MathUtils, Quaternion, Vector3 } from "three";
import { easeOutQuad, latLonToVector } from "./utils";
import lineVertexShader from "./shaders/connecting-line/vertex-shader.glsl?raw";
import lineFragmentShader from "./shaders/connecting-line/fragment-shader.glsl?raw";
import ringVertexShader from "./shaders/pulsing-ring/vertex-shader.glsl?raw";
import ringFragmentShader from "./shaders/pulsing-ring/fragment-shader.glsl?raw";

const PULSE_SPEED = 1.5;
const FORWARD = new Vector3(0, 0, 1);

const createArc = (from, to) => {
  const origin = latLonToVector(from.coords.lat, from.coords.lon);
  const destination = latLonToVector(to.coords.lat, to.coords.lon);
  const radius = origin.length();
  const distance = origin.distanceTo(destination);
  const count = Math.round(MathUtils.clamp(distance * 20, 10, 30));
  const arcHeight = Math.min((distance ** 2 * 0.1) / radius, 0.3);

  const points = Array.from({ length: count + 1 }, (_, i) => {
    const lift = i > 0 && i < count ? Math.sin((Math.PI * i) / count) * arcHeight : 0;
    return origin
      .clone()
      .lerp(destination, i / count)
      .normalize()
      .multiplyScalar(radius * (1 + lift));
  });

  const normal = points[count].clone().normalize();

  return {
    curve: new CatmullRomCurve3(points),
    segments: Math.round(MathUtils.clamp(distance * 50, 30, 90)),
    speed: Math.max(0.2, Math.min(1 / (distance * 0.4), 1)) / distance,
    position: points[count].clone().add(normal.clone().multiplyScalar(0.015)),
    quaternion: new Quaternion().setFromUnitVectors(FORWARD, normal),
  };
};

function ConnectingLine({ from, to, disappearDelay = 1 }) {
  const line = useRef();
  const ring = useRef();
  const anim = useRef({ progress: 0, pulse: 0, drawnFor: 0, erase: 0 });
  const arc = useMemo(() => createArc(from, to), [from, to]);
  const lineUniforms = useMemo(() => ({ progress: { value: 0 }, erase: { value: 0 } }), []);
  const ringUniforms = useMemo(
    () => ({ ringThickness: { value: 0.025 }, ringRadius: { value: 1 }, time: { value: 0 } }),
    [],
  );

  useFrame((_, delta) => {
    const state = anim.current;

    state.progress = Math.min(state.progress + arc.speed * delta, 1);
    line.current.uniforms.progress.value = state.progress;
    line.current.uniforms.erase.value = state.erase;

    if (state.progress === 1) {
      state.pulse = Math.min(state.pulse + PULSE_SPEED * delta, 1);
      ring.current.uniforms.time.value = easeOutQuad(state.pulse);
      state.drawnFor += delta;
    } else {
      state.pulse = 0;
      state.drawnFor = 0;
    }

    if (!state.erase && state.drawnFor > disappearDelay) {
      state.erase = 1;
      state.progress = 0;
    }
  });

  return (
    <>
      <group renderOrder={2} position={arc.position} quaternion={arc.quaternion}>
        <mesh>
          <planeGeometry args={[0.12, 0.12]} />
          <shaderMaterial
            ref={ring}
            vertexShader={ringVertexShader}
            fragmentShader={ringFragmentShader}
            uniforms={ringUniforms}
            transparent
          />
        </mesh>
      </group>

      <mesh>
        <tubeGeometry args={[arc.curve, arc.segments, 0.0025, 8, false]} />
        <shaderMaterial
          ref={line}
          vertexShader={lineVertexShader}
          fragmentShader={lineFragmentShader}
          uniforms={lineUniforms}
          transparent
          depthWrite={false}
        />
      </mesh>
    </>
  );
}

export default ConnectingLine;
