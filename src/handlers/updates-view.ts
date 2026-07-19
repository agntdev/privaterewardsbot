import { Composer } from "grammy";
import type { Ctx } from "../bot.js";
import { registerMainMenuItem, inlineButton, inlineKeyboard } from "../toolkit/index.js";
import { getLatestUpdates } from "../storage.js";

registerMainMenuItem({ label: "📊 Trading Updates", data: "updates:view", order: 30 });

const composer = new Composer<Ctx>();

composer.callbackQuery("updates:view", async (ctx) => {
  await ctx.answerCallbackQuery();

  const updates = getLatestUpdates(5);

  if (updates.length === 0) {
    await ctx.editMessageText(
      "📊 No trading updates yet. Check back during market hours.",
      { reply_markup: inlineKeyboard([[inlineButton("⬅️ Back to menu", "menu:main")]]) },
    );
    return;
  }

  const lines = updates.map((u, i) => {
    const time = new Date(u.timestamp).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
    return `${i + 1}. ${u.title} (${time})\n${u.body}`;
  });

  await ctx.editMessageText(
    `📊 Latest Trading Updates\n\n${lines.join("\n\n")}`,
    { reply_markup: inlineKeyboard([[inlineButton("⬅️ Back to menu", "menu:main")]]) },
  );
});

export default composer;
