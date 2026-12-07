import { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CustomEase } from "gsap/CustomEase";
import { Search, X } from "lucide-react";
import saints from "../data/saints";

const ease = CustomEase.create("grow", "0.85,0,0.15,1");

function SearchBar({ origin, onClose }) {
  const [query, setQuery] = useState("");
  const bar = useRef();
  const grow = useRef();
  const count = saints.filter(({ name }) =>
    name.toLowerCase().includes(query.toLowerCase()),
  ).length;

  useGSAP(() => {
    grow.current = gsap.from(bar.current, {
      left: origin.current.offsetLeft,
      width: origin.current.offsetWidth,
      duration: 0.7,
      ease,
      clearProps: "all",
      onReverseComplete: onClose,
    });
  });

  return (
    <div
      ref={bar}
      className="absolute inset-2 flex items-center gap-2 overflow-hidden rounded-full bg-[#1d1d1d] px-2 max-md:inset-[7px] md:max-xl:inset-x-[7px] md:max-xl:inset-y-[3px]"
    >
      <Search size={18} strokeWidth={1.5} className="shrink-0 text-[#4f4f4f]" />
      <input
        autoFocus
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Enter the name of a saint"
        className="min-w-0 flex-1 bg-transparent text-[13px] text-white caret-white outline-none placeholder:text-[#4f4f4f]"
      />
      {query && (
        <>
          <span className="flex h-[18px] shrink-0 items-center rounded-full bg-[#2a2a2a] px-[7px] text-[10px] text-[#a3a3a3]">
            {count} {count === 1 ? "result" : "results"}
          </span>
          <span className="h-[14px] w-px bg-[#2a2a2a]" />
        </>
      )}
      <button
        onClick={() => grow.current.reverse()}
        className="shrink-0 cursor-pointer"
      >
        <X size={18} />
      </button>
    </div>
  );
}

export default SearchBar;
