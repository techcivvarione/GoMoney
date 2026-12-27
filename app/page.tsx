import Link from "next/link";
import { ALL_SCREENS, BIGGEST, FORMATS, SCREEN_COUNT, THEATRES, TOP_RATED, formatOf, hallHref, heightOf } from "./data";
import { FILMS, thumb } from "./films";

export default function Home() {
  const flagship = BIGGEST[0];
  const lead = FILMS[0];
  const tollywood = FILMS.filter((f) => f.telugu);
  const others = FILMS.filter((f) => !f.telugu);
  const best = TOP_RATED.slice(0, 10);
  const watchOn = (film: string) => hallHref(flagship.t, flagship.si, film);

  return (
    <main className="flex flex-col gap-24 pb-8">
      {/* Lead */}
      <section className="wrap grid gap-10 pt-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-end lg:pt-16">
        <div>
          <p className="eyebrow">Hyderabad · {THEATRES.length} theatres · {SCREEN_COUNT} screens</p>
          <h1 className="display mt-4 text-[clamp(3rem,7.5vw,5.8rem)]">
            See it from <em className="text-accent">your seat</em> before you book.
          </h1>
          <p className="mt-6 max-w-[46ch] text-lg text-mute">
            Every cinema screen in the city, drawn to its real size and shape. Pick a hall, pick a seat, and play
            the next big trailer the way it will look from there.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={watchOn(lead.id)} className="btn btn-accent">
              Watch {lead.title} at {flagship.t.n}
            </Link>
            <Link href="/theatres" className="btn">
              Find your theatre
            </Link>
          </div>
        </div>
        <Link href={watchOn(lead.id)} className="group block">
          <div
            className="poster"
            style={{ backgroundImage: `url(${thumb(lead.yt, "maxres")}), url(${thumb(lead.yt, "hq")})` }}
          />
          <div className="mt-3 flex items-baseline justify-between gap-4">
            <p>
              <span className="display text-2xl">{lead.title}</span>{" "}
              <span className="text-sm text-mute">{lead.by}</span>
            </p>
            <span className="tag">{lead.kind}</span>
          </div>
        </Link>
      </section>

      {/* Tollywood */}
      <section className="wrap">
        <SectionHead
          eyebrow="Tollywood, next up"
          title="Teasers, trailers and glimpses"
          note={`Each one opens on the city’s widest screen, ${flagship.t.n} ${flagship.s.n}. Change the hall once you are in.`}
        />
        <FilmGrid films={tollywood} href={watchOn} />
      </section>

      {/* Best screens */}
      <section className="wrap">
        <SectionHead
          eyebrow="The ten best"
          title="Hyderabad’s best-rated screens"
          note="Ranked by moviegoer rating, counting only screens with ten or more ratings. Ties go to the wider screen."
        />
        <ol className="mt-8 border-b border-line">
          {best.map((x, i) => {
            const fmt = formatOf(x.s);
            const h = heightOf(x.s);
            return (
              <li key={`${x.ti}-${x.si}`}>
                <Link
                  href={hallHref(x.t, x.si)}
                  className="row grid-cols-[2.5rem_minmax(0,1fr)_auto] md:grid-cols-[3.5rem_minmax(0,1.4fr)_minmax(0,1fr)_7rem_5rem]"
                >
                  <span className="display text-3xl text-faint">{i + 1}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-lg font-medium">
                      {x.t.n}
                      {x.s.n !== x.t.n && <span className="text-mute"> · {x.s.n}</span>}
                    </span>
                    <span className="block text-sm text-mute">
                      {x.t.a}
                      {fmt && <span className="tag tag-brass ml-2 align-middle">{fmt}</span>}
                    </span>
                  </span>
                  <span className="hidden min-w-0 truncate text-sm text-mute md:block">
                    {[x.s.d?.Picture ?? x.s.p, x.s.d?.Sound ?? x.s.a].filter(Boolean).join(" · ")}
                  </span>
                  <span className="num hidden text-right text-sm md:block">
                    {x.s.w ? `${x.s.w} × ${h!.toFixed(0)} ft` : "—"}
                  </span>
                  <span className="num text-right text-lg">
                    {x.s.t![0].toFixed(1)}
                    <span className="ml-1 text-xs text-faint">/5</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
        <p className="mt-5 text-sm text-mute">
          Want them side by side?{" "}
          <Link href="/compare" className="link text-paper">
            Compare the flagship screens spec by spec
          </Link>
          .
        </p>
      </section>

      {/* Biggest */}
      <section className="wrap">
        <SectionHead eyebrow="By the foot" title="The widest screens in the city" />
        <ul className="mt-8 grid gap-x-10 border-b border-line sm:grid-cols-2">
          {BIGGEST.slice(0, 10).map((x) => (
            <li key={`${x.ti}-${x.si}`}>
              <Link href={hallHref(x.t, x.si)} className="row grid-cols-[minmax(0,1fr)_auto]">
                <span className="min-w-0">
                  <span className="block truncate font-medium">
                    {x.t.n}
                    {x.s.n !== x.t.n && <span className="text-mute"> · {x.s.n}</span>}
                  </span>
                  <span className="mt-2 block h-px bg-line">
                    <span className="block h-px bg-paper" style={{ width: `${(x.s.w! / BIGGEST[0].s.w!) * 100}%` }} />
                  </span>
                </span>
                <span className="num text-right">{x.s.w} ft</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Formats */}
      <section className="wrap">
        <SectionHead eyebrow="Premium formats" title="IMAX, Dolby Cinema, P[XL] and the rest" />
        <div className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {FORMATS.map((f) => {
            const list = ALL_SCREENS.filter((x) => formatOf(x.s) === f);
            if (!list.length) return null;
            return (
              <div key={f}>
                <h3 className="flex items-baseline justify-between border-b border-paper pb-2">
                  <span className="display text-2xl">{f}</span>
                  <span className="num text-sm text-mute">{list.length}</span>
                </h3>
                <ul>
                  {list.map((x) => (
                    <li key={`${x.ti}-${x.si}`}>
                      <Link href={hallHref(x.t, x.si)} className="row grid-cols-[minmax(0,1fr)_auto] py-2.5 text-sm">
                        <span className="truncate">
                          {x.t.n} <span className="text-mute">· {x.t.a}</span>
                        </span>
                        <span className="num text-mute">{x.s.w ? `${x.s.w} ft` : ""}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* Everything else on the slate */}
      <section className="wrap">
        <SectionHead eyebrow="Also playing" title="Big-screen trailers from this year" />
        <FilmGrid films={others} href={watchOn} />
      </section>
    </main>
  );
}

function SectionHead({ eyebrow, title, note }: { eyebrow: string; title: string; note?: string }) {
  return (
    <div className="grid gap-x-10 gap-y-3 border-t border-paper pt-5 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="display mt-2 text-[clamp(2rem,4vw,3rem)]">{title}</h2>
      </div>
      {note && <p className="max-w-[48ch] self-end text-sm text-mute">{note}</p>}
    </div>
  );
}

function FilmGrid({ films, href }: { films: typeof FILMS; href: (id: string) => string }) {
  return (
    <ul className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
      {films.map((f) => (
        <li key={f.id}>
          <Link href={href(f.id)} className="group block">
            <div className="poster">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={thumb(f.yt)} alt="" loading="lazy" decoding="async" width={320} height={180} />
            </div>
            <div className="mt-3 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="display truncate text-2xl">{f.title}</h3>
                <p className="truncate text-sm text-mute">{f.by}</p>
              </div>
              <div className="shrink-0 text-right">
                <span className="tag">{f.kind}</span>
                <p className="num mt-1 text-xs text-mute">{f.date}</p>
              </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
