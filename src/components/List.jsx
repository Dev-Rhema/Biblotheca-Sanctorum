import {
  useDeferredValue,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { useSaints, useSearch } from "../api";
import flag from "./ListFlag.svg";

gsap.registerPlugin(useGSAP, ScrollToPlugin);

const LETTERS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
const TRAVEL = 321;
const wrap = gsap.utils.wrap(-13, 13);
const clamp = gsap.utils.clamp(-1, 1);
const FOLDS = [
  "absolute inset-0 origin-bottom -translate-y-full -rotate-x-120",
  "",
  "absolute inset-0 origin-top translate-y-full rotate-x-120",
];
const SHIFTS = ["translate-y-full", "", "-translate-y-full"];
const POINTS = Array.from({ length: 39 }, (_, i) => 1 + i * 2);
const lift = (x, t) => ((x - 1) / 76.5) * 3 * Math.sin(x * 0.09 - t * 4);
const pennant = (t) => {
  const edge = (y) => (x) => `${x},${y + lift(x, t)}`;
  return `M${POINTS.map(edge(12)).join("L")}L${edge(12)(77.5)}L${edge(29.5)(65.5)}L${edge(45)(77.5)}L${POINTS.toReversed().map(edge(45)).join("L")}Z`;
};

function Flag({ letter }) {
  return (
    <h2 aria-label={letter} className="relative h-[88px] w-[78px]">
      <img
        src={flag}
        alt=""
        className="absolute inset-0 [clip-path:inset(0_74px_0_0)]"
      />
      <svg viewBox="0 0 78 88" className="absolute inset-0 size-full">
        <path className="pennant" d={pennant(0)} fill="white" />
      </svg>
      <span
        aria-hidden
        className="letter absolute top-3 left-px flex h-[33px] items-center pl-[11px] font-serif text-[22px] leading-none text-black"
      >
        {letter}
      </span>
    </h2>
  );
}

const byLetter = (saints) =>
  Object.entries(
    Object.groupBy(
      saints.toSorted((a, b) => a.name.localeCompare(b.name)),
      (saint) => saint.name.normalize("NFD")[0].replace("Æ", "A"),
    ),
  );

function List({ query, onOpen }) {
  const search = useDeferredValue(query);
  const loaded = useSaints().length > 0;
  const saints = useSearch(search);
  if (!saints.length)
    return (
      <p className="fixed inset-0 flex items-center justify-center font-mono text-sm text-white/50">
        {loaded ? "No saints found" : "Loading saints…"}
      </p>
    );
  return <Sections key={search} saints={saints} onOpen={onOpen} />;
}

function Sections({ saints, onOpen }) {
  const sections = useMemo(() => byLetter(saints), [saints]);
  const [active, setActive] = useState(sections[0][0]);
  const scroller = useRef();
  const thumb = useRef();
  const blocks = useRef([]);
  const letters = useRef([]);
  const pos = useRef({ v: LETTERS.indexOf(active) });
  const spacer = useRef();
  const panel = useRef();
  const contents = useRef([]);
  const follow = useRef();

  useLayoutEffect(() => {
    const size = () =>
      gsap.set(spacer.current, {
        height:
          contents.current[1].offsetHeight -
          panel.current.offsetHeight +
          scroller.current.clientHeight,
      });
    const observer = new ResizeObserver(size);
    observer.observe(contents.current[1]);
    observer.observe(panel.current);
    return () => observer.disconnect();
  }, []);

  useGSAP(() => {
    const pennants = gsap.utils.toArray(".pennant", panel.current);
    const letters = gsap.utils.toArray(".letter", panel.current);
    const tick = (time) => {
      const d = pennant(time);
      pennants.forEach((path) => path.setAttribute("d", d));
      gsap.set(letters, { y: lift(20, time) });
    };
    gsap.ticker.add(tick);
    follow.current = gsap.quickTo(contents.current, "y", {
      duration: 0.8,
      ease: "power3",
    });
    return () => gsap.ticker.remove(tick);
  }, []);

  const top = (i) => blocks.current[i].offsetTop - blocks.current[0].offsetTop;

  const update = () => {
    const { scrollTop, scrollHeight, clientHeight } = scroller.current;
    follow.current(-scrollTop);
    gsap.set(thumb.current, {
      y: (scrollTop / (scrollHeight - clientHeight)) * TRAVEL,
    });
    setActive(sections.findLast((_, i) => top(i) <= scrollTop + 40)[0]);
  };

  const render = () =>
    letters.current.forEach((el, i) => {
      const d = wrap(i - pos.current.v);
      const far = Math.abs(d);
      gsap.set(el, {
        y: d * 26 + clamp(d) * 8,
        opacity: far < 1 ? 1 - far * 0.7 : 0.3,
        filter: `blur(${Math.max(0, far - 2) * 1.5}px)`,
      });
    });

  useGSAP(() => {
    render();
    gsap.to(pos.current, {
      v: pos.current.v + wrap(LETTERS.indexOf(active) - pos.current.v),
      duration: 0.5,
      ease: "power3.out",
      onUpdate: render,
      overwrite: true,
    });
  }, [active]);

  const jump = (letter) => {
    const index = sections.findIndex(([key]) => key >= letter);
    gsap.to(scroller.current, {
      scrollTo: top(index < 0 ? sections.length - 1 : index),
      duration: 0.8,
      ease: "power3.inOut",
    });
  };

  const rowAt = (e) => {
    const inside = (el) => {
      const r = el.getBoundingClientRect();
      return (
        e.clientX >= r.left &&
        e.clientX <= r.right &&
        e.clientY >= r.top &&
        e.clientY <= r.bottom
      );
    };
    if (!inside(panel.current)) return;
    return [...contents.current[1].querySelectorAll("li")].find(inside);
  };

  return (
    <>
      <div
        ref={scroller}
        onScroll={update}
        onClick={(e) => {
          const row = rowAt(e);
          if (row) onOpen(Number(row.dataset.id));
        }}
        onMouseMove={(e) => {
          e.currentTarget.style.cursor = rowAt(e) ? "pointer" : "";
        }}
        className="fixed inset-0 overflow-y-auto [scrollbar-width:none]"
      >
        <div ref={spacer} />
      </div>
      <div className="pointer-events-none fixed inset-0 flex items-center justify-center text-white">
        <div className="relative perspective-[400px] transform-3d">
          {FOLDS.map((fold, f) => (
            <div
              key={f}
              ref={f === 1 ? panel : undefined}
              aria-hidden={f !== 1}
              className={`h-[80vh] w-screen overflow-hidden ${fold}`}
            >
              <div className={`h-full ${SHIFTS[f]}`}>
                <div
                  ref={(el) => {
                    contents.current[f] = el;
                  }}
                  className="px-10 pr-[104px] max-md:px-6 max-md:pr-20 md:max-xl:px-8 md:max-xl:pr-24"
                >
                  {sections.map(([letter, group], i) => (
                    <section
                      key={letter}
                      ref={(el) => {
                        if (f === 1) blocks.current[i] = el;
                      }}
                      className="pt-16 first:pt-0"
                    >
                      <Flag letter={letter} />
                      <ul className="mt-6 columns-2 gap-10 max-md:columns-1">
                        {group.map((saint) => (
                          <li
                            key={saint.id}
                            data-id={saint.id}
                            className="flex h-[60px] break-inside-avoid items-center gap-4 border-b border-[#1d1d1d] max-md:h-[52px] max-md:gap-3"
                          >
                            <img
                              src={saint.picture}
                              alt=""
                              loading="lazy"
                              className="h-7 w-[30px] shrink-0 object-cover object-top"
                            />
                            <span className="flex-1 truncate text-2xl leading-[1.2] max-md:text-lg md:max-xl:text-xl">
                              Saint {saint.name}
                            </span>
                            {saint.martyred && (
                              <span className="flex shrink-0 items-center gap-1 text-base text-[#4f4f4f] max-md:text-sm">
                                <img
                                  src="/assets/martyr.svg"
                                  alt=""
                                  className="size-[18px]"
                                />
                                <span className="max-md:hidden">Martyr</span>
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="fixed top-1/2 right-10 h-[296px] w-10 -translate-y-1/2 rounded-full bg-[#1d1d1d] shadow-[inset_0_1px_2px_rgba(255,255,255,0.2),inset_0_-1px_2px_rgba(0,0,0,0.3)] max-md:right-6 md:max-xl:right-8">
        <div className="absolute top-1/2 left-1/2 size-[26px] -translate-1/2 rounded-full bg-[#030303]" />
        <div className="absolute inset-0 overflow-clip rounded-full mask-[linear-gradient(transparent,black_30%,black_70%,transparent)]">
          {LETTERS.map((letter, i) => (
            <button
              key={letter}
              ref={(el) => {
                letters.current[i] = el;
              }}
              onClick={() => jump(letter)}
              className="absolute inset-x-0 top-1/2 -mt-[13px] h-[26px] cursor-pointer text-sm leading-[26px] text-white"
            >
              {letter}
            </button>
          ))}
        </div>
      </div>
      <div className="fixed top-1/2 right-4 h-[524px] w-[3px] -translate-y-1/2 max-md:hidden">
        <div
          ref={thumb}
          className="h-[203px] w-full rounded-full bg-[#1f1f1f]"
        />
      </div>
    </>
  );
}

export default List;
