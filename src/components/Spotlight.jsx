import { useEffect, useRef } from "react";

function Spotlight() {
  const light = useRef();

  useEffect(() => {
    const move = (e) => {
      light.current.style.setProperty("--x", `${e.clientX}px`);
      light.current.style.setProperty("--y", `${e.clientY}px`);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden pointer-coarse:hidden">
      <div
        ref={light}
        className="absolute top-0 left-0 size-[200vmax] -translate-1/2 bg-[radial-gradient(circle,transparent_100px,rgb(0_0_0/0.85)_560px)] will-change-transform [transform:translate3d(var(--x,50vw),var(--y,50vh),0)]"
      />
    </div>
  );
}

export default Spotlight;
