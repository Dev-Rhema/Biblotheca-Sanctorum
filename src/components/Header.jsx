import saints from "../data/saints";
import Visualizer from "./Visualizer";
import WavingLogo from "./WavingLogo";

const months = Array.from({ length: 12 }, (_, i) =>
  new Date(2000, i).toLocaleString("en-US", { month: "long" }),
);

const now = new Date();
now.setHours(0, 0, 0, 0);

const nextFeast = (s) =>
  Math.min(
    ...s.feastDays.map((f) => {
      const [day, month] = f.split(" ");
      const date = new Date(now.getFullYear(), months.indexOf(month), day);
      if (date < now) date.setFullYear(date.getFullYear() + 1);
      return date - now;
    }),
  );

const saint = saints.reduce((a, b) => (nextFeast(b) < nextFeast(a) ? b : a));

function Header({ today }) {
  return (
    <header className="relative grid grid-cols-[1fr_auto_1fr] items-center text-base leading-[1.2] tracking-[-0.02em] text-white max-md:grid-cols-2 max-md:gap-y-6 max-md:text-sm md:max-xl:text-sm">
      <WavingLogo
        src="/Logo.svg"
        alt="Biblotheca Sanctorum"
        className="w-[51.31px] max-md:w-[30.79px] md:max-xl:w-[35.92px]"
      />
      <div
        className={`flex h-10 items-center gap-2 rounded-full bg-[#0f0f0f] pr-4 ${today ? "" : "invisible max-md:hidden"} max-md:col-span-2 max-md:row-start-2 max-md:max-w-full max-md:justify-self-center md:max-xl:h-7 md:max-xl:pr-2`}
      >
        {saint.picture && (
          <div className="size-10 shrink-0 overflow-hidden rounded-full border-4 border-[#2e2e2e] md:max-xl:size-7">
            <img
              src={saint.picture}
              alt={saint.name}
              className="size-full origin-[50%_30%] scale-150 object-cover object-top"
            />
          </div>
        )}
        <span className="ml-1 max-xl:-ml-1">Today:</span>
        <span className="truncate text-white/40">
          Feast Day of <span className="text-white">Saint {saint.name}</span>
        </span>
      </div>
      <Visualizer />
    </header>
  );
}

export default Header;
