import { notFound } from "next/navigation";
import { categories, eventDate, eventSchema, idParamSchema } from "@/lib/catalog";
import { fetchRecord } from "@/lib/public-api";

export const dynamic = "force-dynamic";

export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const id = idParamSchema.safeParse((await params).id);
  if (!id.success) notFound();
  const event = await fetchRecord(`events/${id.data}`, eventSchema);
  if (!event) notFound();

  return <article className="inner-page">
    <a className="back-link" href="/#events">← Все события</a>
    <div className={`detail-poster poster-${event.category}`}>
      <div className="detail-caption">
        <p>{categories[event.category]} <span>·</span> <time dateTime={event.startsAt}>{eventDate(event.startsAt)}</time></p>
        <h1>{event.title}</h1>
      </div>
    </div>
    <div className="detail-info">
      <section><h2>О событии</h2><p>{event.description}</p></section>
      <div className="event-links">
        <section>
          <h2>Площадка</h2>
          <a href={`/venues#venue-${event.venue.id}`}>{event.venue.name} ↗</a>
          <p>{event.venue.address}</p>
        </section>
        <section>
          <h2>Организатор</h2>
          <a href={`/organizers#organizer-${event.organizer.id}`}>{event.organizer.name} ↗</a>
        </section>
      </div>
    </div>
  </article>;
}
