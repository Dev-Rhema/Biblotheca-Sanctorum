import { useMemo, useRef } from "react";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import {
  AdditiveBlending,
  Color,
  Mesh,
  MeshStandardMaterial,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  TextureLoader,
  WebGLRenderTarget,
} from "three";
import Indicator from "./Indicator";
import ConnectingLine from "./ConnectingLine";
import FloatingParticles from "./FloatingParticles";
import { planetRadius, responsive, sunPosition, textureSize } from "./utils";
import mapVertexShader from "./shaders/world-map/vertex-shader.glsl?raw";
import mapFragmentShader from "./shaders/world-map/fragment-shader.glsl?raw";
import roughnessVertexShader from "./shaders/world-roughness/vertex-shader.glsl?raw";
import roughnessFragmentShader from "./shaders/world-roughness/fragment-shader.glsl?raw";
import glowVertexShader from "./shaders/world-glow/vertex-shader.glsl?raw";
import glowFragmentShader from "./shaders/world-glow/fragment-shader.glsl?raw";
import fresnelVertexShader from "./shaders/world-fresnel/vertex-shader.glsl?raw";
import fresnelFragmentShader from "./shaders/world-fresnel/fragment-shader.glsl?raw";

const bakeTexture = (gl, vertexShader, fragmentShader, earthSpecularMap) => {
  const size = textureSize();
  const target = new WebGLRenderTarget(size, size / 2);
  const scene = new Scene();
  const mesh = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({ vertexShader, fragmentShader, uniforms: { earthSpecularMap: { value: earthSpecularMap } } }),
  );

  scene.add(mesh);
  gl.setRenderTarget(target);
  gl.render(scene, new OrthographicCamera(-1, 1, 1, -1, 0, 1));
  gl.setRenderTarget(null);
  mesh.geometry.dispose();
  mesh.material.dispose();

  return target.texture;
};

const createGlowUniforms = () => ({
  color: { value: new Color(0x000000) },
  fresnelColor: { value: new Color(0xffffff) },
  fresnelPower: { value: 0.7 },
  fresnelScale: { value: 0.7 },
  revealOpacity: { value: 0 },
});

function Earth({ points, connections, pointsMap, styles, thresholds, selected, selectedRef, onSelect }) {
  const globe = useRef();
  const world = useRef();
  const glow = useRef();
  const orb = useRef();
  const fresnel = useRef();
  const reveal = useRef(0);

  const gl = useThree((state) => state.gl);
  const earthSpecularMap = useLoader(TextureLoader, "/assets/earth/earth-specular-map.png");

  const worldMaterial = useMemo(
    () =>
      new MeshStandardMaterial({
        transparent: true,
        map: bakeTexture(gl, mapVertexShader, mapFragmentShader, earthSpecularMap),
        bumpMap: bakeTexture(gl, roughnessVertexShader, roughnessFragmentShader, earthSpecularMap),
        bumpScale: 2,
      }),
    [gl, earthSpecularMap],
  );
  const glowUniforms = useMemo(() => createGlowUniforms(), []);
  const orbUniforms = useMemo(() => createGlowUniforms(), []);
  const fresnelUniforms = useMemo(
    () => ({
      fresnelPower: { value: 1.3 },
      fresnelScale: { value: 1.2 },
      directionalLight: { value: sunPosition.clone() },
      revealOpacity: { value: 0 },
    }),
    [],
  );
  const outerOrbPadding = useMemo(() => responsive(0.2, 0.3), []);

  useFrame((_, delta) => {
    reveal.current = Math.min(reveal.current + delta * 1.5, 1);

    world.current.material.opacity = reveal.current;
    glow.current.uniforms.revealOpacity.value = reveal.current;
    orb.current.uniforms.revealOpacity.value = reveal.current;
    fresnel.current.uniforms.revealOpacity.value = reveal.current;

    if (!selectedRef.current) globe.current.rotation.y += 0.09 * delta;
  });

  return (
    <>
      <group ref={globe} name="globe">
        <mesh ref={world} material={worldMaterial}>
          <sphereGeometry args={[planetRadius, 28, 28]} />
        </mesh>

        <mesh>
          <icosahedronGeometry args={[planetRadius + 0.002, 14]} />
          <shaderMaterial
            ref={glow}
            vertexShader={glowVertexShader}
            fragmentShader={glowFragmentShader}
            uniforms={glowUniforms}
            transparent
          />
        </mesh>

        <mesh>
          <icosahedronGeometry args={[planetRadius + outerOrbPadding, 10]} />
          <shaderMaterial
            ref={orb}
            vertexShader={glowVertexShader}
            fragmentShader={glowFragmentShader}
            uniforms={orbUniforms}
            transparent
            depthWrite={false}
          />
        </mesh>

        {points.map((point, index) => (
          <Indicator
            key={point.id}
            point={point}
            styles={styles}
            thresholds={thresholds}
            delay={index * 0.01}
            isSelected={selected === point.id}
            selectedRef={selectedRef}
            onSelect={onSelect}
          />
        ))}

        {connections.map((connection) => (
          <ConnectingLine key={connection.id} from={pointsMap[connection.from]} to={pointsMap[connection.to]} />
        ))}
      </group>

      <mesh renderOrder={1}>
        <icosahedronGeometry args={[planetRadius + 0.012, 14]} />
        <shaderMaterial
          ref={fresnel}
          vertexShader={fresnelVertexShader}
          fragmentShader={fresnelFragmentShader}
          uniforms={fresnelUniforms}
          blending={AdditiveBlending}
          transparent
        />
      </mesh>

      <FloatingParticles />
    </>
  );
}

export default Earth;
