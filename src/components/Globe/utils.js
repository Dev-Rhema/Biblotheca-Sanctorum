import { Vector3 } from "three";

export const responsive = (base, sm) => (window.innerWidth >= 500 ? sm : base);

export const screen = (mobile, tablet, desktop) =>
  window.innerWidth < 768 ? mobile : window.innerWidth < 1280 ? tablet : desktop;

export const planetRadius = responsive(0.7, 1);

export const sunPosition = new Vector3(-5, 8, -12);

export const CAMERA = { fov: screen(17.45, 19, 15), far: 2000, position: [13.675044592268783, 2.510300430176524, 2.370115089691584] };

export const easeOutQuad = (t) => t * (2 - t);

export const easeInOutQuad = (t) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t);

export const easeOutCubic = (t) => --t * t * t + 1;

export const latLonToVector = (lat, lon, radius = planetRadius) => {
  const latRad = lat * (Math.PI / 180);
  const lonRad = -lon * (Math.PI / 180);

  return new Vector3(
    radius * Math.cos(latRad) * Math.cos(lonRad),
    radius * Math.sin(latRad),
    radius * Math.cos(latRad) * Math.sin(lonRad),
  );
};

export const textureSize = () => {
  const size = Math.round(Math.max(window.innerWidth, window.innerHeight) * window.devicePixelRatio);
  return size % 2 === 0 ? size : size + 1;
};

export const DEFAULT_STYLES = { sm: "beacon", md: "tower", lg: "sparkling-beacon" };

export const DEFAULT_THRESHOLDS = { sm: 0.3, md: 0.6, lg: 0.9 };

const forType = (value, point) => (typeof value === "object" ? value[point.type] : value);

export const getIndicatorType = (point, styles, thresholds) => {
  const sorted = Object.entries(thresholds).sort((a, b) => forType(a[1], point) - forType(b[1], point));
  const reached = sorted.filter(([, value]) => forType(value, point) <= point.intensity);
  const [size] = reached.length ? reached[reached.length - 1] : sorted[0];
  const style = forType(styles[size], point);

  return typeof style === "object" ? style : { type: style };
};
