import { Suspense, useCallback, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { AgXToneMapping } from "three";
import saints from "../../data/saints";
import Camera from "./Camera";
import Stars from "./Stars";
import Earth from "./Earth";
import Constellations from "./Constellations";
import { CAMERA, DEFAULT_STYLES, DEFAULT_THRESHOLDS, screen, sunPosition } from "./utils";

const GL = { toneMapping: AgXToneMapping };

function Globe({ paused, points = saints, connections = [], pointStyles, thresholds = DEFAULT_THRESHOLDS, onSelect }) {
  const [selected, setSelected] = useState();
  const selectedRef = useRef();

  const pointsMap = useMemo(() => Object.fromEntries(points.map((point) => [point.id, point])), [points]);
  const styles = useMemo(() => ({ ...DEFAULT_STYLES, ...pointStyles }), [pointStyles]);

  const select = useCallback(
    (id) => {
      selectedRef.current = id;
      setSelected(id);
      onSelect?.(id);
    },
    [onSelect],
  );

  return (
    <div className="fixed inset-0">
      <Canvas gl={GL} camera={CAMERA} frameloop={paused ? "never" : "always"}>
        <Camera point={pointsMap[selected]} />
        <ambientLight intensity={0.7} />
        <Stars selectedRef={selectedRef} onSelect={select}>
          <directionalLight color="#eeeee7" intensity={14} position={sunPosition} />
          {screen(false, false, true) && <Constellations />}
          <Suspense fallback={null}>
            <Earth
              points={points}
              connections={connections}
              pointsMap={pointsMap}
              styles={styles}
              thresholds={thresholds}
              selected={selected}
              selectedRef={selectedRef}
              onSelect={select}
            />
          </Suspense>
        </Stars>
      </Canvas>
    </div>
  );
}

export default Globe;
