import { Composer } from "grammy";
import type { Ctx } from "../bot.js";
import { registerMainMenuItem, inlineButton, inlineKeyboard } from "../toolkit/index.js";
import { getOrCreateUser, getBoostRequests } from "../storage.js";

registerMainMenuItem({ label: "📋 My Activity", data: "activity:view", order: 40 });

const composer = new Composer<Ctx>();

composer.callbackQuery("activity:view", async (ctx) => {
  await ctx.answerCallbackQuery();
  const userId = ctx.from?.id;
  if (!userId) return;

  const user = getOrCreateUser(userId, ctx.from?.username);
  const myBoosts = getBoostRequests().filter((b) => b.userId === userId);
  const pendingBoosts = myBoosts.filter((b) => b.status === "pending").length;

  const lines = [
    `📋 Your Activity`,
    ``,
    `🎟 Redemptions: ${user.redemptions}`,
    `🚀 Boost requests used: ${user.boostsUsed}/${user.boostQuota}`,
    `⏳ Pending boosts: ${pendingBoosts}`,
  ];

  if (myBoosts.length > 0) {
    lines.push(``, `Recent boosts:`);
    for (const b of myBoosts.slice(-3)) {
      lines.push(`  • ${b.amount} followers → @${b.handle} (${b.status})`);
    }
  }

  await ctx.editMessageText(lines.join("\n"), {
    reply_markup: inlineKeyboard([[inlineButton("⬅️ Back to menu", "menu:main")]]),
  });
});

export default composer;
