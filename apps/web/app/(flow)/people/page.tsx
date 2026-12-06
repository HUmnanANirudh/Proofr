import { getPeople } from "@/lib/clients";

export default async function PeoplePage() {
  const people = await getPeople();
  return (
    <section>
      <h1 className="text-2xl font-semibold">People</h1>
      <ul className="mt-4 divide-y divide-border text-sm">
        {people.map((p) => (
          <li key={p.id} className="py-2">
            {p.name} · {p.title} · {p.company.name}
          </li>
        ))}
      </ul>
    </section>
  );
}
