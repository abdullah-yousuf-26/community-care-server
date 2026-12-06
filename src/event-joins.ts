import { Router } from "express";
import { MongoServerError, ObjectId } from "mongodb";

import { db } from "./db.ts";
import { todayInDhaka } from "./event-input.ts";

type Member = {
  id: string;
  email: string;
};

type EventJoin = {
  _id: string;
  eventId: ObjectId;
  userId: string;
  userEmail: string;
  joinedAt: Date;
};

const joins = db.collection<EventJoin>("event_joins");

function readEventId(id: string): ObjectId | null {
  return /^[a-f0-9]{24}$/i.test(id) ? new ObjectId(id) : null;
}

function joinId(eventId: ObjectId, userId: string): string {
  return `${eventId.toHexString()}:${userId}`;
}

export const eventJoinsRouter = Router();

eventJoinsRouter.get("/:id/join", async (request, response) => {
  response.set("Cache-Control", "no-store");

  const eventId = readEventId(request.params.id);

  if (!eventId) {
    response.status(404).json({ message: "Event not found." });
    return;
  }

  const member: Member = response.locals.member;

  try {
    const signup = await joins.findOne(
      { _id: joinId(eventId, member.id) },
      { projection: { _id: 1 } },
    );

    response.json({ joined: Boolean(signup) });
  } catch (error) {
    console.error("Could not check event signup:", error);
    response.status(500).json({ message: "Could not check your signup." });
  }
});

eventJoinsRouter.post("/:id/join", async (request, response) => {
  const eventId = readEventId(request.params.id);

  if (!eventId) {
    response.status(404).json({ message: "Event not found." });
    return;
  }

  const member: Member = response.locals.member;

  try {
    const event = await db.collection<{ eventDate: Date }>("events").findOne(
      { _id: eventId },
      { projection: { eventDate: 1 } },
    );

    if (!event) {
      response.status(404).json({ message: "Event not found." });
      return;
    }

    const firstDate = new Date(`${todayInDhaka()}T00:00:00.000Z`);

    if (event.eventDate.getTime() < firstDate.getTime()) {
      response.status(409).json({ message: "This event has already passed." });
      return;
    }

    await joins.insertOne({
      _id: joinId(eventId, member.id),
      eventId,
      userId: member.id,
      userEmail: member.email,
      joinedAt: new Date(),
    });

    response.status(201).json({
      joined: true,
      message: "You joined the event.",
    });
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      response.json({
        joined: true,
        message: "You already joined this event.",
      });
      return;
    }

    console.error("Could not join event:", error);
    response.status(500).json({ message: "Could not join the event. Please try again." });
  }
});

type JoinedEventRow = {
  id: ObjectId;
  title: string;
  eventType: string;
  location: string;
  thumbnailUrl: string;
  eventDate: Date;
};

eventJoinsRouter.get("/joined", async (_request, response) => {
  response.set("Cache-Control", "no-store");

  const member: Member = response.locals.member;

  try {
    const events = await joins.aggregate<JoinedEventRow>([
      { $match: { userId: member.id } },
      {
        $lookup: {
          from: "events",
          localField: "eventId",
          foreignField: "_id",
          as: "event",
        },
      },
      { $unwind: "$event" },
      { $sort: { "event.eventDate": 1, "event._id": 1 } },
      {
        $project: {
          _id: 0,
          id: "$event._id",
          title: "$event.title",
          eventType: "$event.eventType",
          location: "$event.location",
          thumbnailUrl: "$event.thumbnailUrl",
          eventDate: "$event.eventDate",
        },
      },
    ]).toArray();

    response.json({
      events: events.map((event) => ({
        ...event,
        id: event.id.toHexString(),
        eventDate: event.eventDate.toISOString().slice(0, 10),
      })),
    });
  } catch (error) {
    console.error("Could not load joined events:", error);
    response.status(500).json({ message: "Could not load your joined events." });
  }
});
