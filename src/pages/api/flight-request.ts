export const prerender = false;

type EmailBinding = {
  send(message: {
    from: string;
    to: string;
    replyTo?: string;
    subject: string;
    text: string;
    html: string;
  }): Promise<{ messageId: string }>;
};

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });

const clean = (value: unknown, max = 300) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char] as string);

export async function POST({ request, locals }: { request: Request; locals: any }) {
  if (request.headers.get("content-type")?.includes("application/json") !== true) {
    return json({ error: "Invalid request format." }, 415);
  }

  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return json({ error: "Request origin not allowed." }, 403);
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return json({ error: "Invalid request body." }, 400);
  }

  // Quiet honeypot field for basic bot filtering.
  if (clean(body.website, 200)) return json({ ok: true });

  const tripType = clean(body.tripType, 30);
  const originCity = clean(body.origin, 100);
  const destination = clean(body.destination, 100);
  const depart = clean(body.depart, 10);
  const returnDate = clean(body.return, 10);
  const customer = clean(body.customer, 120);
  const email = clean(body.email, 254).toLowerCase();
  const phone = clean(body.phone, 40);
  const airline = clean(body.airline, 100);
  const cabin = clean(body.cabin, 40);
  const adults = clean(body.adults, 2);
  const children = clean(body.children, 2);
  const infants = clean(body.infants, 2);
  const notes = clean(body.notes, 1000);

  if (!["Return", "One way", "Multi-city"].includes(tripType) ||
      !originCity || !destination || !depart || !customer || !phone ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(depart) ||
      (tripType === "Return" && !/^\d{4}-\d{2}-\d{2}$/.test(returnDate)) ||
      !["1", "2", "3", "4", "5", "6"].includes(adults) ||
      !["0", "1", "2", "3", "4"].includes(children) ||
      !["0", "1", "2"].includes(infants) ||
      !["Economy", "Premium Economy", "Business", "First"].includes(cabin)) {
    return json({ error: "Please check the required fields and try again." }, 400);
  }

  const emailBinding = (locals?.runtime?.env as { EMAIL?: EmailBinding } | undefined)?.EMAIL;
  if (!emailBinding) {
    return json({ error: "Email service is not configured yet. Please email contact@baganet.online." }, 503);
  }

  const lines = [
    "New BaganNet flight booking request",
    "",
    `Trip type: ${tripType}`,
    `From: ${originCity}`,
    `To: ${destination}`,
    `Departure: ${depart}`,
    `Return: ${tripType === "Return" ? returnDate : "Not applicable"}`,
    `Adults: ${adults}`,
    `Children: ${children}`,
    `Infants: ${infants}`,
    `Cabin: ${cabin}`,
    `Preferred airline: ${airline || "No preference"}`,
    "",
    `Customer: ${customer}`,
    `Customer email: ${email}`,
    `Phone / WhatsApp: ${phone}`,
    `Additional requests: ${notes || "None"}`,
  ];

  const html = `<h2>New BaganNet flight booking request</h2><table cellpadding="7" cellspacing="0" border="0">${lines
    .filter(Boolean)
    .map((line) => {
      const split = line.indexOf(": ");
      return split > -1
        ? `<tr><th align="left">${escapeHtml(line.slice(0, split))}</th><td>${escapeHtml(line.slice(split + 2))}</td></tr>`
        : `<tr><td colspan="2"><strong>${escapeHtml(line)}</strong></td></tr>`;
    }).join("")}</table><p>Reply directly to this email to contact the customer.</p>`;

  try {
    const sent = await emailBinding.send({
      from: "bookings@baganet.online",
      to: "contact@baganet.online",
      replyTo: email,
      subject: `Flight request: ${originCity} → ${destination} | ${customer}`,
      text: lines.join("\n"),
      html,
    });
    return json({ ok: true, reference: sent.messageId });
  } catch (error) {
    // Avoid exposing provider details or customer data to the browser.
    console.error("Flight request email failed", error instanceof Error ? error.message : "Unknown error");
    return json({ error: "We could not send your request right now. Please email contact@baganet.online." }, 502);
  }
}
