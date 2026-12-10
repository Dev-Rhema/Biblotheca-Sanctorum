import { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

function Visualizer() {
  const [playing, setPlaying] = useState(false);
  const audio = useRef();
  const path = useRef();
  const wave = useRef({ amp: 0, phase: 0 });

  useGSAP(() => {
    const tick = (time, delta) => {
      const w = wave.current;
      w.phase += (delta / 1000) * ((Math.PI * 2) / 0.55);
      let d = "";
      for (let x = 2; x <= 22; x++) {
        const y = 6 - w.amp * Math.cos(((x - 2) / 20) * Math.PI * 2 + w.phase);
        d += `${x === 2 ? "M" : "L"}${x} ${y.toFixed(2)}`;
      }
      path.current.setAttribute("d", d);
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  });

  useGSAP(() => {
    gsap.to(wave.current, { amp: playing ? 3.5 : 0, duration: 0.6, ease: "power2.out" });
  }, [playing]);

  return (
    <button
      onClick={() => (audio.current.paused ? audio.current.play() : audio.current.pause())}
      className="flex size-8 cursor-pointer max-md:size-5 md:max-xl:size-[26px] items-center justify-center justify-self-end rounded-full bg-[#1a1a1a]"
    >
      <svg viewBox="0 0 24 12" className="w-6 max-md:w-[15px] md:max-xl:w-5">
        <path ref={path} fill="none" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <audio
        ref={audio}
        src="/Agnus Dei (CHANT The Best Of Gregorian Chant Version) - WordHarmonic.mp3#t=2"
        loop
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
    </button>
  );
}

export default Visualizer;
