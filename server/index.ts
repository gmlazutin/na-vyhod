import express, { type ErrorRequestHandler } from "express";
import { schemas, type Resource } from "../lib/catalog";
import { pool } from "./db";

const app = express();
app.disable("x-powered-by");
app.disable("etag");
app.use(express.json({ limit: "64kb" }));
app.use("/api", (_request, response, next) => {
  response.set("Cache-Control", "no-store");
  next();
});

// SQL identifiers come exclusively from this fixed map. Request values are parameters.
const resources = {
  events: {
    columns: ["title", "description", "category", "starts_at", "venue_id", "organizer_id"],
    select: `SELECT e.id, e.title, e.description, e.category, e.starts_at AS "startsAt",
      e.venue_id AS "venueId", e.organizer_id AS "organizerId",
      row_to_json(v) AS venue, row_to_json(o) AS organizer
      FROM events e JOIN venues v ON v.id = e.venue_id
      JOIN organizers o ON o.id = e.organizer_id`,
    where: "e.id",
    order: "e.starts_at, e.id",
  },
  venues: {
    columns: ["name", "address", "description"],
    select: "SELECT id, name, address, description FROM venues",
    where: "id",
    order: "name, id",
  },
  organizers: {
    columns: ["name", "description"],
    select: "SELECT id, name, description FROM organizers",
    where: "id",
    order: "name, id",
  },
} satisfies Record<Resource, { columns: string[]; select: string; where: string; order: string }>;

const fields = {
  starts_at: "startsAt",
  venue_id: "venueId",
  organizer_id: "organizerId",
};

function parseId(value: string) {
  const number = Number(value);
  return /^[1-9]\d*$/.test(value) && number <= 2147483647 ? number : null;
}

app.get("/api/health", async (_request, response) => {
  await pool.query("SELECT 1");
  response.json({ status: "ok" });
});

for (const table of Object.keys(resources) as Resource[]) {
  const { columns, select, where, order } = resources[table];
  const path = `/api/${table}`;
  const parameters = columns.map((_, index) => `$${index + 1}`);
  const assignments = columns.map((column, index) => `${column} = ${parameters[index]}`);
  const find = `${select} WHERE ${where} = $1`;

  app.get(path, async (_request, response) => {
    const result = await pool.query(`${select} ORDER BY ${order}`);
    response.json(result.rows);
  });

  app.get(`${path}/:id`, async (request, response) => {
    const id = parseId(request.params.id);
    if (id === null) {
      response.status(400).json({ error: "Некорректный идентификатор." });
      return;
    }

    const result = await pool.query(find, [id]);
    if (!result.rows[0]) {
      response.status(404).json({ error: "Запись не найдена." });
      return;
    }
    response.json(result.rows[0]);
  });

  app.post(path, async (request, response) => {
    const parsed = schemas[table].safeParse(request.body);
    if (!parsed.success) {
      response.status(422).json({ error: "Проверьте поля формы.", issues: parsed.error.issues });
      return;
    }

    const data: Record<string, string | number> = parsed.data;
    const values = columns.map((column) => data[fields[column as keyof typeof fields] ?? column]);
    const result = await pool.query(
      `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${parameters.join(", ")}) RETURNING id`,
      values,
    );
    const { id } = result.rows[0];
    response.location(`${path}/${id}`).status(201).json({ id });
  });

  app.put(`${path}/:id`, async (request, response) => {
    const id = parseId(request.params.id);
    if (id === null) {
      response.status(400).json({ error: "Некорректный идентификатор." });
      return;
    }

    const parsed = schemas[table].safeParse(request.body);
    if (!parsed.success) {
      response.status(422).json({ error: "Проверьте поля формы.", issues: parsed.error.issues });
      return;
    }

    const data: Record<string, string | number> = parsed.data;
    const values = columns.map((column) => data[fields[column as keyof typeof fields] ?? column]);
    const result = await pool.query(
      `UPDATE ${table} SET ${assignments.join(", ")} WHERE id = $${values.length + 1} RETURNING id`,
      [...values, id],
    );
    if (!result.rows[0]) {
      response.status(404).json({ error: "Запись не найдена." });
      return;
    }
    response.json({ id });
  });

  app.delete(`${path}/:id`, async (request, response) => {
    const id = parseId(request.params.id);
    if (id === null) {
      response.status(400).json({ error: "Некорректный идентификатор." });
      return;
    }

    try {
      const result = await pool.query(`DELETE FROM ${table} WHERE id = $1`, [id]);
      if (!result.rowCount) {
        response.status(404).json({ error: "Запись не найдена." });
        return;
      }
      response.sendStatus(204);
    } catch (error) {
      if ((error as { code?: string }).code !== "23503") throw error;
      response.status(409).json({ error: "Запись используется в событиях. Сначала измените эти события." });
    }
  });
}

app.use("/api", (_request, response) => {
  response.status(404).json({ error: "Маршрут API не найден." });
});

const reportError: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error.code === "23503") {
    response.status(422).json({ error: "Выбранная площадка или организатор не существует." });
    return;
  }
  if (error.type === "entity.parse.failed" || error.type === "entity.too.large") {
    response.status(error.status).json({ error: "Проверьте формат и размер запроса." });
    return;
  }
  console.error(error);
  response.status(500).json({ error: "Сервер не смог обработать запрос." });
};

app.use(reportError);
app.listen(4000, "127.0.0.1", () => console.log("API: http://127.0.0.1:4000/api"));
