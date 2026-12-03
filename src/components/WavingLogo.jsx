import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

const PENNANT = { mid: 50.8645, w: 12.524, h: 2.8902 };
const POLES = [
  [1.47021, 1],
  [126.27, -1],
];
const STEPS = 16;

const pennant = (pole, dir, time, swing, waves) => {
  const top = [];
  const bottom = [];
  for (let i = 0; i <= STEPS; i++) {
    const u = i / STEPS;
    const x = (pole + dir * u * PENNANT.w).toFixed(3);
    const y = PENNANT.mid + Math.sin(u * waves * Math.PI * 2 - time) * swing * u;
    const half = (PENNANT.h / 2) * (1 - u);
    top.push(`${x} ${(y - half).toFixed(3)}`);
    bottom.unshift(`${x} ${(y + half).toFixed(3)}`);
  }
  return `M${top.join("L")}L${bottom.join("L")}Z`;
};

function WavingLogo({ src, alt = "Logo", className = "", swing = 1.5, waves = 1, speed = 2.5 }) {
  const paths = useRef([]);

  useGSAP(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const draw = (time) =>
      POLES.forEach(([pole, dir], i) => paths.current[i].setAttribute("d", pennant(pole, dir, time * speed, swing, waves)));
    gsap.ticker.add(draw);
    return () => gsap.ticker.remove(draw);
  }, [swing, waves, speed]);

  return (
    <div className={`relative aspect-[127/99] ${className}`}>
      <img src={src} alt={alt} className="absolute inset-0 size-full" />
      <svg viewBox="0 0 127 99" fill="white" aria-hidden="true" className="absolute inset-0 size-full">
        {POLES.map(([pole, dir], i) => (
          <path
            key={pole}
            ref={(el) => {
              paths.current[i] = el;
            }}
            d={pennant(pole, dir, 0, 0, waves)}
          />
        ))}
      </svg>
    </div>
  );
}

export default WavingLogo;
