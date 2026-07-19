import { Composer } from "grammy";
import type { Ctx } from "../bot.js";
import { registerMainMenuItem, inlineButton, inlineKeyboard } from "../toolkit/index.js";
import {
  getOrCreateUser,
  hasRedeemedToday,
  getActiveCode,
  redeemCode,
} from "../storage.js";

registerMainMenuItem({ label: "🎟 Redeem Code", data: "redeem:start", order: 10 });

const composer = new Composer<Ctx>();

composer.callbackQuery("redeem:start", async (ctx) => {
  await ctx.answerCallbackQuery();
  const userId = ctx.from?.id;
  if (!userId) return;

  const user = getOrCreateUser(userId, ctx.from?.username);

  if (hasRedeemedToday(user)) {
    const remaining = Math.ceil(
      (24 * 60 * 60 * 1000 - (Date.now() - (user.lastRedemption ?? 0))) / (60 * 60 * 1000),
    );
    await ctx.editMessageText(
      `You've already redeemed a code today. Try again in ${remaining}h.`,
      { reply_markup: inlineKeyboard([[inlineButton("⬅️ Back to menu", "menu:main")]]) },
    );
    return;
  }

  const code = getActiveCode();
  if (!code) {
    await ctx.editMessageText(
      "No codes available right now. Check back later!",
      { reply_markup: inlineKeyboard([[inlineButton("⬅️ Back to menu", "menu:main")]]) },
    );
    return;
  }

  const remaining = code.totalUses - code.usedBy.length;
  const hoursLeft = Math.max(0, Math.ceil((code.expiresAt - Date.now()) / (60 * 60 * 1000)));

  await ctx.editMessageText(
    `🎟 Available Code\n\n` +
      `Code: ${code.code}\n` +
      `Uses left: ${remaining}\n` +
      `Expires in: ${hoursLeft}h\n\n` +
      `Tap below to redeem.`,
    {
      reply_markup: inlineKeyboard([
        [inlineButton("✅ Redeem this code", `redeem:confirm:${code.code}`)],
        [inlineButton("⬅️ Back to menu", "menu:main")],
      ]),
    },
  );
});

composer.callbackQuery(/^redeem:confirm:(.+)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  const userId = ctx.from?.id;
  if (!userId) return;

  const codeStr = ctx.match?.[1];
  if (!codeStr) return;

  const result = redeemCode(codeStr, userId);
  const user = getOrCreateUser(userId);
  const remaining = Math.max(0, 1 - user.redemptions);

  if (result.ok) {
    await ctx.editMessageText(
      `✅ ${result.message}\n\nYou can redeem ${remaining} more code(s) today.`,
      { reply_markup: inlineKeyboard([[inlineButton("⬅️ Back to menu", "menu:main")]]) },
    );
  } else {
    await ctx.editMessageText(
      `❌ ${result.message}`,
      { reply_markup: inlineKeyboard([[inlineButton("⬅️ Back to menu", "menu:main")]]) },
    );
  }
});

export default composer;
