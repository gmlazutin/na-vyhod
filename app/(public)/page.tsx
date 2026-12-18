import { categories, eventDate, type EventItem } from "@/lib/catalog";
import { fetchRecord } from "@/lib/public-api";

export const dynamic = "force-dynamic";
type Category = EventItem["category"];

export default async function Home({ searchParams }: {
  searchParams: Promise<{ category?: string | string[] }>;
}) {
  const [events, params] = await Promise.all([fetchRecord<EventItem[]>("events"), searchParams]);
  const catalog = events ?? [];
  const category = params.category;
  const active = typeof category === "string" && Object.hasOwn(categories, category) ? category as Category : null;
  const visible = catalog.filter((event) => !active || event.category === active);
  const featured = catalog[0];

  return <>
    <section className="intro" aria-labelledby="main-title">
      <div>
        <p className="location"><span aria-hidden="true" /> Нижний Новгород</p>
        <h1 id="main-title">Городская<br />афиша<span>.</span></h1>
        <p className="intro-copy">Концерты, выставки и кино.<br />Выбирайте, куда пойти в Нижнем.</p>
      </div>
      {featured && <a className={`feature poster-${featured.category}`} href={`/events/${featured.id}`}>
        <span className="feature-label">{categories[featured.category]}</span>
        <div className="feature-caption">
          <div><p>{eventDate(featured.startsAt)}</p><h2>{featured.title}</h2></div>
          <span className="round-arrow" aria-hidden="true">↗</span>
        </div>
      </a>}
    </section>

    <section id="events" className="events-section" aria-labelledby="events-title">
      <div className="section-heading">
        <h2 id="events-title">События</h2>
        <nav className="filters" aria-label="Категории событий">
          <a href="/#events" aria-current={!active ? "true" : undefined}>Все</a>
          {Object.entries(categories).map(([key, title]) =>
            <a key={key} href={`/?category=${key}#events`} aria-current={active === key ? "true" : undefined}>{title}</a>
          )}
        </nav>
      </div>
      {visible.length ? <div className="event-grid">
        {visible.map((event) => <a className="event-card" href={`/events/${event.id}`} key={event.id}>
          <div className={`card-image poster-${event.category}`}><span>{categories[event.category]}</span></div>
          <div className="event-body">
            <time dateTime={event.startsAt}>{eventDate(event.startsAt)}</time>
            <h3>{event.title}</h3>
            <p>{event.venue.name}</p>
            <span className="card-arrow" aria-hidden="true">↗</span>
          </div>
        </a>)}
      </div> : <p className="notice">{active ? "В этой категории пока нет событий." : "В афише пока нет событий."}</p>}
    </section>
  </>;
}
