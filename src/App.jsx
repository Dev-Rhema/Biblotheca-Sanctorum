import { Suspense, useRef, useState } from "react";
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import Header from "./components/Header";
import Menu from "./components/Menu";
import List from "./components/List";
import Spotlight from "./components/Spotlight";
import Gallery from "./components/Gallery";
import Globe from "./components/Globe/Globe";
import SaintDetail from "./components/SaintDetail";
import { getSaint } from "./api";

gsap.registerPlugin(CustomEase);

const BARS = 8;
const WIPE = {
  duration: 0.55,
  ease: CustomEase.create("wipe", "0.85,0,0.15,1"),
  stagger: 0.04,
};

function App() {
  const [view, setView] = useState(0);
  const [tab, setTab] = useState(0);
  const [query, setQuery] = useState("");
  const [saint, setSaint] = useState(null);
  const bars = useRef([]);
  const wipe = useRef();

  const transition = (change, forward) => {
    if (wipe.current?.isActive()) return;
    const [from, to] = forward ? ["left", "right"] : ["right", "left"];
    wipe.current = gsap
      .timeline()
      .set(bars.current, { transformOrigin: from, scaleX: 0 })
      .to(bars.current, { scaleX: 1, ...WIPE })
      .call(change)
      .set(bars.current, { transformOrigin: to })
      .to(bars.current, { scaleX: 0, ...WIPE });
  };

  const go = (next) => {
    if ((next === tab && !saint) || wipe.current?.isActive()) return;
    setTab(next);
    transition(() => {
      setSaint(null);
      setView(next);
    }, next > tab);
  };

  const open = (id) => {
    getSaint(id);
    transition(() => setSaint(id), true);
  };

  return (
    <main
      className={`p-10 max-md:p-6 md:max-xl:p-8 ${saint ? "h-dvh overflow-hidden" : "min-h-screen"}`}
    >
      <div className={view === 0 ? "" : "hidden"}>
        <Globe paused={view !== 0} />
      </div>
      {view === 1 && (
        <>
          <Gallery />
          <Spotlight />
        </>
      )}
      {view === 2 && !saint && <List query={query} onOpen={open} />}
      <Header today={!saint} />
      {saint && (
        <Suspense
          fallback={
            <p className="fixed inset-0 flex items-center justify-center font-mono text-sm text-white/50">
              Loading saint…
            </p>
          }
        >
          <SaintDetail
            key={saint}
            id={saint}
            onOpen={open}
            onBack={() => transition(() => setSaint(null), false)}
          />
        </Suspense>
      )}
      <div className="pointer-events-none fixed inset-0 flex flex-col">
        {Array.from({ length: BARS }, (_, i) => (
          <div
            key={i}
            ref={(el) => {
              bars.current[i] = el;
            }}
            className="-my-px flex-1 bg-[#1a1a1a] [transform:scaleX(0)]"
          />
        ))}
      </div>
      {!saint && <Menu active={tab} onChange={go} query={query} onSearch={setQuery} />}
    </main>
  );
}

export default App;
