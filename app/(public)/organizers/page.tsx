import { catalogSchema } from "@/lib/catalog";
import { fetchRecord } from "@/lib/public-api";

export const dynamic = "force-dynamic";

export default async function OrganizersPage() {
  const organizers = await fetchRecord("organizers", catalogSchema.shape.organizers);
  return <section className="inner-page">
    <h1 className="directory-title">Организаторы<span>.</span></h1>
    {organizers?.length ? <div className="directory-grid">
      {organizers.map((organizer) => <article id={`organizer-${organizer.id}`} key={organizer.id}>
        <h2>{organizer.name}</h2><p>{organizer.description}</p>
      </article>)}
    </div> : <p className="notice">Организаторов пока нет.</p>}
  </section>;
}
