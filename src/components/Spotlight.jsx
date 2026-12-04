import { useEffect, useRef } from "react";

function Spotlight() {
  const light = useRef();

  useEffect(() => {
    const move = (e) => {
      light.current.style.setProperty("--x", `${e.clientX}px`);
      light.current.style.setProperty("--y", `${e.clientY}px`);
    };
    window.addEventListener("mousemove", move);
    return () => window.removeEventListener("mousemove", move);
  }, []);

  return (
    <div
      ref={light}
      className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_var(--x,50%)_var(--y,50%),transparent_100px,rgb(0_0_0/0.85)_560px)] pointer-coarse:hidden"
    />
  );
}

export default Spotlight;
