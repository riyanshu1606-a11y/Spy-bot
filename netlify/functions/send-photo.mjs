
export default async (request) => {
  if (request.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  try {
    const { photo, consent } = await request.json();

    if (consent !== true || typeof photo !== "string") {
      return new Response("Consent required", { status: 400 });
    }

    const match = photo.match(/^data:image\/jpeg;base64,(.+)$/);

    if (!match) {
      return new Response("Invalid image", { status: 400 });
    }

    const image = Buffer.from(match[1], "base64");

    if (image.length > 3 * 1024 * 1024) {
      return new Response("Image too large", { status: 413 });
    }

    const token = process.env.BOT_TOKEN;
    const chatId = process.env.CHAT_ID;

    if (!token || !chatId) {
      return new Response("Server configuration missing", { status: 500 });
    }

    const form = new FormData();
    form.append("chat_id", chatId);
    form.append(
      "photo",
      new Blob([image], { type: "image/jpeg" }),
      "photo.jpg"
    );
    form.append("caption", "User-confirmed camera prank photo.");

    const result = await fetch(
      `https://api.telegram.org/bot${token}/sendPhoto`,
      { method: "POST", body: form }
    );

    const data = await result.json();

    if (!result.ok || !data.ok) {
      return new Response("Telegram delivery failed", { status: 502 });
    }

    return Response.json({ success: true });

  } catch (error) {
    return new Response("Request failed", { status: 500 });
  }
};
