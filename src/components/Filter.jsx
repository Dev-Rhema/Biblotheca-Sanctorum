import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";

const CONTINENTS = [
  { name: "Africa", count: 123 },
  { name: "Asia", count: 123 },
  { name: "Europe", count: 123 },
  { name: "North America", count: 123 },
  { name: "South America", count: 123 },
  { name: "Australia", count: 123 },
];

function Filter({ onClose }) {
  const [selected, setSelected] = useState([]);
  const panel = useRef();

  useEffect(() => {
    const close = (e) => {
      if (!panel.current.contains(e.target) && !e.target.closest("[data-filter]")) onClose();
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [onClose]);

  const toggle = (name) =>
    setSelected((list) =>
      list.includes(name)
        ? list.filter((item) => item !== name)
        : [...list, name],
    );

  return (
    <div ref={panel} className="fixed right-10 bottom-[95px] w-[290px] overflow-hidden rounded-[20px] border border-[#4f4f4f] bg-[#0a0a0a] leading-none text-white max-md:inset-x-6 max-md:w-auto md:max-xl:right-8">
      <div className="flex h-[47px] items-center justify-between border-b-2 border-[#3a3a3a] bg-[#030303] px-[15px]">
        <h2 className="text-lg">Filter</h2>
        <button
          onClick={() => setSelected([])}
          className="cursor-pointer text-[13px] text-[#353535] transition-colors hover:text-[#7d7d7d]"
        >
          Clear Filter
        </button>
      </div>
      <div className="px-[15px] pt-[17px] pb-[15px]">
        <p className="text-[13px] text-[#7d7d7d] uppercase">Continent</p>
        <ul className="mt-[10px]">
          {CONTINENTS.map(({ name, count }) => {
            const checked = selected.includes(name);
            return (
              <li key={name}>
                <label className="group flex h-[38px] cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggle(name)}
                    className="sr-only"
                  />
                  <span
                    className={`flex size-4 items-center justify-center rounded-[4px] border ${checked ? "border-[#353535] bg-[#1d1d1d]" : "border-[#1d1d1d] group-hover:bg-[#1d1d1d]"}`}
                  >
                    {checked && <Check size={12} strokeWidth={2.5} />}
                  </span>
                  <span className="flex-1 text-[17px] text-[#7d7d7d]">
                    {name}
                  </span>
                  <span className="flex h-[18px] items-center rounded-full bg-[#2a2a2a] px-[6px] text-[10px] text-[#a3a3a3]">
                    {count}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
        <button
          disabled={!selected.length}
          onClick={onClose}
          className="mt-[7px] h-[47px] w-full cursor-pointer rounded-full bg-[#1d1d1d] text-[15px] shadow-[inset_0_1px_2px_rgba(255,255,255,0.2),inset_0_-1px_2px_rgba(0,0,0,0.3)] transition-colors disabled:cursor-default disabled:bg-[#101010] disabled:text-[#535353] disabled:shadow-[inset_0_1px_2px_rgba(255,255,255,0.06)]"
        >
          Apply Filter
        </button>
      </div>
    </div>
  );
}

export default Filter;
