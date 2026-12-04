import { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import saints from "../data/saints";

gsap.registerPlugin(useGSAP);

const CELL_W = 308;
const CELL_H = 378;
const MAX_VELOCITY = 60;
const VELOCITY_LERP = 0.16;
const VELOCITY_DECAY = 0.9;
const DRIFT = 40;

const pick = gsap.utils.wrap(saints);
const clamp = gsap.utils.clamp(-MAX_VELOCITY, MAX_VELOCITY);
const lerp = gsap.utils.interpolate;

function Gallery() {
  const container = useRef();
  const layer = useRef();
  const [chunk, setChunk] = useState({ x: 0, y: 0 });

  useGSAP(() => {
    const s = {
      pos: { x: 0, y: 0 },
      velocity: { x: 0, y: 0 },
      target: { x: 0, y: 0 },
      drift: { x: 0, y: 0 },
      mouse: { x: 0, y: 0 },
      chunk: { x: 0, y: 0 },
      last: null,
    };

    const push = (dx, dy) => {
      s.target.x -= dx * 0.1;
      s.target.y -= dy * 0.1;
    };

    const down = (e) => {
      s.last = { x: e.clientX, y: e.clientY };
    };

    const up = () => {
      s.last = null;
    };

    const move = (e) => {
      if (e.pointerType === "mouse") s.mouse = { x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1 };
      if (!s.last) return;
      push(e.clientX - s.last.x, e.clientY - s.last.y);
      s.last = { x: e.clientX, y: e.clientY };
    };

    const wheel = (e) => {
      e.preventDefault();
      push(-e.deltaX, -e.deltaY);
    };

    const tick = () => {
      ["x", "y"].forEach((k) => {
        s.target[k] = clamp(s.target[k]);
        s.velocity[k] = lerp(s.velocity[k], s.target[k], VELOCITY_LERP);
        s.pos[k] += s.velocity[k];
        s.target[k] *= VELOCITY_DECAY;
        if (!s.last) s.drift[k] = lerp(s.drift[k], s.mouse[k] * DRIFT, 0.12);
      });
      gsap.set(layer.current, { x: -(s.pos.x + s.drift.x), y: -(s.pos.y + s.drift.y) });

      const x = Math.round(s.pos.x / CELL_W);
      const y = Math.round(s.pos.y / CELL_H);
      if (x !== s.chunk.x || y !== s.chunk.y) {
        s.chunk = { x, y };
        setChunk(s.chunk);
      }
    };

    const el = container.current;
    el.addEventListener("pointerdown", down);
    el.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    gsap.ticker.add(tick);

    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("wheel", wheel);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      gsap.ticker.remove(tick);
    };
  });

  const cols = Math.ceil(innerWidth / 2 / CELL_W) + 1;
  const rows = Math.ceil(innerHeight / 2 / CELL_H) + 1;
  const cells = [];
  for (let i = chunk.x - cols; i <= chunk.x + cols; i++) {
    for (let j = chunk.y - rows; j <= chunk.y + rows; j++) cells.push([i, j]);
  }

  return (
    <div ref={container} className="fixed inset-0 cursor-grab touch-none overflow-hidden select-none active:cursor-grabbing">
      <div ref={layer} className="absolute top-1/2 left-1/2">
        {cells.map(([i, j]) => {
          const saint = pick(i * 5 + j * 11);
          return (
            <div
              key={`${i},${j}`}
              style={{ left: i * CELL_W - CELL_W / 2, top: j * CELL_H - CELL_H / 2 }}
              className="absolute flex h-[378px] w-[308px] flex-col justify-center [background:linear-gradient(#141414_50%,transparent_0)_right/1px_8px_repeat-y,linear-gradient(to_right,#141414_50%,transparent_0)_bottom/8px_1px_repeat-x] pl-[81px]"
            >
              <img src={saint.picture} alt={saint.name} draggable={false} className="h-[184px] w-[146px] object-cover" />
              <p className="mt-3 font-serif text-[15px] leading-none font-semibold tracking-[-0.02em] whitespace-nowrap text-white">St. {saint.name}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default Gallery;
