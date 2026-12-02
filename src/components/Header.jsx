import saints from "../data/saints";
import Visualizer from "./Visualizer";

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
const isToday = nextFeast(saint) === 0;

function Header() {
  return (
    <header className="relative grid grid-cols-[1fr_auto_1fr] items-center text-base leading-[1.2] tracking-[-0.02em] text-white">
      <img src="/Logo.svg" alt="Biblotheca Sanctorum" className="h-10" />
      <div className="flex h-10 items-center gap-2 rounded-full bg-[#1a1a1a] p-0.5 pr-4">
        {saint.picture && (
          <div className="size-9 overflow-hidden rounded-full border-2 border-[#0a0a0a]">
            <img
              src={saint.picture}
              alt={saint.name}
              className="size-full origin-[50%_30%] scale-150 object-cover object-top"
            />
          </div>
        )}
        <span className="ml-1">{isToday ? "Today:" : "Next:"}</span>
        <span className="text-white/40">
          Feast Day of <span className="text-white">Saint {saint.name}</span>
        </span>
      </div>
      <Visualizer />
    </header>
  );
}

export default Header;
