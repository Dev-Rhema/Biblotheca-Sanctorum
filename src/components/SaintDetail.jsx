import { Suspense, use, useRef } from "react";
import gsap from "gsap";
import { ArrowRight, ChevronLeft, MapPin } from "lucide-react";
import { getSaint, useSaints } from "../api";

const year = (date) => {
  const y = parseInt(date);
  return `${Math.abs(y)} ${y < 0 ? "BC" : "AD"}`;
};

const ordinal = (n) =>
  n +
  (n % 100 > 10 && n % 100 < 14
    ? "th"
    : (["th", "st", "nd", "rd"][n % 10] ?? "th"));

const fullDate = (date) => {
  const d = new Date(date);
  return `${ordinal(d.getUTCDate())} ${d.toLocaleString("en-US", { month: "long", timeZone: "UTC" })}, ${d.getUTCFullYear()}`;
};

function Facts({ saint }) {
  const life =
    [saint.birth_date, saint.death_date].some(Boolean) &&
    [saint.birth_date, saint.death_date]
      .map((d) => (d ? year(d) : "?"))
      .join(" - ");
  const birth = saint.locations?.find((place) => place.kind === "birth");
  const facts = [
    life && <span className="font-mono tracking-[0.1em]">{life}</span>,
    saint.martyred && (
      <span className="flex items-center gap-1">
        <img src="/assets/martyr.svg" alt="" className="size-[18px]" />
        Martyr
      </span>
    ),
    birth && (
      <span className="flex items-center gap-1">
        <MapPin size={18} />
        Born in {birth.locality ?? birth.country ?? birth.place_name}
      </span>
    ),
  ].filter(Boolean);

  return (
    <>
      <div className="mt-6 flex flex-wrap items-center gap-2 text-lg">
        {facts.map((fact, i) => (
          <span key={i} className="flex items-center gap-2">
            {i > 0 && <span className="size-1 rounded-full bg-[#4f4f4f]" />}
            {fact}
          </span>
        ))}
      </div>
      {saint.canonization_date && (
        <>
          <p className="mt-4 text-sm text-[#5c5c5c]">Canonized On</p>
          <p className="mt-2 font-mono tracking-[0.1em]">
            {fullDate(saint.canonization_date)}
          </p>
        </>
      )}
    </>
  );
}

function NextSaint({ id, onOpen }) {
  const saints = useSaints();
  const next = saints[saints.findIndex((s) => s.id === id) + 1] ?? saints[0];
  if (!next) return null;
  const saint = use(getSaint(next.id));

  return (
    <div className="flex h-full w-[432px] break-before-column flex-col max-md:w-[calc(100vw-48px)] md:max-xl:w-[360px]">
      <p className="font-mono text-lg tracking-[0.1em]">NEXT SAINT</p>
      <img
        src={saint.picture}
        alt={saint.name}
        className="mt-4 aspect-square min-h-0 w-full shrink object-cover object-top"
      />
      <h2 className="mt-10 font-serif text-5xl leading-[1.12] max-md:mt-6 max-md:text-[40px] md:max-xl:text-[40px]">
        Saint {saint.name}
      </h2>
      <Facts saint={saint} />
      <button
        onClick={() => onOpen(saint.id)}
        className="mt-6 flex cursor-pointer items-center gap-3 self-start text-xl font-medium"
      >
        Learn More
        <ArrowRight size={22} />
      </button>
    </div>
  );
}

function SaintDetail({ id, onBack, onOpen }) {
  const saint = use(getSaint(id));
  const paragraphs = (saint.notes ?? "")
    .replace(/\[\w+\]/g, "")
    .split(/\n+/)
    .filter((p) => p.trim());
  const back = useRef();
  const cover = saint.cover_image;
  const artist = !cover?.artist?.startsWith("Unknown") && cover?.artist;

  const follow = ({ currentTarget }) =>
    gsap.set(back.current, {
      x: -Math.min(
        currentTarget.scrollLeft,
        back.current.offsetLeft - currentTarget.offsetLeft,
      ),
    });

  return (
    <div className="mt-6 text-white md:max-xl:mt-11">
      <button
        ref={back}
        onClick={onBack}
        className="ml-[max(0px,calc(50vw-562px))] flex cursor-pointer items-center gap-2 text-[15px] text-[#a3a3a3]"
      >
        <span className="flex size-6 items-center justify-center rounded-full bg-[#1d1d1d] shadow-[inset_0_1px_2px_rgba(255,255,255,0.2),inset_0_-1px_2px_rgba(0,0,0,0.3)]">
          <ChevronLeft size={14} className="text-white" />
        </span>
        Back
      </button>
      <div
        onWheel={(e) => (e.currentTarget.scrollLeft += e.deltaY)}
        onScroll={follow}
        className="-mr-10 mt-8 flex h-[calc(100dvh-349px)] gap-8 overflow-x-auto overflow-y-hidden pl-[max(0px,calc(50vw-562px))] [scrollbar-width:none] max-md:-mr-6 max-md:h-[calc(100dvh-248px)] max-md:gap-6 md:max-xl:-mr-8"
      >
        <div className="flex h-full w-[432px] shrink-0 flex-col max-md:w-[calc(100vw-48px)] md:max-xl:w-[360px]">
          <img
            src={saint.picture}
            alt={saint.name}
            className="min-h-[120px] w-full flex-1 object-cover object-top"
          />
          <h1 className="mt-10 font-serif text-5xl leading-[1.12] max-md:mt-6 max-md:text-[40px] md:max-xl:text-[40px]">
            Saint {saint.name}
          </h1>
          <Facts saint={saint} />
          {saint.patronage && (
            <>
              <p className="mt-4 text-sm text-[#5c5c5c]">Patron Of:</p>
              <p title={saint.patronage} className="mt-2 truncate">
                {saint.patronage}
              </p>
            </>
          )}
        </div>
        <div className="h-full w-[580px] shrink-0 columns-[580px] gap-8 text-base leading-[1.5] tracking-[0.02em] [column-fill:auto] max-md:w-[calc(100vw-48px)] max-md:columns-[calc(100vw-48px)] max-md:gap-6">
          {paragraphs.map((paragraph, i) => (
            <p key={i} className="mb-6">
              {i === 0 && (
                <span className="float-left mr-2.5 flex h-[120px] w-[97px] items-center justify-center bg-[url(/assets/initialsFrame.svg)] font-initial text-[64px]">
                  {paragraph[0]}
                </span>
              )}
              {i === 0 ? paragraph.slice(1) : paragraph}
            </p>
          ))}
          <div className="break-inside-avoid font-mono text-sm leading-[1.5] tracking-normal text-[#5c5c5c]">
            {paragraphs.length > 0 && (
              <p>
                Content:{" "}
                <a
                  href={saint.url}
                  target="_blank"
                  rel="noreferrer"
                  className="underline underline-offset-2"
                >
                  Wikipedia
                </a>
                ,{" "}
                <a
                  href="https://creativecommons.org/licenses/by-sa/4.0/"
                  target="_blank"
                  rel="noreferrer"
                  className="underline underline-offset-2"
                >
                  CC BY-SA 4.0
                </a>
              </p>
            )}
            {cover && (
              <p className="mt-2">
                Picture:{" "}
                <a
                  href={cover.file_page_url}
                  target="_blank"
                  rel="noreferrer"
                  className="underline underline-offset-2"
                >
                  {[artist, cover.license].filter(Boolean).join(", ")}
                </a>
              </p>
            )}
          </div>
          <Suspense>
            <NextSaint id={id} onOpen={onOpen} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

export default SaintDetail;
