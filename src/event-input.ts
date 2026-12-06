const eventTypes = [
  "Cleanup",
  "Plantation",
  "Donation",
  "Food Distribution",
  "Community Support",
];

const dhakaDateFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function todayInDhaka(): string {
  const parts = Object.fromEntries(
    dhakaDateFormat.formatToParts(new Date()).map(({ type, value }) => [type, value]),
  );

  return `${parts.year}-${parts.month}-${parts.day}`;
}

function readText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

type EventInput = {
  title: string;
  description: string;
  eventType: string;
  thumbnailUrl: string;
  location: string;
  eventDate: Date;
};

type ValidationResult =
  | { ok: true; event: EventInput }
  | { ok: false; message: string };

export function validateEventInput(body: unknown): ValidationResult {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { ok: false, message: "Send the event details as JSON." };
  }

  const fields = body as Record<string, unknown>;
  const title = readText(fields.title);
  const description = readText(fields.description);
  const eventType = readText(fields.eventType);
  const thumbnail = readText(fields.thumbnailUrl);
  const location = readText(fields.location);
  const date = readText(fields.eventDate);

  if (!title || title.length > 100) {
    return { ok: false, message: "Enter an event title of up to 100 characters." };
  }

  if (!description || description.length > 1200) {
    return { ok: false, message: "Enter a description of up to 1,200 characters." };
  }

  if (!eventTypes.includes(eventType)) {
    return { ok: false, message: "Choose an event type from the list." };
  }

  if (!location || location.length > 120) {
    return { ok: false, message: "Enter a location of up to 120 characters." };
  }

  const thumbnailUrl =
    thumbnail.length <= 2048 && URL.canParse(thumbnail) ? new URL(thumbnail) : null;

  if (
    !thumbnailUrl ||
    (thumbnailUrl.protocol !== "https:" && thumbnailUrl.protocol !== "http:")
  ) {
    return { ok: false, message: "Enter a valid HTTP or HTTPS thumbnail URL." };
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { ok: false, message: "Choose a valid event date." };
  }

  const eventDate = new Date(`${date}T00:00:00.000Z`);

  if (
    Number.isNaN(eventDate.getTime()) ||
    eventDate.toISOString().slice(0, 10) !== date
  ) {
    return { ok: false, message: "Choose a valid event date." };
  }

  if (date <= todayInDhaka()) {
    return { ok: false, message: "Choose a future date, starting from tomorrow." };
  }

  return {
    ok: true,
    event: {
      title,
      description,
      eventType,
      thumbnailUrl: thumbnailUrl.href,
      location,
      eventDate,
    },
  };
}
