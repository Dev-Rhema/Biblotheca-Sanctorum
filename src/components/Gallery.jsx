import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { CanvasTexture, DoubleSide, MathUtils, PlaneGeometry, TextureLoader, Vector3 } from "three";
import saints from "../data/saints";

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
const IS_TOUCH = "ontouchstart" in window || navigator.maxTouchPoints > 0;
const { clamp, lerp } = MathUtils;

const KEYS = {
  w: [0, 0, -1],
  arrowup: [0, 0, -1],
  s: [0, 0, 1],
  arrowdown: [0, 0, 1],
  a: [-1, 0, 0],
  arrowleft: [-1, 0, 0],
  d: [1, 0, 0],
  arrowright: [1, 0, 0],
  e: [0, 1, 0],
  q: [0, -1, 0],
};

const MAX_DIST = RENDER_DISTANCE + CHUNK_FADE_MARGIN;
const OFFSETS = [];
for (let dx = -MAX_DIST; dx <= MAX_DIST; dx++) {
  for (let dy = -MAX_DIST; dy <= MAX_DIST; dy++) {
    for (let dz = -MAX_DIST; dz <= MAX_DIST; dz++) OFFSETS.push([dx, dy, dz]);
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

const LABEL_FONT = "600 72px 'Bodoni Moda', serif";
const labels = new Map();

const getLabel = (text) => {
  if (labels.has(text)) return labels.get(text);
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 128;
  const texture = new CanvasTexture(canvas);
  const draw = () => {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = LABEL_FONT;
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, canvas.width / 2, canvas.height / 2, canvas.width);
    texture.needsUpdate = true;
  };
  draw();
  document.fonts.load(LABEL_FONT).then(draw);
  labels.set(text, texture);
  return texture;
};

const createPlanes = (cx, cy, cz) => {
  const seed = hash(`${cx},${cy},${cz}`);
  return Array.from({ length: 5 }, (_, i) => {
    const r = (n) => random(seed + i * 1000 + n);
    return {
      id: `${cx}-${cy}-${cz}-${i}`,
      position: [(cx + r(0)) * CHUNK_SIZE, (cy + r(1)) * CHUNK_SIZE, (cz + r(2)) * CHUNK_SIZE],
      size: 12 + r(4) * 8,
      saint: saints[Math.floor(r(5) * 1_000_000) % saints.length],
    };
  });
};

function MediaPlane({ position, size, saint, chunk, grid }) {
  const group = useRef();
  const material = useRef();
  const label = useRef();
  const opacity = useRef(0);
  const texture = useLoader(TextureLoader, saint.picture);
  const width = (size * texture.image.width) / texture.image.height;
  const labelHeight = size * 0.11;

  useFrame(() => {
    const cam = grid.current;
    const dist = Math.max(Math.abs(chunk[0] - cam.cx), Math.abs(chunk[1] - cam.cy), Math.abs(chunk[2] - cam.cz));
    const depth = Math.abs(position[2] - cam.z);
    const gridFade = dist <= RENDER_DISTANCE ? 1 : Math.max(0, 1 - (dist - RENDER_DISTANCE) / CHUNK_FADE_MARGIN);
    const depthFade = depth <= DEPTH_FADE_START ? 1 : Math.max(0, 1 - (depth - DEPTH_FADE_START) / (DEPTH_FADE_END - DEPTH_FADE_START));
    const target = Math.min(gridFade, depthFade * depthFade);

    opacity.current = target < INVIS_THRESHOLD && opacity.current < INVIS_THRESHOLD ? 0 : lerp(opacity.current, target, 0.18);
    const solid = opacity.current > 0.99;
    material.current.opacity = solid ? 1 : opacity.current;
    material.current.depthWrite = solid;
    label.current.opacity = opacity.current;
    group.current.visible = opacity.current > INVIS_THRESHOLD;
  });

  return (
    <group ref={group} position={position} visible={false}>
      <mesh scale={[width, size, 1]} geometry={GEOMETRY}>
        <meshBasicMaterial ref={material} map={texture} transparent opacity={0} side={DoubleSide} />
      </mesh>
      <mesh
        position={[0, -size / 2 - labelHeight * 0.7, 0]}
        scale={[labelHeight * 8, labelHeight, 1]}
        geometry={GEOMETRY}
      >
        <meshBasicMaterial ref={label} map={getLabel(`St. ${saint.name}`)} transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

function Chunk({ cx, cy, cz, grid }) {
  const planes = useMemo(() => createPlanes(cx, cy, cz), [cx, cy, cz]);

  return (
    <Suspense fallback={null}>
      {planes.map(({ id, ...plane }) => (
        <MediaPlane key={id} {...plane} chunk={[cx, cy, cz]} grid={grid} />
      ))}
    </Suspense>
  );
}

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
    const distance = ([a, b]) => (b ? Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) : 0);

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
      s.mouse = { x: (e.clientX / innerWidth) * 2 - 1, y: -(e.clientY / innerHeight) * 2 + 1 };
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
        s.target.x -= (touches[0].clientX - s.touches[0].clientX) * 0.02;
        s.target.y += (touches[0].clientY - s.touches[0].clientY) * 0.02;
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
    listeners.forEach(([target, type, fn]) => target.addEventListener(type, fn, { passive: false }));
    return () => listeners.forEach(([target, type, fn]) => target.removeEventListener(type, fn));
  }, [gl]);

  useFrame(() => {
    const s = state.current;
    s.keys.forEach((key) => KEYS[key] && s.target.addScaledVector(new Vector3(...KEYS[key]), KEYBOARD_SPEED));

    const zooming = Math.abs(s.velocity.z) > 0.05;
    const driftAmount = 8 * clamp(s.base.z / 50, 0.3, 2);
    const driftLerp = zooming ? 0.2 : 0.12;
    if (!s.last) {
      s.drift.x = lerp(s.drift.x, IS_TOUCH ? 0 : s.mouse.x * driftAmount, driftLerp);
      s.drift.y = lerp(s.drift.y, IS_TOUCH ? 0 : s.mouse.y * driftAmount, driftLerp);
    }

    s.target.z += s.scroll;
    s.scroll *= 0.8;
    s.target.clampScalar(-MAX_VELOCITY, MAX_VELOCITY);
    s.velocity.lerp(s.target, VELOCITY_LERP);
    s.base.add(s.velocity);
    camera.position.set(s.base.x + s.drift.x, s.base.y + s.drift.y, s.base.z);
    s.target.multiplyScalar(VELOCITY_DECAY);

    const cx = Math.floor(s.base.x / CHUNK_SIZE);
    const cy = Math.floor(s.base.y / CHUNK_SIZE);
    const cz = Math.floor(s.base.z / CHUNK_SIZE);
    grid.current = { cx, cy, cz, z: s.base.z };

    const now = performance.now();
    const throttle = Math.abs(s.velocity.z) > 1 ? 500 : zooming ? 400 : 100;
    const key = `${cx},${cy},${cz}`;
    if (key !== s.key && now - s.updated >= throttle) {
      s.key = key;
      s.updated = now;
      setCenter([cx, cy, cz]);
    }
  });

  return OFFSETS.map(([dx, dy, dz]) => {
    const [cx, cy, cz] = [center[0] + dx, center[1] + dy, center[2] + dz];
    return <Chunk key={`${cx},${cy},${cz}`} cx={cx} cy={cy} cz={cz} grid={grid} />;
  });
}

function Gallery() {
  return (
    <div className="fixed inset-0 cursor-grab touch-none active:cursor-grabbing">
      <Canvas
        camera={{ position: [0, 0, INITIAL_CAMERA_Z], fov: 60, near: 1, far: 500 }}
        dpr={Math.min(devicePixelRatio, IS_TOUCH ? 1.25 : 1.5)}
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
