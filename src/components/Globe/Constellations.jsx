import { useMemo, useRef } from "react";
import gsap from "gsap";
import { CanvasTexture, MathUtils, Matrix4, Quaternion, SRGBColorSpace, Vector3 } from "three";
import constellations from "../../data/constellations";
import { CAMERA } from "./utils";

const DISTANCE = 27;
const RESOLUTION = 4;
const PADDING = 20;
const OPACITY = 0.12;

const cameraPosition = new Vector3(...CAMERA.position);
const forward = cameraPosition.clone().negate().normalize();
const right = forward.clone().cross(new Vector3(0, 1, 0)).normalize();
const up = right.clone().cross(forward);
const center = cameraPosition.clone().addScaledVector(forward, DISTANCE);
const quaternion = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right, up, forward.clone().negate()));
const pxPerUnit = 1024 / (2 * DISTANCE * Math.tan(MathUtils.degToRad(CAMERA.fov / 2)));

const createConstellation = ({ name, stars, lines }) => {
  const xs = stars.map(([x]) => x);
  const ys = stars.map(([, y]) => y);
  const minX = Math.min(...xs) - PADDING;
  const minY = Math.min(...ys) - PADDING;
  const width = Math.max(...xs) + PADDING - minX;
  const height = Math.max(...ys) + PADDING - minY;

  const canvas = document.createElement("canvas");
  canvas.width = width * RESOLUTION;
  canvas.height = height * RESOLUTION;

  const ctx = canvas.getContext("2d");
  ctx.scale(RESOLUTION, RESOLUTION);
  ctx.translate(-minX, -minY);

  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  ctx.lineWidth = 0.75;
  ctx.setLineDash([2, 2]);
  lines.forEach(([a, b]) => {
    ctx.beginPath();
    ctx.moveTo(stars[a][0], stars[a][1]);
    ctx.lineTo(stars[b][0], stars[b][1]);
    ctx.stroke();
  });

  ctx.fillStyle = "#808080";
  [
    [8, "rgba(255, 255, 255, 0.4)"],
    [3, "rgba(255, 255, 255, 0.7)"],
  ].forEach(([blur, color]) => {
    ctx.shadowBlur = blur * RESOLUTION;
    ctx.shadowColor = color;
    stars.forEach(([x, y, r]) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;

  return {
    name,
    texture,
    size: [width / pxPerUnit, height / pxPerUnit],
    position: center
      .clone()
      .addScaledVector(right, (minX + width / 2 - 720) / pxPerUnit)
      .addScaledVector(up, (512 - minY - height / 2) / pxPerUnit),
  };
};

function Constellation({ texture, size, position }) {
  const material = useRef();

  const fade = (opacity) => gsap.to(material.current, { opacity, duration: 0.4, ease: "power2.out", overwrite: true });

  return (
    <mesh position={position} quaternion={quaternion} onPointerEnter={() => fade(1)} onPointerLeave={() => fade(OPACITY)}>
      <planeGeometry args={size} />
      <meshBasicMaterial ref={material} map={texture} opacity={OPACITY} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

function Constellations() {
  const items = useMemo(() => constellations.map(createConstellation), []);

  return items.map((item) => <Constellation key={item.name} {...item} />);
}

export default Constellations;
