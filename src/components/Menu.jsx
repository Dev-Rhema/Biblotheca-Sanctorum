import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CustomEase } from "gsap/CustomEase";
import { AlignJustify, Earth, Funnel, Image, Search, X } from "lucide-react";
import Filter from "./Filter";
import SearchBar from "./SearchBar";

gsap.registerPlugin(useGSAP, CustomEase);

const ease = CustomEase.create("menu", "0.85,0,0,1");

const tabs = [
  { label: "Globe", Icon: Earth },
  { label: "Gallery", Icon: Image },
  { label: "List", Icon: AlignJustify },
];

const formatTime = () =>
  new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });

function Menu({ active, onChange, query, onSearch }) {
  const [time, setTime] = useState(formatTime);
  const [filtering, setFiltering] = useState(false);
  const [searching, setSearching] = useState(false);
  const pill = useRef();
  const buttons = useRef([]);
  const searchButton = useRef();

  useEffect(() => {
    const id = setInterval(() => setTime(formatTime()), 1000);
    return () => clearInterval(id);
  }, []);

  useGSAP(() => {
    const tab = buttons.current[active];
    gsap.to(pill.current, {
      x: tab.offsetLeft,
      width: tab.offsetWidth,
      duration: pill.current.offsetWidth ? 0.5 : 0,
      ease,
    });
  }, [active]);

  return (
    <footer className="fixed inset-x-0 bottom-0 grid grid-cols-[1fr_auto_1fr] items-center px-10 pb-6 leading-[1.2] text-white max-md:flex max-md:px-[25px] max-xs:px-4 md:max-xl:px-8 md:max-xl:pb-4">
      <span className="font-mono text-sm text-white/80 max-md:hidden md:max-xl:text-xs 2xl:text-base">
        {time}
      </span>
      <nav className="rounded-full border border-[#5b5b5b] bg-linear-to-b from-[#1c1c1c] to-[#292929] p-[5px] max-md:flex-1 max-xl:p-1">
        <div className="relative flex items-center gap-4 rounded-full border border-[#1d1d1d] bg-[#0a0a0a] p-2 max-xl:gap-2 max-xs:gap-1 max-md:p-[7px] md:max-xl:px-[7px] md:max-xl:py-[3px]">
          <div
            ref={pill}
            className="absolute top-2 left-0 h-10 rounded-full bg-[#1d1d1d] shadow-[inset_0_1px_2px_rgba(255,255,255,0.2),inset_0_-1px_2px_rgba(0,0,0,0.3)] max-md:top-[7px] md:max-xl:top-[3px] md:max-xl:h-8"
          />
          {tabs.map((tab, i) => (
            <button
              key={tab.label}
              ref={(el) => {
                buttons.current[i] = el;
              }}
              onClick={() => onChange(i)}
              className={`relative flex h-10 w-[94px] cursor-pointer items-center justify-center gap-1.5 text-sm tracking-[-0.02em] transition-opacity max-md:w-auto max-md:flex-1 max-md:gap-1 max-md:text-xs md:max-xl:h-8 md:max-xl:w-[76px] 2xl:text-base ${active === i ? "" : "opacity-50"}`}
            >
              <tab.Icon size={16} className="max-md:size-3.5" />
              {tab.label}
            </button>
          ))}
          <div className="h-[26px] w-1 rounded-full bg-[#1d1d1d] shadow-[inset_0_1px_2px_rgba(255,255,255,0.2),inset_0_-1px_2px_rgba(0,0,0,0.3)] md:max-xl:h-5" />
          <button
            ref={searchButton}
            onClick={() => setSearching(true)}
            className="flex size-10 cursor-pointer items-center justify-center rounded-full bg-[#1d1d1d] md:max-xl:size-8"
          >
            <Search size={18} className="max-md:size-4" />
          </button>
          <button
            data-filter
            onClick={() => setFiltering(!filtering)}
            className="flex size-10 cursor-pointer items-center justify-center rounded-full bg-[#1d1d1d] md:hidden"
          >
            {filtering ? (
              <X size={18} className="size-4" />
            ) : (
              <Funnel size={18} className="size-4" />
            )}
          </button>
          {searching && (
            <SearchBar
              origin={searchButton}
              query={query}
              onSearch={onSearch}
              onClose={() => {
                setSearching(false);
                onSearch("");
              }}
            />
          )}
        </div>
      </nav>
      <button
        data-filter
        onClick={() => setFiltering(!filtering)}
        className="flex h-10 w-[81px] cursor-pointer items-center justify-center gap-1.5 justify-self-end rounded-full bg-[#1d1d1d] text-sm tracking-[-0.02em] max-md:hidden md:max-xl:h-8 md:max-xl:w-[77px] 2xl:w-[86px] 2xl:text-base"
      >
        {filtering ? <X size={16} /> : <Funnel size={16} />}
        {filtering ? "Close" : "Filter"}
      </button>
      {filtering && <Filter onClose={() => setFiltering(false)} />}
    </footer>
  );
}

export default Menu;
