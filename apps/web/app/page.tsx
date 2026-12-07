import { Closing } from "@/components/landing/closing";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { LandingNav } from "@/components/landing/landing-nav";
import { getSession } from "@/lib/auth/current";

export default async function Home() {
  const signedIn = !!(await getSession());
  const start = signedIn ? "/onboarding" : "/signup";
  return (
    <>
      <LandingNav start={start} signedIn={signedIn} />
      <main>
        <Hero start={start} />
        <HowItWorks />
        <Closing start={start} />
      </main>
    </>
  );
}
