import { useMemo, useRef } from "react";
import { BackSide, Vector2 } from "three";
import vertexShader from "./shaders/stars/vertex-shader.glsl?raw";
import fragmentShader from "./shaders/stars/fragment-shader.glsl?raw";

const STAR_CUBE_SIZE = 30;

function Stars({ selectedRef, onSelect, children }) {
  const pressed = useRef(false);

  const uniforms = useMemo(() => {
    const size = Math.min(Math.max(window.innerWidth, window.innerHeight), 900);
    return { time: { value: 0 }, resolution: { value: new Vector2(size, size) } };
  }, []);

  return (
    <mesh
      onPointerDown={() => (pressed.current = true)}
      onPointerUp={() => (pressed.current = false)}
      onPointerMove={() => {
        if (pressed.current && selectedRef.current) onSelect(undefined);
      }}
    >
      <boxGeometry args={[STAR_CUBE_SIZE, STAR_CUBE_SIZE, STAR_CUBE_SIZE]} />
      <shaderMaterial side={BackSide} vertexShader={vertexShader} fragmentShader={fragmentShader} uniforms={uniforms} />
      {children}
    </mesh>
  );
}

export default Stars;
