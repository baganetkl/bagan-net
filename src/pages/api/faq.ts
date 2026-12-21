export const prerender = false;

type ChatMessage = { role: "user" | "assistant"; content: string };
type WorkersAI = { run(model: string, input: { messages: Array<{ role: "system" | "user" | "assistant"; content: string }> }): Promise<{ response?: string }> };

const json = (body: Record<string, unknown>, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }
});

const knowledge = [
  "BAGANNET BUSINESS FACTS",
  "Business: BaganNet (ပုဂံနက်), a travel and general service enquiry agency operating in Malaysia and Myanmar.",
  "Malaysia phone / WhatsApp / Viber: +60163449730.",
  "Myanmar phone: +959786360360.",
  "Email: contact@baganet.online.",
  "Malaysia office: Lot FF5, Bangunan Cahaya Suria, Jalan Tun Tan Siew Sin, Kuala Lumpur 50050, Malaysia.",
  "Website: https://baganet.online",
  "Services: air-ticket enquiries and ticketing assistance; travel and tours in Myanmar, Malaysia and Asian destinations; family and company travel packages; visit visa and student visa process information; passport application and renewal enquiries; employment and professional pass information including EP, PVP, Residence Pass-Talent and VP(TE).",
  "Flight prices and availability depend on airline, route, travel date and seat availability. Current fares must be verified by the team. Flight enquiry page: https://baganet.online/airticket.",
  "Tour prices depend on itinerary, season, transport, accommodation, dates and group size. Availability is confirmed individually.",
  "Visa, passport and permit eligibility, fees, documents and processing times depend on nationality, category and current official rules. Relevant government authorities make final decisions. Never promise approval or guaranteed processing time.",
  "Malaysia student visa enquiries commonly involve EMGS and the relevant education institution; requirements must be checked with them.",
  "Employment and professional pass applications depend on employer/sponsor eligibility and current immigration rules.",
  "No fixed service prices, flight prices, processing times or guaranteed approval terms are published in the supplied website content.",
  "Contact the team for a current quotation or case-specific advice. WhatsApp: https://wa.me/60163449730. Contact page: https://baganet.online/contact."
].join("\n");

export async function POST({ request, locals }: { request: Request; locals: any }) {
  if (request.headers.get("content-type")?.includes("application/json") !== true) return json({ error: "Invalid request format." }, 415);
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return json({ error: "Request origin not allowed." }, 403);
  if (Number(request.headers.get("content-length") || "0") > 12000) return json({ error: "Message is too long." }, 413);

  let body: { language?: unknown; messages?: unknown };
  try { body = await request.json() as { language?: unknown; messages?: unknown }; }
  catch { return json({ error: "Invalid request body." }, 400); }

  const language = body.language === "my" ? "my" : "en";
  if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 6) return json({ error: "Please send a valid message." }, 400);
  const messages: ChatMessage[] = [];
  for (const item of body.messages) {
    if (!item || typeof item !== "object") return json({ error: "Invalid message." }, 400);
    const role = (item as Record<string, unknown>).role, content = (item as Record<string, unknown>).content;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string" || !content.trim() || content.length > 700) return json({ error: "Invalid message." }, 400);
    messages.push({ role, content: content.trim() });
  }
  if (messages[messages.length - 1].role !== "user") return json({ error: "A user question is required." }, 400);

  const ai = (locals?.runtime?.env as { AI?: WorkersAI } | undefined)?.AI;
  if (!ai) return json({ error: "AI service is not configured." }, 503);

  const system = "You are BaganNet's website FAQ assistant. Answer using ONLY the business facts and service rules below. Do not invent prices, fees, flight schedules, availability, document checklists, legal rules, approval chances or processing times. If a fact is not listed, say it needs confirmation by the BaganNet team and offer WhatsApp +60163449730. Do not claim to have booked, submitted, checked live availability or contacted staff. For visa, passport, immigration or permit matters, make clear that relevant authorities decide and information must be verified against current official rules. Keep answers concise, practical and polite. Do not ask for passport numbers, identity documents, payment card details or other sensitive personal data in this chat. For unrelated questions, briefly explain you can help with BaganNet services. Reply in " + (language === "my" ? "Myanmar Burmese" : "English") + " only.\n\n" + knowledge;

  try {
    const result = await ai.run("@cf/meta/llama-3.1-8b-instruct", { messages: [{ role: "system", content: system }, ...messages] });
    const answer = typeof result?.response === "string" ? result.response.trim().slice(0, 1600) : "";
    if (!answer) return json({ error: "No answer returned." }, 502);
    return json({ answer });
  } catch (error) {
    console.error("BaganNet FAQ AI request failed", error instanceof Error ? error.message : "Unknown error");
    return json({ error: "AI service is temporarily unavailable." }, 502);
  }
}