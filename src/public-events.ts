import { Router } from "express";

import { db } from "./db.ts";
import { todayInDhaka } from "./event-input.ts";

type EventDocument = {
  title: string;
  eventType: string;
  location: string;
  thumbnailUrl: string;
  eventDate: Date;
};

export const publicEventsRouter = Router();

publicEventsRouter.get("/", async (_request, response) => {
  const firstDate = new Date(`${todayInDhaka()}T00:00:00.000Z`);

  try {
    const events = await db
      .collection<EventDocument>("events")
      .find(
        { eventDate: { $gte: firstDate } },
        {
          projection: {
            _id: 1,
            title: 1,
            eventType: 1,
            location: 1,
            thumbnailUrl: 1,
            eventDate: 1,
          },
        },
      )
      .sort({ eventDate: 1, _id: 1 })
      .toArray();

    response.json({
      events: events.map((event) => ({
        id: event._id.toHexString(),
        title: event.title,
        eventType: event.eventType,
        location: event.location,
        thumbnailUrl: event.thumbnailUrl,
        eventDate: event.eventDate.toISOString().slice(0, 10),
      })),
    });
  } catch (error) {
    console.error("Could not load upcoming events:", error);
    response.status(500).json({ message: "Could not load upcoming events." });
  }
});
