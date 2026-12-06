import { Router } from "express";

import { db } from "./db.ts";
import { validateEventInput } from "./event-input.ts";

export const memberEventsRouter = Router();

memberEventsRouter.post("/", async (request, response) => {
  const result = validateEventInput(request.body);

  if (!result.ok) {
    response.status(400).json({ message: result.message });
    return;
  }

  const member: { id: string; email: string } = response.locals.member;

  try {
    const inserted = await db.collection("events").insertOne({
      ...result.event,
      creatorId: member.id,
      creatorEmail: member.email,
      createdAt: new Date(),
    });

    response.status(201).json({
      message: "Event created successfully.",
      eventId: inserted.insertedId.toHexString(),
    });
  } catch (error) {
    console.error("Could not create event:", error);
    response.status(500).json({
      message: "Could not save the event. Please try again.",
    });
  }
});