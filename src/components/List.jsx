import { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import saints from "../data/saints";

gsap.registerPlugin(useGSAP, ScrollToPlugin);

const LETTERS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
const TRAVEL = 321;
const wrap = gsap.utils.wrap(-13, 13);
const clamp = gsap.utils.clamp(-1, 1);

const sections = Object.entries(
  Object.groupBy(
    saints.toSorted((a, b) => a.name.localeCompare(b.name)),
    (saint) => saint.name.normalize("NFD")[0],
  ),
);

function List() {
  const [active, setActive] = useState(sections[0][0]);
  const scroller = useRef();
  const thumb = useRef();
  const blocks = useRef([]);
  const letters = useRef([]);
  const pos = useRef({ v: LETTERS.indexOf(active) });

  const top = (i) => blocks.current[i].offsetTop - blocks.current[0].offsetTop;

  const update = () => {
    const { scrollTop, scrollHeight, clientHeight } = scroller.current;
    gsap.set(thumb.current, { y: (scrollTop / (scrollHeight - clientHeight)) * TRAVEL });
    setActive(sections.findLast((_, i) => top(i) <= scrollTop + 120)[0]);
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

  return (
    <>
      <div
        ref={scroller}
        onScroll={update}
        className="fixed inset-0 overflow-y-auto px-10 pt-[113px] pr-[104px] pb-[140px] text-white [scrollbar-width:none] mask-[linear-gradient(transparent_80px,black_100px,black_calc(100%-110px),transparent_calc(100%-90px))] max-md:px-6 max-md:pt-[150px] max-md:pr-20 max-md:mask-[linear-gradient(transparent_116px,black_136px,black_calc(100%-110px),transparent_calc(100%-90px))] md:max-xl:px-8 md:max-xl:pt-[90px] md:max-xl:pr-24"
      >
        {sections.map(([letter, group], i) => (
          <section
            key={letter}
            ref={(el) => {
              blocks.current[i] = el;
            }}
            className="mt-16 first:mt-0"
          >
            <h2 className="font-serif text-[46px] leading-none max-md:text-4xl">
              {letter}
            </h2>
            <ul className="mt-6 columns-2 gap-10 max-md:columns-1">
              {group.map((saint) => (
                <li
                  key={saint.id}
                  className="flex h-[60px] break-inside-avoid items-center gap-4 border-b border-[#1d1d1d] max-md:h-[52px] max-md:gap-3"
                >
                  <img
                    src={saint.picture}
                    alt=""
                    className="h-7 w-[30px] shrink-0 object-cover object-top"
                  />
                  <span className="flex-1 truncate text-2xl leading-[1.2] max-md:text-lg md:max-xl:text-xl">
                    Saint {saint.name}
                  </span>
                  {saint.isMartyr && (
                    <span className="flex shrink-0 items-center gap-1 text-base text-[#4f4f4f] max-md:text-sm">
                      <img src="/assets/martyr.svg" alt="" className="size-[18px]" />
                      <span className="max-md:hidden">Martyr</span>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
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
        <div ref={thumb} className="h-[203px] w-full rounded-full bg-[#1f1f1f]" />
      </div>
    </>
  );
}

export default List;
