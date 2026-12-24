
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

    const chatIds = [
      process.env.CHAT_ID,
      process.env.CHAT_ID_2
    ].filter(Boolean);

    if (!token || chatIds.length === 0) {
      return new Response("Server configuration missing", {
        status: 500
      });
    }

    const results = await Promise.all(
      chatIds.map(async (chatId) => {
        const form = new FormData();

        form.append("chat_id", chatId);
        form.append(
          "photo",
          new Blob([image], { type: "image/jpeg" }),
          "photo.jpg"
        );

        form.append(
          "caption",
          "User-confirmed camera photo."
        );

        const response = await fetch(
          `https://api.telegram.org/bot${token}/sendPhoto`,
          {
            method: "POST",
            body: form
          }
        );

        const data = await response.json();

        return {
          success: response.ok && data.ok === true
        };
      })
    );

    const successCount = results.filter(
      result => result.success
    ).length;

    return Response.json({
      success: successCount > 0,
      total: chatIds.length,
      delivered: successCount,
      failed: chatIds.length - successCount
    });

  } catch (error) {
    return new Response("Request failed", { status: 500 });
  }
};
