import { Composer } from "grammy";
import type { Ctx } from "../bot.js";
import { inlineButton, inlineKeyboard } from "../toolkit/index.js";
import {
  isAdmin,
  getInvitedIds,
  addInvite,
  removeInvite,
  listCodes,
  createCode,
  getBoostRequests,
  updateBoostStatus,
  getLatestUpdates,
  createTradingUpdate,
} from "../storage.js";

const composer = new Composer<Ctx>();

composer.command("admin", async (ctx) => {
  const userId = ctx.from?.id;
  if (!userId || !isAdmin(userId)) {
    await ctx.reply("⛔ Admin access required.");
    return;
  }

  await ctx.reply(
    "🔧 Admin Panel\n\nPick an option below:",
    {
      reply_markup: inlineKeyboard([
        [inlineButton("👥 Manage invites", "admin:invites")],
        [inlineButton("🎟 Manage codes", "admin:codes")],
        [inlineButton("🚀 Boost queue", "admin:boosts")],
        [inlineButton("📊 Post update", "admin:post")],
      ]),
    },
  );
});

composer.callbackQuery("admin:invites", async (ctx) => {
  await ctx.answerCallbackQuery();
  const userId = ctx.from?.id;
  if (!userId || !isAdmin(userId)) return;

  const ids = getInvitedIds();
  const list = ids.length > 0 ? ids.map((id) => `• ${id}`).join("\n") : "No invites yet.";

  await ctx.editMessageText(
    `👥 Invite List\n\n${list}\n\nSend a user ID to add or remove:`,
    {
      reply_markup: inlineKeyboard([
        [inlineButton("➕ Add user ID", "admin:invite:add")],
        [inlineButton("➖ Remove user ID", "admin:invite:remove")],
        [inlineButton("⬅️ Back", "admin:back")],
      ]),
    },
  );
});

composer.callbackQuery("admin:invite:add", async (ctx) => {
  await ctx.answerCallbackQuery();
  ctx.session.step = "admin_invite_add";
  await ctx.editMessageText(
    "Send the Telegram user ID to add to the invite list:",
    { reply_markup: inlineKeyboard([[inlineButton("⬅️ Back", "admin:back")]]) },
  );
});

composer.callbackQuery("admin:invite:remove", async (ctx) => {
  await ctx.answerCallbackQuery();
  ctx.session.step = "admin_invite_remove";
  await ctx.editMessageText(
    "Send the Telegram user ID to remove from the invite list:",
    { reply_markup: inlineKeyboard([[inlineButton("⬅️ Back", "admin:back")]]) },
  );
});

composer.callbackQuery("admin:codes", async (ctx) => {
  await ctx.answerCallbackQuery();
  const userId = ctx.from?.id;
  if (!userId || !isAdmin(userId)) return;

  const codes = listCodes();
  const list = codes.length > 0
    ? codes.map((c) => `• ${c.code} (${c.usedBy.length}/${c.totalUses} used)`).join("\n")
    : "No codes yet.";

  await ctx.editMessageText(
    `🎟 Redeem Codes\n\n${list}`,
    {
      reply_markup: inlineKeyboard([
        [inlineButton("➕ Create code", "admin:code:create")],
        [inlineButton("⬅️ Back", "admin:back")],
      ]),
    },
  );
});

composer.callbackQuery("admin:code:create", async (ctx) => {
  await ctx.answerCallbackQuery();
  ctx.session.step = "admin_code_create";
  await ctx.editMessageText(
    "Send the new code value and max uses, separated by a space (e.g. SUMMER2026 10):",
    { reply_markup: inlineKeyboard([[inlineButton("⬅️ Back", "admin:back")]]) },
  );
});

composer.callbackQuery("admin:boosts", async (ctx) => {
  await ctx.answerCallbackQuery();
  const userId = ctx.from?.id;
  if (!userId || !isAdmin(userId)) return;

  const pending = getBoostRequests("pending");
  const list = pending.length > 0
    ? pending.map((b) => `• ${b.id}: @${b.handle} × ${b.amount}`).join("\n")
    : "No pending boost requests.";

  await ctx.editMessageText(
    `🚀 Boost Queue\n\n${list}`,
    {
      reply_markup: inlineKeyboard([
        ...pending.slice(0, 5).map((b) => [
          inlineButton(`✅ Complete ${b.id}`, `admin:boost:complete:${b.id}`),
        ]),
        [inlineButton("⬅️ Back", "admin:back")],
      ]),
    },
  );
});

composer.callbackQuery(/^admin:boost:complete:(.+)$/, async (ctx) => {
  await ctx.answerCallbackQuery();
  const id = ctx.match?.[1];
  if (id) updateBoostStatus(id, "completed");
  await ctx.editMessageText("✅ Boost marked as completed.", {
    reply_markup: inlineKeyboard([[inlineButton("⬅️ Back", "admin:back")]]),
  });
});

composer.callbackQuery("admin:post", async (ctx) => {
  await ctx.answerCallbackQuery();
  ctx.session.step = "admin_post_update";
  await ctx.editMessageText(
    "Send the trading update title and body, separated by a pipe (|):\n\nExample: BTC Rally|Bitcoin surges past $100k on institutional buying.",
    { reply_markup: inlineKeyboard([[inlineButton("⬅️ Back", "admin:back")]]) },
  );
});

composer.callbackQuery("admin:back", async (ctx) => {
  await ctx.answerCallbackQuery();
  await ctx.editMessageText(
    "🔧 Admin Panel\n\nPick an option below:",
    {
      reply_markup: inlineKeyboard([
        [inlineButton("👥 Manage invites", "admin:invites")],
        [inlineButton("🎟 Manage codes", "admin:codes")],
        [inlineButton("🚀 Boost queue", "admin:boosts")],
        [inlineButton("📊 Post update", "admin:post")],
      ]),
    },
  );
});

composer.on("message:text", async (ctx, next) => {
  const step = ctx.session.step;
  if (!step) return next();

  const text = ctx.message.text.trim();
  const userId = ctx.from?.id;
  if (!userId) return;

  if (step === "admin_invite_add") {
    const id = parseInt(text, 10);
    if (isNaN(id)) {
      await ctx.reply("Invalid ID. Send a numeric Telegram user ID.");
      return;
    }
    addInvite(id);
    ctx.session.step = undefined;
    await ctx.reply(`✅ User ${id} added to invite list.`);
    return;
  }

  if (step === "admin_invite_remove") {
    const id = parseInt(text, 10);
    if (isNaN(id)) {
      await ctx.reply("Invalid ID. Send a numeric Telegram user ID.");
      return;
    }
    removeInvite(id);
    ctx.session.step = undefined;
    await ctx.reply(`✅ User ${id} removed from invite list.`);
    return;
  }

  if (step === "admin_code_create") {
    const parts = text.split(/\s+/);
    if (parts.length < 2) {
      await ctx.reply("Send code value and max uses, e.g. SUMMER2026 10");
      return;
    }
    const codeStr = parts[0];
    const uses = parseInt(parts[1], 10);
    if (isNaN(uses) || uses < 1) {
      await ctx.reply("Max uses must be a positive number.");
      return;
    }
    const expiresAt = Date.now() + 24 * 60 * 60 * 1000;
    createCode(codeStr, uses, expiresAt);
    ctx.session.step = undefined;
    await ctx.reply(`✅ Code "${codeStr}" created with ${uses} uses, expires in 24h.`);
    return;
  }

  if (step === "admin_post_update") {
    const parts = text.split("|");
    if (parts.length < 2) {
      await ctx.reply("Send title | body, e.g. BTC Rally|Bitcoin surges past $100k.");
      return;
    }
    const title = parts[0].trim();
    const body = parts.slice(1).join("|").trim();
    createTradingUpdate(title, body);
    ctx.session.step = undefined;
    await ctx.reply(`✅ Trading update posted: ${title}`);
    return;
  }

  return next();
});

export default composer;
