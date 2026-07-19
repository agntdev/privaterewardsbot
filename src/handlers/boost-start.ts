import { Composer } from "grammy";
import type { Ctx } from "../bot.js";
import { registerMainMenuItem, inlineButton, inlineKeyboard } from "../toolkit/index.js";
import {
  getOrCreateUser,
  createBoostRequest,
  getBoostRequests,
} from "../storage.js";

registerMainMenuItem({ label: "🚀 IG Boost", data: "boost:start", order: 20 });

const BOOST_SIZES = [
  { label: "100 followers", amount: 100 },
  { label: "500 followers", amount: 500 },
  { label: "1,000 followers", amount: 1000 },
];

const composer = new Composer<Ctx>();

composer.callbackQuery("boost:start", async (ctx) => {
  await ctx.answerCallbackQuery();
  const userId = ctx.from?.id;
  if (!userId) return;

  const user = getOrCreateUser(userId, ctx.from?.username);
  if (user.boostsUsed >= user.boostQuota) {
    await ctx.editMessageText(
      "You've used all your boost requests for now. Contact an admin for more.",
      { reply_markup: inlineKeyboard([[inlineButton("⬅️ Back to menu", "menu:main")]]) },
    );
    return;
  }

  const remaining = user.boostQuota - user.boostsUsed;
  const keyboard = inlineKeyboard([
    ...BOOST_SIZES.map((s) => [
      inlineButton(s.label, `boost:size:${s.amount}`),
    ]),
    [inlineButton("⬅️ Back to menu", "menu:main")],
  ]);

  ctx.session.step = "awaiting_boost_handle";
  await ctx.editMessageText(
    `🚀 Instagram Boost\n\n` +
      `You have ${remaining} boost request(s) remaining.\n\n` +
      `Send your Instagram handle (or skip by tapping a size below):`,
    { reply_markup: keyboard },
  );
});

composer.callbackQuery(/^boost:size:(\d+)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  const userId = ctx.from?.id;
  if (!userId) return;

  const amount = parseInt(ctx.match?.[1] ?? "0", 10);
  if (!amount) return;

  const user = getOrCreateUser(userId, ctx.from?.username);
  if (user.boostsUsed >= user.boostQuota) {
    await ctx.editMessageText(
      "You've used all your boost requests for now.",
      { reply_markup: inlineKeyboard([[inlineButton("⬅️ Back to menu", "menu:main")]]) },
    );
    return;
  }

  const handle = ctx.session.boostHandle || "N/A";
  const req = createBoostRequest(userId, handle, amount);
  user.boostsUsed++;

  ctx.session.step = undefined;
  ctx.session.boostHandle = undefined;

  await ctx.editMessageText(
    `✅ Boost request submitted!\n\n` +
      `Handle: @${handle}\n` +
      `Size: ${amount.toLocaleString()} followers\n` +
      `Request ID: ${req.id}\n\n` +
      `We'll notify you when it's processed.`,
    { reply_markup: inlineKeyboard([[inlineButton("⬅️ Back to menu", "menu:main")]]) },
  );
});

composer.on("message:text", async (ctx, next) => {
  if (ctx.session.step !== "awaiting_boost_handle") return next();

  const text = ctx.message.text.trim();
  if (text.startsWith("/")) return next();

  const handle = text.replace(/^@/, "");
  ctx.session.boostHandle = handle;
  ctx.session.step = undefined;

  const user = getOrCreateUser(ctx.from?.id, ctx.from?.username);
  const remaining = user.boostQuota - user.boostsUsed;
  const keyboard = inlineKeyboard([
    ...BOOST_SIZES.map((s) => [
      inlineButton(s.label, `boost:size:${s.amount}`),
    ]),
    [inlineButton("⬅️ Back to menu", "menu:main")],
  ]);

  await ctx.reply(
    `Got it — @${handle}. Now pick a boost size:`,
    { reply_markup: keyboard },
  );
});

export default composer;
