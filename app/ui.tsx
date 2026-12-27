import Link from "next/link";
import { SCREEN_COUNT, THEATRES } from "./data";

const LINKS = [
  { href: "/", label: "Now & next" },
  { href: "/hall", label: "The hall" },
  { href: "/theatres", label: "Theatres" },
  { href: "/compare", label: "Compare" },
];

export function Nav() {
  return (
    <header className="border-b border-line">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-4">
        <Link href="/" className="display text-[1.6rem]">
          First Day <em className="text-accent">First Screen</em>
        </Link>
        <nav aria-label="Main" className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-mute">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="py-1 transition-colors hover:text-paper">
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="wrap grid gap-6 py-10 text-sm text-mute md:grid-cols-[1fr_auto]">
        <p className="max-w-[62ch]">
          {THEATRES.length} theatres and {SCREEN_COUNT} screens across Hyderabad. Screen, seat and rating data is
          compiled from{" "}
          <a className="link" href="https://www.hyderabadtheatres.com/specs/" target="_blank" rel="noreferrer">
            hyderabadtheatres.com
          </a>{" "}
          and may differ from a venue’s own figures. Seat plans and views are estimates drawn from published seat
          and row counts. Trailers play from their official YouTube uploads.
        </p>
        <nav aria-label="Footer" className="flex gap-6 md:justify-end">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-paper">
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
