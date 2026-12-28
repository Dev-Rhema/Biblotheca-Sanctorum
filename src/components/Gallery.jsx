import {
  Suspense,
  memo,
  startTransition,
  use,
  useEffect,
  useRef,
  useState,
} from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import {
  CanvasTexture,
  DoubleSide,
  LinearFilter,
  MathUtils,
  PlaneGeometry,
  TextureLoader,
  Vector3,
} from "three";
import { firstSaints } from "../api";

const CHUNK_SIZE = 110;
const RENDER_DISTANCE = 2;
const CHUNK_FADE_MARGIN = 1;
const MAX_VELOCITY = 3.2;
const DEPTH_FADE_START = 140;
const DEPTH_FADE_END = 260;
const INVIS_THRESHOLD = 0.01;
const KEYBOARD_SPEED = 0.18;
const VELOCITY_LERP = 0.16;
const VELOCITY_DECAY = 0.9;
const INITIAL_CAMERA_Z = 50;

const GEOMETRY = new PlaneGeometry(1, 1);
const BENT_GEOMETRY = new PlaneGeometry(1, 1, 1, 32);
const BEND = { value: 0 };
const bend = (shader) => {
  shader.uniforms.uBend = BEND;
  shader.vertexShader = shader.vertexShader
    .replace("void main() {", "uniform float uBend;\nvoid main() {")
    .replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\ntransformed.x += sin((position.y + 0.5) * PI) * uBend;",
    );
};
const IS_TOUCH = "ontouchstart" in window || navigator.maxTouchPoints > 0;
const { clamp, lerp } = MathUtils;

const KEYS = {
  w: new Vector3(0, 0, -1),
  arrowup: new Vector3(0, 0, -1),
  s: new Vector3(0, 0, 1),
  arrowdown: new Vector3(0, 0, 1),
  a: new Vector3(-1, 0, 0),
  arrowleft: new Vector3(-1, 0, 0),
  d: new Vector3(1, 0, 0),
  arrowright: new Vector3(1, 0, 0),
  e: new Vector3(0, 1, 0),
  q: new Vector3(0, -1, 0),
};

const MAX_DIST = RENDER_DISTANCE + CHUNK_FADE_MARGIN;
const OFFSETS = [];
for (let dx = -MAX_DIST; dx <= MAX_DIST; dx++) {
  for (let dy = -MAX_DIST; dy <= MAX_DIST; dy++) {
    for (let dz = -MAX_DIST; dz <= 0; dz++) OFFSETS.push([dx, dy, dz]);
  }
}

const random = (seed) => {
  const x = Math.sin(seed * 9999) * 10000;
  return x - Math.floor(x);
};

const hash = (text) => {
  let h = 0;
  for (const char of text) h = ((h << 5) - h + char.charCodeAt(0)) | 0;
  return Math.abs(h);
};

const LABEL_WIDTH = 512;
const LABEL_SIZE = 0.062;
const LINE_HEIGHT = 1.2;
const fontReady = document.fonts.load("600 16px 'Bodoni Moda'");
const labels = new Map();

const getLabel = (text, aspect) => {
  const key = `${text}|${aspect}`;
  if (labels.has(key)) return labels.get(key);

  const fontSize = (LABEL_WIDTH * LABEL_SIZE) / aspect;
  const font = `600 ${fontSize}px 'Bodoni Moda', serif`;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  ctx.font = font;
  const lines = text.split(" ").reduce((rows, word) => {
    const line = rows.length ? `${rows.at(-1)} ${word}` : word;
    if (rows.length && ctx.measureText(line).width <= LABEL_WIDTH)
      rows[rows.length - 1] = line;
    else rows.push(word);
    return rows;
  }, []);

  canvas.width = LABEL_WIDTH;
  canvas.height = Math.ceil(lines.length * fontSize * LINE_HEIGHT);
  ctx.font = font;
  ctx.fillStyle = "#ffffff";
  ctx.textBaseline = "top";
  lines.forEach((line, i) => ctx.fillText(line, 0, i * fontSize * LINE_HEIGHT));

  const texture = new CanvasTexture(canvas);
  texture.generateMipmaps = false;
  texture.minFilter = LinearFilter;
  labels.set(key, texture);
  return texture;
};

const freeze = (object) => object.updateMatrix();
const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 1));
const cancelIdle = window.cancelIdleCallback ?? clearTimeout;

const createPlanes = (cx, cy, cz) => {
  const seed = hash(`${cx},${cy},${cz}`);
  return Array.from({ length: 5 }, (_, i) => {
    const r = (n) => random(seed + i * 1000 + n);
    return {
      id: `${cx}-${cy}-${cz}-${i}`,
      position: [
        (cx + r(0)) * CHUNK_SIZE,
        (cy + r(1)) * CHUNK_SIZE,
        (cz + r(2)) * CHUNK_SIZE,
      ],
      size: 12 + r(4) * 8,
      pick: Math.floor(r(5) * 1_000_000),
    };
  });
};

function MediaPlane({ position, size, pick, register, index }) {
  const group = useRef();
  const material = useRef();
  const label = useRef();
  use(fontReady);
  const saints = use(firstSaints);
  const saint = saints[pick % saints.length];
  const texture = useLoader(TextureLoader, saint.picture);
  const aspect = texture.image.width / texture.image.height;
  const width = size * aspect;
  const name = getLabel(`St. ${saint.name}`, aspect);
  const nameHeight = (width * name.image.height) / name.image.width;

  useEffect(
    () =>
      register(index, {
        group: group.current,
        material: material.current,
        label: label.current,
        z: position[2],
      }),
    [register, index, position],
  );

  return (
    <group
      ref={group}
      position={position}
      visible={false}
      matrixAutoUpdate={false}
      onUpdate={freeze}
    >
      <mesh
        scale={[width, size, 1]}
        geometry={BENT_GEOMETRY}
        matrixAutoUpdate={false}
        onUpdate={freeze}
      >
        <meshBasicMaterial
          ref={material}
          map={texture}
          transparent
          opacity={0}
          side={DoubleSide}
          onBeforeCompile={bend}
        />
      </mesh>
      <mesh
        position={[0, -size * 0.54 - nameHeight / 2, 0]}
        scale={[width, nameHeight, 1]}
        geometry={GEOMETRY}
        matrixAutoUpdate={false}
        onUpdate={freeze}
      >
        <meshBasicMaterial
          ref={label}
          map={name}
          transparent
          opacity={0}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

const Chunk = memo(function Chunk({ cx, cy, cz, grid }) {
  const [planes, setPlanes] = useState([]);
  const slots = useRef([]);

  const register = (index, slot) => {
    slots.current[index] = slot;
    return () => {
      slots.current[index] = null;
    };
  };

  useEffect(() => {
    const id = idle(
      () => startTransition(() => setPlanes(createPlanes(cx, cy, cz))),
      { timeout: 100 },
    );
    return () => cancelIdle(id);
  }, [cx, cy, cz]);

  useFrame(() => {
    const cam = grid.current;
    const dist = Math.max(
      Math.abs(cx - cam.cx),
      Math.abs(cy - cam.cy),
      Math.abs(cz - cam.cz),
    );
    const gridFade =
      dist <= RENDER_DISTANCE
        ? 1
        : Math.max(0, 1 - (dist - RENDER_DISTANCE) / CHUNK_FADE_MARGIN);

    for (const slot of slots.current) {
      if (!slot) continue;
      const depth = Math.abs(slot.z - cam.z);
      const depthFade =
        depth <= DEPTH_FADE_START
          ? 1
          : Math.max(
              0,
              1 -
                (depth - DEPTH_FADE_START) /
                  (DEPTH_FADE_END - DEPTH_FADE_START),
            );
      const target = Math.min(gridFade, depthFade * depthFade);
      const { group, material, label } = slot;
      if (target < INVIS_THRESHOLD && label.opacity === 0) continue;

      const opacity =
        target < INVIS_THRESHOLD && label.opacity < INVIS_THRESHOLD
          ? 0
          : lerp(label.opacity, target, 0.18);
      const solid = opacity > 0.99;
      material.opacity = solid ? 1 : opacity;
      material.depthWrite = solid;
      label.opacity = opacity;
      group.visible = opacity > INVIS_THRESHOLD;
    }
  });

  return (
    <Suspense fallback={null}>
      {planes.map(({ id, ...plane }, i) => (
        <MediaPlane key={id} {...plane} register={register} index={i} />
      ))}
    </Suspense>
  );
});

function Controller() {
  const { camera, gl } = useThree();
  const grid = useRef({ cx: 0, cy: 0, cz: 0, z: INITIAL_CAMERA_Z });
  const [center, setCenter] = useState([0, 0, 0]);
  const state = useRef({
    velocity: new Vector3(),
    target: new Vector3(),
    base: new Vector3(0, 0, INITIAL_CAMERA_Z),
    drift: { x: 0, y: 0 },
    mouse: { x: 0, y: 0 },
    last: null,
    scroll: 0,
    touches: [],
    pinch: 0,
    keys: new Set(),
    key: "0,0,0",
    updated: 0,
  });

  useEffect(() => {
    const s = state.current;
    const canvas = gl.domElement;
    const distance = ([a, b]) =>
      b ? Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) : 0;

    const down = (e) => {
      s.last = { x: e.clientX, y: e.clientY };
    };
    const up = () => {
      s.last = null;
    };
    const leave = () => {
      s.mouse = { x: 0, y: 0 };
      s.last = null;
    };
    const move = (e) => {
      s.mouse = {
        x: (e.clientX / innerWidth) * 2 - 1,
        y: -(e.clientY / innerHeight) * 2 + 1,
      };
      if (!s.last) return;
      s.target.x -= (e.clientX - s.last.x) * 0.025;
      s.target.y += (e.clientY - s.last.y) * 0.025;
      s.last = { x: e.clientX, y: e.clientY };
    };
    const wheel = (e) => {
      e.preventDefault();
      s.scroll += e.deltaY * 0.006;
    };
    const touchStart = (e) => {
      e.preventDefault();
      s.touches = [...e.touches];
      s.pinch = distance(s.touches);
    };
    const touchMove = (e) => {
      e.preventDefault();
      const touches = [...e.touches];
      if (touches.length === 1 && s.touches[0]) {
        const dx = touches[0].clientX - s.touches[0].clientX;
        const dy = touches[0].clientY - s.touches[0].clientY;
        s.target.x -= dx * 0.02;
        s.target.y += dy * 0.02;
        s.scroll -= Math.hypot(dx, dy) * 0.006;
      } else if (touches.length === 2 && s.pinch) {
        s.scroll += (s.pinch - distance(touches)) * 0.006;
        s.pinch = distance(touches);
      }
      s.touches = touches;
    };
    const touchEnd = (e) => {
      s.touches = [...e.touches];
      s.pinch = distance(s.touches);
    };
    const keyDown = (e) => s.keys.add(e.key.toLowerCase());
    const keyUp = (e) => s.keys.delete(e.key.toLowerCase());

    const listeners = [
      [canvas, "mousedown", down],
      [window, "mouseup", up],
      [window, "mousemove", move],
      [canvas, "mouseleave", leave],
      [canvas, "wheel", wheel],
      [canvas, "touchstart", touchStart],
      [canvas, "touchmove", touchMove],
      [canvas, "touchend", touchEnd],
      [window, "keydown", keyDown],
      [window, "keyup", keyUp],
    ];
    listeners.forEach(([target, type, fn]) =>
      target.addEventListener(type, fn, { passive: false }),
    );
    return () =>
      listeners.forEach(([target, type, fn]) =>
        target.removeEventListener(type, fn),
      );
  }, [gl]);

  useFrame(() => {
    const s = state.current;
    s.keys.forEach(
      (key) => KEYS[key] && s.target.addScaledVector(KEYS[key], KEYBOARD_SPEED),
    );

    const zooming = Math.abs(s.velocity.z) > 0.05;
    const driftAmount = 8 * clamp(s.base.z / 50, 0.3, 2);
    const driftLerp = zooming ? 0.2 : 0.12;
    if (!s.last) {
      s.drift.x = lerp(
        s.drift.x,
        IS_TOUCH ? 0 : s.mouse.x * driftAmount,
        driftLerp,
      );
      s.drift.y = lerp(
        s.drift.y,
        IS_TOUCH ? 0 : s.mouse.y * driftAmount,
        driftLerp,
      );
    }

    s.target.z += s.scroll;
    s.scroll *= 0.8;
    s.target.clampScalar(-MAX_VELOCITY, MAX_VELOCITY);
    s.velocity.lerp(s.target, VELOCITY_LERP);
    s.base.add(s.velocity);
    camera.position.set(s.base.x + s.drift.x, s.base.y + s.drift.y, s.base.z);
    s.target.multiplyScalar(VELOCITY_DECAY);
    BEND.value = lerp(
      BEND.value,
      clamp(-s.velocity.x * 0.07, -0.22, 0.22),
      0.15,
    );

    const cx = Math.floor(s.base.x / CHUNK_SIZE);
    const cy = Math.floor(s.base.y / CHUNK_SIZE);
    const cz = Math.floor(s.base.z / CHUNK_SIZE);
    Object.assign(grid.current, { cx, cy, cz, z: s.base.z });

    const now = performance.now();
    const throttle = Math.abs(s.velocity.z) > 1 ? 500 : zooming ? 400 : 100;
    const key = `${cx},${cy},${cz}`;
    if (key !== s.key && now - s.updated >= throttle) {
      s.key = key;
      s.updated = now;
      startTransition(() => setCenter([cx, cy, cz]));
    }
  });

  return OFFSETS.map(([dx, dy, dz]) => {
    const [cx, cy, cz] = [center[0] + dx, center[1] + dy, center[2] + dz];
    return (
      <Chunk key={`${cx},${cy},${cz}`} cx={cx} cy={cy} cz={cz} grid={grid} />
    );
  });
}

function Gallery() {
  return (
    <div className="fixed inset-0 cursor-grab touch-none active:cursor-grabbing">
      <Canvas
        camera={{
          position: [0, 0, INITIAL_CAMERA_Z],
          fov: 60,
          near: 1,
          far: 500,
        }}
        scene={{ matrixAutoUpdate: false }}
        dpr={Math.min(devicePixelRatio, 2)}
        flat
        gl={{ antialias: false, powerPreference: "high-performance" }}
      >
        <color attach="background" args={["#000000"]} />
        <fog attach="fog" args={["#000000", 120, 320]} />
        <Controller />
      </Canvas>
    </div>
  );
}

export default Gallery;
