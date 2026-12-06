import { eq } from "drizzle-orm";
import { companies, createDb, people } from "./index";

const { db, sql } = createDb();
const src = { source: "fake", sourceUrl: "https://example.com/fake" };

// Idempotent: people cascade-delete with their company.
await db.delete(companies).where(eq(companies.source, "fake"));

const cos = await db
  .insert(companies)
  .values([
    {
      ...src,
      name: "Payly",
      domain: "payly.example",
      sector: "Fintech",
      stage: "Seed",
      city: "Bengaluru",
      teamSize: 25,
      isHiring: true,
      oneLiner: "UPI payments for small shops",
    },
    {
      ...src,
      name: "Kisan AI",
      domain: "kisanai.example",
      sector: "Agritech",
      stage: "Series A",
      city: "Pune",
      teamSize: 60,
      isHiring: true,
      oneLiner: "Crop advice from satellite data",
    },
    {
      ...src,
      name: "MediLink",
      domain: "medilink.example",
      sector: "Healthtech",
      stage: "Seed",
      city: "Delhi",
      teamSize: 18,
      oneLiner: "Teleconsults for tier-2 cities",
    },
    {
      ...src,
      name: "Shipfast",
      domain: "shipfast.example",
      sector: "Logistics",
      stage: "Series B",
      city: "Mumbai",
      teamSize: 200,
      isHiring: true,
      oneLiner: "Same-day intercity delivery",
    },
    {
      ...src,
      name: "Learnly",
      domain: "learnly.example",
      sector: "Edtech",
      stage: "Seed",
      city: "Bengaluru",
      teamSize: 30,
      oneLiner: "Vernacular coding courses",
    },
  ])
  .returning({ id: companies.id });

const c = (i: number) => cos[i]!.id;
const iitd = { school: "IIT Delhi", degree: "BTech", year: 2016 };
await db.insert(people).values([
  {
    companyId: c(0),
    name: "Asha Rao",
    title: "CEO & Co-founder",
    education: [iitd],
    pastCompanies: [{ name: "Razorpay", role: "PM" }],
    location: "Bengaluru",
    sourceUrls: ["https://example.com/asha"],
  },
  {
    companyId: c(0),
    name: "Vikram Shah",
    title: "CTO",
    education: [{ school: "IIIT Hyderabad" }],
    pastCompanies: [{ name: "Google" }],
    location: "Bengaluru",
    sourceUrls: ["https://example.com/vikram"],
  },
  {
    companyId: c(1),
    name: "Meera Iyer",
    title: "Founder",
    education: [{ school: "IIT Bombay" }],
    pastCompanies: [{ name: "Microsoft" }],
    location: "Pune",
    sourceUrls: ["https://example.com/meera"],
  },
  {
    companyId: c(2),
    name: "Rohan Gupta",
    title: "CEO",
    education: [iitd],
    pastCompanies: [{ name: "Practo" }],
    location: "Delhi",
    sourceUrls: ["https://example.com/rohan"],
  },
  {
    companyId: c(2),
    name: "Sneha Nair",
    title: "COO",
    education: [{ school: "AIIMS Delhi" }],
    pastCompanies: [],
    location: "Delhi",
    sourceUrls: ["https://example.com/sneha"],
  },
  {
    companyId: c(3),
    name: "Arjun Mehta",
    title: "Co-founder",
    education: [{ school: "BITS Pilani" }],
    pastCompanies: [{ name: "Flipkart" }, { name: "Razorpay" }],
    location: "Mumbai",
    sourceUrls: ["https://example.com/arjun"],
  },
  {
    companyId: c(4),
    name: "Divya Menon",
    title: "CEO",
    education: [{ school: "NIT Trichy" }],
    pastCompanies: [{ name: "Byju's" }],
    location: "Bengaluru",
    sourceUrls: ["https://example.com/divya"],
  },
  {
    companyId: c(4),
    name: "Karan Verma",
    title: "Head of Product",
    education: [],
    pastCompanies: [{ name: "Swiggy" }],
    location: "Bengaluru",
    sourceUrls: ["https://example.com/karan"],
  },
]);

console.log("seeded 5 fake companies, 8 people");
await sql.end();
