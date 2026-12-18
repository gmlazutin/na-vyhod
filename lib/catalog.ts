import { z } from "zod";

export const categories = {
  music: "Музыка",
  art: "Выставки",
  cinema: "Кино",
  other: "Другое",
} as const;

const name = z.string().trim().min(2, "Введите хотя бы два символа").max(120);
const description = z.string().trim().min(1, "Добавьте описание").max(2500);
const id = z.number().int().positive().max(2147483647);

export const schemas = {
  events: z.object({
    title: name,
    description,
    category: z.enum(["music", "art", "cinema", "other"]),
    startsAt: z.iso.datetime({ offset: true }),
    venueId: id,
    organizerId: id,
  }).strict(),
  venues: z.object({
    name,
    address: z.string().trim().min(3, "Укажите адрес").max(240),
    description,
  }).strict(),
  organizers: z.object({ name, description }).strict(),
};

export type Resource = keyof typeof schemas;
export type Venue = z.infer<typeof schemas.venues> & { id: number };
export type Organizer = z.infer<typeof schemas.organizers> & { id: number };
export type EventItem = z.infer<typeof schemas.events> & {
  id: number;
  venue: Venue;
  organizer: Organizer;
};

export type Catalog = { events: EventItem[]; venues: Venue[]; organizers: Organizer[] };

export const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
  timeZone: "Europe/Moscow",
  day: "numeric",
  month: "long",
});

export const timeFormatter = new Intl.DateTimeFormat("ru-RU", {
  timeZone: "Europe/Moscow",
  hour: "2-digit",
  minute: "2-digit",
});

export function eventDate(startsAt: string) {
  const date = new Date(startsAt);
  return `${dateFormatter.format(date)} · ${timeFormatter.format(date)}`;
}
