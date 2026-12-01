import { useEffect, useRef } from "react";
import { mountGlobe } from "./mountGlobe.svelte.js";
import saints from "../../data/saints";

function Globe() {
  const container = useRef();

  useEffect(() => {
    const globe = mountGlobe(container.current, {
      types: ["saint"],
      points: saints,
    });

    return () => globe.destroy();
  }, []);

  return <div ref={container} className="fixed inset-0" />;
}

export default Globe;
