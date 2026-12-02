import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CustomEase } from "gsap/CustomEase";
import { AlignJustify, Earth, Funnel, Image, Search } from "lucide-react";

gsap.registerPlugin(useGSAP, CustomEase);

const ease = CustomEase.create("menu", "0.85,0,0,1");

const tabs = [
  { label: "Globe", Icon: Earth },
  { label: "Gallery", Icon: Image },
  { label: "List", Icon: AlignJustify },
];

const formatTime = () =>
  new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

function Menu() {
  const [active, setActive] = useState(0);
  const [time, setTime] = useState(formatTime);
  const pill = useRef();

  useEffect(() => {
    const id = setInterval(() => setTime(formatTime()), 1000);
    return () => clearInterval(id);
  }, []);

  useGSAP(() => {
    gsap.to(pill.current, { x: active * 110, duration: 0.5, ease });
  }, [active]);

  return (
    <footer className="fixed inset-x-0 bottom-0 grid grid-cols-[1fr_auto_1fr] items-center px-10 pb-6 leading-[1.2] text-white">
      <span className="font-mono text-sm text-white/80 2xl:text-base">{time}</span>
      <nav className="rounded-full border border-[#5b5b5b] bg-linear-to-b from-[#1c1c1c] to-[#292929] p-[5px]">
        <div className="relative flex items-center gap-4 rounded-full border border-[#1d1d1d] bg-[#0a0a0a] p-2">
          <div
            ref={pill}
            className="absolute top-2 left-2 h-10 w-[94px] rounded-full bg-[#1d1d1d] shadow-[inset_0_1px_2px_rgba(255,255,255,0.2),inset_0_-1px_2px_rgba(0,0,0,0.3)]"
          />
          {tabs.map((tab, i) => (
            <button
              key={tab.label}
              onClick={() => setActive(i)}
              className={`relative flex h-10 w-[94px] cursor-pointer items-center justify-center gap-1.5 text-sm tracking-[-0.02em] transition-opacity 2xl:text-base ${active === i ? "" : "opacity-50"}`}
            >
              <tab.Icon size={16} />
              {tab.label}
            </button>
          ))}
          <div className="h-[26px] w-1 rounded-full bg-[#1d1d1d] shadow-[inset_0_1px_2px_rgba(255,255,255,0.2),inset_0_-1px_2px_rgba(0,0,0,0.3)]" />
          <button className="flex size-10 cursor-pointer items-center justify-center rounded-full bg-[#1d1d1d]">
            <Search size={18} />
          </button>
        </div>
      </nav>
      <button className="flex h-10 cursor-pointer items-center gap-1.5 justify-self-end rounded-full bg-[#1d1d1d] px-3 text-sm tracking-[-0.02em] 2xl:text-base">
        <Funnel size={16} />
        Filter
      </button>
    </footer>
  );
}

export default Menu;
