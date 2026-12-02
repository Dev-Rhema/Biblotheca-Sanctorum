import { memo, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, Quaternion, Vector3 } from "three";
import Sparkles from "./Sparkles";
import { easeInOutQuad, getIndicatorType, latLonToVector, responsive } from "./utils";
import ringVertexShader from "./shaders/pulsing-ring/vertex-shader.glsl?raw";
import ringFragmentShader from "./shaders/pulsing-ring/fragment-shader.glsl?raw";
import stemVertexShader from "./shaders/vertical-indicator/vertex-shader.glsl?raw";
import stemFragmentShader from "./shaders/vertical-indicator/fragment-shader.glsl?raw";
import hexagonVertexShader from "./shaders/glowing-hexagon/vertex-shader.glsl?raw";
import hexagonFragmentShader from "./shaders/glowing-hexagon/fragment-shader.glsl?raw";

const STEM_REVEAL_DURATION = 0.5;
const GREYSCALE_SPEED = 0.8;
const STEM_RADIUS = 0.0025;
const CUBE_SIZE = 0.008;
const STEM_LENGTH = responsive(0.08, 0.13);
const STEM_OFFSET = STEM_LENGTH / 2 - 0.007;
const UP = new Vector3(0, 1, 0);

const placeOnSurface = (point) => {
  const surface = latLonToVector(point.coords.lat, point.coords.lon);
  const direction = surface.clone().normalize();

  return {
    quaternion: new Quaternion().setFromUnitVectors(UP, direction),
    position: surface.add(direction.multiplyScalar(0.02)),
  };
};

function Indicator({ point, styles, thresholds, delay, isSelected, selectedRef, onSelect }) {
  const ring = useRef();
  const stem = useRef();
  const innerHexagon = useRef();
  const outerHexagon = useRef();
  const cube = useRef();
  const anim = useRef({ time: 0, age: -delay, greyscale: 0 });

  const { type, meta } = getIndicatorType(point, styles, thresholds);
  const { position, quaternion } = useMemo(() => placeOnSurface(point), [point]);
  const ringUniforms = useMemo(
    () => ({ ringThickness: { value: 0.025 }, ringRadius: { value: 0.9 }, time: { value: 0 } }),
    [],
  );
  const stemUniforms = useMemo(() => ({ progress: { value: 0 }, greyscale: { value: 0 } }), []);
  const innerHexagonUniforms = useMemo(() => ({ thickness: { value: 0.3 }, greyscale: { value: 0 } }), []);
  const outerHexagonUniforms = useMemo(() => ({ thickness: { value: 0.2 }, greyscale: { value: 0 } }), []);

  useFrame((_, delta) => {
    const state = anim.current;
    const dimmed = selectedRef.current && selectedRef.current !== point.id;

    state.time = (state.time + delta) % 1;
    state.age += delta;
    state.greyscale = MathUtils.clamp(state.greyscale + (dimmed ? delta : -delta) * GREYSCALE_SPEED, 0, 1);

    if (ring.current) ring.current.uniforms.time.value = easeInOutQuad(state.time);

    stem.current.uniforms.progress.value = MathUtils.inverseLerp(0, STEM_REVEAL_DURATION, state.age);
    stem.current.uniforms.greyscale.value = state.greyscale;

    if (innerHexagon.current) {
      innerHexagon.current.uniforms.greyscale.value = state.greyscale;
      outerHexagon.current.uniforms.greyscale.value = state.greyscale;
    }

    cube.current.scale.setScalar(
      MathUtils.clamp(MathUtils.inverseLerp(STEM_REVEAL_DURATION, STEM_REVEAL_DURATION + 0.5, state.age), 0, 1),
    );
  });

  return (
    <group position={position} quaternion={quaternion}>
      {isSelected && (
        <mesh rotation-x={-Math.PI / 2}>
          <planeGeometry args={[0.15, 0.15]} />
          <shaderMaterial
            ref={ring}
            vertexShader={ringVertexShader}
            fragmentShader={ringFragmentShader}
            uniforms={ringUniforms}
            transparent
            depthWrite={false}
          />
        </mesh>
      )}

      {(type === "sparkling-beacon" || type === "sparkling-tower") && <Sparkles count={meta?.particleCount} />}

      <group
        position-y={STEM_OFFSET}
        onClick={() => onSelect(selectedRef.current === point.id ? undefined : point.id)}
        onPointerEnter={() => (document.body.style.cursor = "pointer")}
        onPointerLeave={() => (document.body.style.cursor = "")}
      >
        {type === "tower" && (
          <group rotation-x={-Math.PI / 2}>
            <mesh position-z={0.012}>
              <planeGeometry args={[0.02, 0.02]} />
              <shaderMaterial
                ref={innerHexagon}
                vertexShader={hexagonVertexShader}
                fragmentShader={hexagonFragmentShader}
                uniforms={innerHexagonUniforms}
                transparent
                depthWrite={false}
              />
            </mesh>
            <mesh>
              <planeGeometry args={[0.04, 0.04]} />
              <shaderMaterial
                ref={outerHexagon}
                vertexShader={hexagonVertexShader}
                fragmentShader={hexagonFragmentShader}
                uniforms={outerHexagonUniforms}
                transparent
                depthWrite={false}
              />
            </mesh>
          </group>
        )}

        <mesh>
          <cylinderGeometry args={[STEM_RADIUS, STEM_RADIUS, STEM_LENGTH, 4, 1, true]} />
          <shaderMaterial
            ref={stem}
            vertexShader={stemVertexShader}
            fragmentShader={stemFragmentShader}
            uniforms={stemUniforms}
            transparent
            depthWrite={false}
          />
        </mesh>

        <mesh ref={cube} position-y={STEM_OFFSET + 0.02}>
          <boxGeometry args={[CUBE_SIZE, CUBE_SIZE, CUBE_SIZE]} />
          <meshStandardMaterial color={isSelected ? "#f2e30c" : "#ffffff"} />
        </mesh>
      </group>
    </group>
  );
}

export default memo(Indicator);
