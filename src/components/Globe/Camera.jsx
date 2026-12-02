import { useEffect, useRef } from "react";
import { extend, useFrame, useThree } from "@react-three/fiber";
import { MathUtils, Quaternion, Vector3 } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { easeOutCubic, latLonToVector } from "./utils";

extend({ OrbitControls });

const VELOCITY = 15;
const FOCUSED_DISTANCE = 10;
const CENTER = new Vector3();

const angleBetween = (a, b) => Math.acos(MathUtils.clamp(a.clone().normalize().dot(b.clone().normalize()), -1, 1));

const slerpWithEasing = (start, end, elapsed) => {
  const startNorm = start.clone().normalize();
  const endNorm = end.clone().normalize();
  const angle = angleBetween(start, end);
  const velocity = VELOCITY * (1 + angle / Math.PI);
  const eased = easeOutCubic(Math.min(elapsed / (angle / ((velocity * Math.PI) / 180)), 1));

  if (angle < 0.001) return start.clone().lerp(end, eased);

  const sin = Math.sin(angle);

  return startNorm
    .multiplyScalar(Math.sin(angle * (1 - eased)) / sin)
    .add(endNorm.multiplyScalar(Math.sin(angle * eased) / sin))
    .normalize()
    .multiplyScalar(MathUtils.lerp(start.length(), FOCUSED_DISTANCE, eased));
};

function Camera({ point }) {
  const camera = useThree((state) => state.camera);
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const controls = useRef();
  const flight = useRef();

  useEffect(() => {
    if (!point) return;

    const start = camera.position.clone();
    const rotation = new Quaternion().setFromEuler(scene.getObjectByName("globe").rotation);
    const end = latLonToVector(point.coords.lat, point.coords.lon, start.length()).applyQuaternion(rotation);

    flight.current = { start, end, startTime: performance.now() / 1000 };
  }, [point, camera, scene]);

  useFrame(() => {
    if (flight.current) {
      const { start, end, startTime } = flight.current;
      const elapsed = performance.now() / 1000 - startTime;
      const progress = Math.min(elapsed / (angleBetween(start, end) / ((VELOCITY * Math.PI) / 180)), 1);

      camera.position.copy(slerpWithEasing(start, end, elapsed));
      camera.lookAt(CENTER);

      if (progress >= 1) flight.current = null;
    }

    controls.current.update();
  });

  return <orbitControls ref={controls} args={[camera, gl.domElement]} enableDamping minDistance={9} maxDistance={15} />;
}

export default Camera;
