const STEPS = [
  [
    "Ranked by what you share",
    "School, past employers, city and sector. Every match shows its reason, so you know why this founder.",
  ],
  [
    "Written from those facts",
    "Each draft says only what you both have in common, in plain words. You edit every line.",
  ],
  [
    "Tested on you first",
    "Every email, scheduled ones included, goes to your own address until you decide otherwise.",
  ],
] as const;

export function HowItWorks() {
  return (
    <section id="how" className="mx-auto max-w-6xl scroll-mt-8 px-4 py-24 md:px-8 md:py-32">
      <h2 className="max-w-xl text-balance font-display text-4xl leading-tight tracking-tight text-primary md:text-5xl">
        Three things happen before anything is sent.
      </h2>
      <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-12">
        {STEPS.map(([title, body]) => (
          <li key={title}>
            <span className="mb-4 block h-0.5 w-8 bg-accent" aria-hidden />
            <h3 className="font-display text-2xl text-primary">{title}</h3>
            <p className="mt-2 text-pretty text-muted">{body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
