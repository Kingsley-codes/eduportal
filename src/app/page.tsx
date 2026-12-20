import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  HeartHandshake,
  Users,
  MoveUpRight,
} from "lucide-react";
import ThemeToggle from "@/components/theme-toggle";
import { PublicSchoolContact, PublicSchoolName } from "@/components/school-brand";
export default function Home() {
  return (
    <>
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 lg:px-10">
          <Link
            href="/"
            className="text-2xl font-bold tracking-tight text-primary"
          >
            <PublicSchoolName />
            <span className="ml-3 hidden border-l border-border pl-3 text-xs font-medium tracking-widest text-muted sm:inline">
              SCHOOL COMMUNITY
            </span>
          </Link>
          <nav aria-label="Main navigation" className="flex items-center gap-6">
            <a
              href="#our-school"
              className="hidden text-sm font-medium text-muted sm:block"
            >
              Our school
            </a>
            <a href="#portals" className="text-sm font-semibold">
              Portal access
            </a>
            <ThemeToggle />
          </nav>
        </div>
      </header>
      <main id="main">
        <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 sm:py-24 lg:grid-cols-[1.05fr_1fr] lg:gap-20 lg:px-10">
          <div>
            <p className="mb-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-[.2em] text-primary">
              <span className="h-px w-9 bg-primary" /> A community of
              possibility
            </p>
            <h1 className="max-w-xl text-4xl font-bold leading-[1.15] tracking-tight sm:text-5xl lg:text-6xl">
              Great futures
              <br />
              begin with a<br />
              <span className="text-primary">place to belong.</span>
            </h1>
            <p className="mt-7 max-w-md text-base leading-7 text-muted">
              A thoughtful education. A supportive community. A world of
              opportunity for every learner who walks through our doors.
            </p>
            <a
              href="#portals"
              className="mt-9 inline-flex min-h-12 items-center gap-8 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-background"
            >
              Enter your school portal <ArrowRight size={18} />
            </a>
            <p className="mt-5 text-xs text-muted">
              Connecting our teachers, students and families.
            </p>
          </div>
          <div className="relative">
            <div className="absolute -bottom-5 -left-5 hidden h-2/3 w-2/3 rounded-sm border border-primary/20 lg:block" />
            <div className="relative overflow-hidden rounded-t-[100px] rounded-b-lg bg-tint sm:rounded-t-[150px]">
              <Image
                priority
                src="/school-campus.svg"
                alt="An illustrated school campus with a courtyard and surrounding greenery"
                width="640"
                height="640"
                className="aspect-square w-full object-cover"
              />
              <div className="absolute inset-x-5 bottom-5 rounded-lg bg-surface/95 p-5">
                <p className="text-xs uppercase tracking-[.16em] text-muted">
                  More than a classroom
                </p>
                <p className="mt-2 text-lg font-semibold">
                  Room to learn. Space to thrive.
                </p>
              </div>
            </div>
          </div>
        </section>
        <section id="our-school" className="border-y border-border bg-surface">
          <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 sm:grid-cols-3 lg:px-10">
            {[
              [
                BookOpen,
                "Learning with purpose",
                "Curiosity, creativity and the confidence to ask more.",
              ],
              [
                HeartHandshake,
                "Growing together",
                "A caring partnership between school and home.",
              ],
              [
                Users,
                "Every learner matters",
                "A welcoming place for individual strengths to flourish.",
              ],
            ].map(([Icon, title, description]) => {
              const I = Icon as typeof BookOpen;
              return (
                <div key={String(title)} className="flex gap-4">
                  <I className="mt-1 shrink-0 text-primary" size={23} />
                  <div>
                    <h2 className="font-semibold">{String(title)}</h2>
                    <p className="mt-2 max-w-xs text-sm leading-6 text-muted">
                      {String(description)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
        <section
          id="portals"
          className="mx-auto max-w-7xl px-5 py-16 lg:px-10 lg:py-20"
        >
          <div className="mb-9 flex items-end justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[.18em] text-primary">
                Your school, connected
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight">
                A space for everyone.
              </h2>
            </div>
            <MoveUpRight className="hidden text-primary sm:block" size={30} />
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {[
              {
                category: "teacher",
                title: "For our teachers",
                description:
                  "Your place to prepare, inspire and support every learner.",
                number: "01",
              },
              {
                category: "parent",
                title: "For our parents",
                description:
                  "Stay close to your child’s learning journey and school community.",
                number: "02",
              },
              {
                category: "student",
                title: "For our students",
                description:
                  "Take the next step in your learning, one day at a time.",
                number: "03",
              },
            ].map((portal) => (
              <Link
                href={`/${portal.category}/login`}
                key={portal.category}
                className="group flex flex-col rounded-xl border border-border bg-surface p-7 transition hover:border-primary"
              >
                <span className="mb-9 text-sm font-medium tabular-nums text-muted">
                  {portal.number} / PORTAL
                </span>
                <h3 className="text-xl font-semibold">{portal.title}</h3>
                <p className="mb-8 mt-3 text-sm leading-6 text-muted">
                  {portal.description}
                </p>
                <span className="mt-auto flex items-center justify-between border-t border-border pt-5 text-sm font-semibold text-primary">
                  Sign in{" "}
                  <ArrowUpRight
                    size={20}
                    className="transition group-hover:-translate-y-1 group-hover:translate-x-1"
                  />
                </span>
              </Link>
            ))}
          </div>
        </section>
      </main>
      <footer className="border-t border-border bg-surface">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-5 py-7 text-xs text-muted sm:flex-row lg:px-10">
          <span className="font-semibold text-primary"><PublicSchoolName /></span>
          <PublicSchoolContact />
          <span>© {new Date().getFullYear()}</span>
        </div>
      </footer>
    </>
  );
}
