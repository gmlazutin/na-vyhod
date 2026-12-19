import express, { type ErrorRequestHandler } from "express";
import type { z } from "zod";
import { Prisma } from "./generated/prisma/client";
import { schemas, type Resource } from "../lib/catalog";
import { prisma } from "./db";
import { getApiConfig } from "../lib/env";

const app = express();
app.disable("x-powered-by");
app.disable("etag");
app.use(express.json({ limit: "64kb" }));
app.use("/api", (_request, response, next) => {
  response.set("Cache-Control", "no-store");
  next();
});

function parseId(value: string) {
  const number = Number(value);
  return /^[1-9]\d*$/.test(value) && number <= 2147483647 ? number : null;
}

app.get("/api/health", async (_request, response) => {
  await prisma.$queryRaw`SELECT 1`;
  response.json({ status: "ok" });
});

type RowId = { id: number };

function registerRoutes<T>(table: Resource, schema: z.ZodType<T>, actions: {
  list: () => Promise<RowId[]>;
  find: (id: number) => Promise<RowId | null>;
  create: (data: T) => Promise<RowId>;
  update: (id: number, data: T) => Promise<RowId>;
  remove: (id: number) => Promise<RowId>;
}) {
  const path = `/api/${table}`;

  app.get(path, async (_request, response) => {
    response.json(await actions.list());
  });

  app.get(`${path}/:id`, async (request, response) => {
    const id = parseId(request.params.id);
    if (id === null) {
      response.status(400).json({ error: "Некорректный идентификатор." });
      return;
    }

    const item = await actions.find(id);
    if (!item) {
      response.status(404).json({ error: "Запись не найдена." });
      return;
    }
    response.json(item);
  });

  app.post(path, async (request, response) => {
    const parsed = schema.safeParse(request.body);
    if (!parsed.success) {
      response.status(422).json({ error: "Проверьте поля формы.", issues: parsed.error.issues });
      return;
    }

    const { id } = await actions.create(parsed.data);
    response.location(`${path}/${id}`).status(201).json({ id });
  });

  app.put(`${path}/:id`, async (request, response) => {
    const id = parseId(request.params.id);
    if (id === null) {
      response.status(400).json({ error: "Некорректный идентификатор." });
      return;
    }

    const parsed = schema.safeParse(request.body);
    if (!parsed.success) {
      response.status(422).json({ error: "Проверьте поля формы.", issues: parsed.error.issues });
      return;
    }

    await actions.update(id, parsed.data);
    response.json({ id });
  });

  app.delete(`${path}/:id`, async (request, response) => {
    const id = parseId(request.params.id);
    if (id === null) {
      response.status(400).json({ error: "Некорректный идентификатор." });
      return;
    }

    await actions.remove(id);
    response.sendStatus(204);
  });
}

const relations = { venue: true, organizer: true };
const select = { id: true };

registerRoutes("events", schemas.events, {
  list: () => prisma.event.findMany({
    include: relations,
    orderBy: [{ startsAt: "asc" }, { id: "asc" }],
  }),
  find: (id) => prisma.event.findUnique({ where: { id }, include: relations }),
  create: (data) => prisma.event.create({ data, select }),
  update: (id, data) => prisma.event.update({ where: { id }, data, select }),
  remove: (id) => prisma.event.delete({ where: { id }, select }),
});

registerRoutes("venues", schemas.venues, {
  list: () => prisma.venue.findMany({ orderBy: [{ name: "asc" }, { id: "asc" }] }),
  find: (id) => prisma.venue.findUnique({ where: { id } }),
  create: (data) => prisma.venue.create({ data, select }),
  update: (id, data) => prisma.venue.update({ where: { id }, data, select }),
  remove: (id) => prisma.venue.delete({ where: { id }, select }),
});

registerRoutes("organizers", schemas.organizers, {
  list: () => prisma.organizer.findMany({ orderBy: [{ name: "asc" }, { id: "asc" }] }),
  find: (id) => prisma.organizer.findUnique({ where: { id } }),
  create: (data) => prisma.organizer.create({ data, select }),
  update: (id, data) => prisma.organizer.update({ where: { id }, data, select }),
  remove: (id) => prisma.organizer.delete({ where: { id }, select }),
});

app.use("/api", (_request, response) => {
  response.status(404).json({ error: "Маршрут API не найден." });
});

const reportError: ErrorRequestHandler = (error, request, response, _next) => {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
    response.status(404).json({ error: "Запись не найдена." });
    return;
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
    if (request.method === "DELETE") {
      response.status(409).json({ error: "Запись используется в событиях. Сначала измените эти события." });
      return;
    }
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
const { port, baseUrl } = getApiConfig();
app.listen(port, () => console.log(`API: ${baseUrl}`));
