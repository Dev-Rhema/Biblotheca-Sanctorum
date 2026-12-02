import constellations from "../data/constellations";

function Constellations() {
  return (
    <svg
      viewBox="0 0 1440 1024"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none fixed inset-0 size-full"
    >
      {constellations.map(({ name, stars, lines }) => (
        <g key={name}>
          {lines.map(([a, b]) => (
            <line
              key={`${a}-${b}`}
              x1={stars[a][0]}
              y1={stars[a][1]}
              x2={stars[b][0]}
              y2={stars[b][1]}
              stroke="white"
              strokeOpacity="0.08"
              strokeWidth="0.75"
              strokeDasharray="2 2"
            />
          ))}
          <g className="[filter:drop-shadow(0_0_3px_rgba(255,255,255,0.7))_drop-shadow(0_0_8px_rgba(255,255,255,0.4))]">
            {stars.map(([x, y, r]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#808080" />
            ))}
          </g>
        </g>
      ))}
    </svg>
  );
}

export default Constellations;
