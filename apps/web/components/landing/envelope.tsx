/** An envelope drawn from shapes, with an example letter sliding out. Every name in it is sample data. */
export function Envelope() {
  return (
    <div
      className="group relative aspect-[5/7] w-[min(80vw,31rem)]"
      role="img"
      aria-label="An example Coldmail letter in its envelope"
    >
      {/* back of the envelope, visible around the letter */}
      <div className="absolute inset-x-0 bottom-0 top-[18%] rounded-lg bg-[#e7e3dd]" />

      <article className="letter-out absolute transition-transform duration-500 ease-out group-hover:-translate-y-3 inset-x-[7%] top-0 z-10 h-[78%] rounded-md bg-background px-[7%] py-[6%] text-[clamp(0.7rem,2.1vw,1.0625rem)] leading-relaxed shadow-[0_6px_18px_rgb(59_44_32/0.14)]">
        <p className="font-display text-[1.3em] leading-snug text-primary">
          Fellow IIT Delhi alum: question about Kosh
        </p>
        <p className="mt-[5%]">Hi Aayush,</p>
        <p className="mt-[3%]">
          I came across Kosh and it stood out to me. A little common ground:{" "}
          <span className="underline decoration-accent decoration-2 underline-offset-4">
            we both went to IIT Delhi
          </span>
          ; I am interested in fintech.
        </p>
        <p className="mt-[3%]">
          I&apos;m Asha, and I would love to learn how your team approaches its product…
        </p>
      </article>

      {/* the front pocket */}
      <div className="absolute inset-x-0 bottom-0 z-20 h-[58%] overflow-hidden rounded-b-lg rounded-t-md bg-[#f3f1ed] shadow-[0_10px_30px_rgb(59_44_32/0.16)]">
        <svg
          viewBox="0 0 100 80"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full"
          aria-hidden
        >
          <path
            d="M0 80 L50 34 L100 80"
            fill="none"
            stroke="#d9d4cc"
            strokeWidth="0.5"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d="M0 0 L50 34 L100 0"
            fill="none"
            stroke="#d9d4cc"
            strokeWidth="0.5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <p className="absolute bottom-[12%] right-[9%] -rotate-3 rounded border-2 border-accent px-3 py-1.5 text-center text-xs font-semibold leading-tight text-accent-text">
          Safe mode
          <br />
          comes to you first
        </p>
      </div>
    </div>
  );
}
