import { Router } from "express";
import { ObjectId, type WithId } from "mongodb";

import { db } from "./db.ts";
import { todayInDhaka } from "./event-input.ts";

type EventDocument = {
  title: string;
  description: string;
  eventType: string;
  location: string;
  thumbnailUrl: string;
  eventDate: Date;
};

const summaryFields = {
  _id: 1,
  title: 1,
  eventType: 1,
  location: 1,
  thumbnailUrl: 1,
  eventDate: 1,
};

function toEventSummary(event: WithId<EventDocument>) {
  return {
    id: event._id.toHexString(),
    title: event.title,
    eventType: event.eventType,
    location: event.location,
    thumbnailUrl: event.thumbnailUrl,
    eventDate: event.eventDate.toISOString().slice(0, 10),
  };
}

export const publicEventsRouter = Router();

publicEventsRouter.get("/", async (_request, response) => {
  const firstDate = new Date(`${todayInDhaka()}T00:00:00.000Z`);

  try {
    const events = await db
      .collection<EventDocument>("events")
      .find(
        { eventDate: { $gte: firstDate } },
        { projection: summaryFields },
      )
      .sort({ eventDate: 1, _id: 1 })
      .toArray();

    response.json({ events: events.map(toEventSummary) });
  } catch (error) {
    console.error("Could not load upcoming events:", error);
    response.status(500).json({ message: "Could not load upcoming events." });
  }
});

publicEventsRouter.get("/:id", async (request, response) => {
  const { id } = request.params;

  if (!/^[a-f0-9]{24}$/i.test(id)) {
    response.status(404).json({ message: "Event not found." });
    return;
  }

  try {
    const event = await db.collection<EventDocument>("events").findOne(
      { _id: new ObjectId(id) },
      { projection: { ...summaryFields, description: 1 } },
    );

    if (!event) {
      response.status(404).json({ message: "Event not found." });
      return;
    }

    response.json({
      event: {
        ...toEventSummary(event),
        description: event.description,
      },
    });
  } catch (error) {
    console.error("Could not load event details:", error);
    response.status(500).json({ message: "Could not load event details." });
  }
});
