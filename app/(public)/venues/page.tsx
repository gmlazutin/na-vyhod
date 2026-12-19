import { catalogSchema } from "@/lib/catalog";
import { fetchRecord } from "@/lib/public-api";

export const dynamic = "force-dynamic";

export default async function VenuesPage() {
  const venues = await fetchRecord("venues", catalogSchema.shape.venues);
  return <section className="inner-page">
    <h1 className="directory-title">Площадки<span>.</span></h1>
    {venues?.length ? <div className="directory-grid">
      {venues.map((venue) => <article id={`venue-${venue.id}`} key={venue.id}>
        <h2>{venue.name}</h2><p className="address">{venue.address}</p><p>{venue.description}</p>
      </article>)}
    </div> : <p className="notice">Площадок пока нет.</p>}
  </section>;
}
