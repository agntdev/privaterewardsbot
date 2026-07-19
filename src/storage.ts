import { createHash } from "node:crypto";

export interface User {
  id: number;
  username?: string;
  joinedAt: number;
  redemptions: number;
  lastRedemption?: number;
  boostQuota: number;
  boostsUsed: number;
}

export interface RedeemCode {
  code: string;
  totalUses: number;
  usedBy: number[];
  expiresAt: number;
  issuedAt: number;
}

export interface BoostRequest {
  id: string;
  userId: number;
  handle: string;
  amount: number;
  status: "pending" | "completed" | "rejected";
  requestedAt: number;
  adminNotes: string;
}

export interface TradingUpdate {
  id: string;
  title: string;
  body: string;
  timestamp: number;
  delivered: boolean;
}

const inviteList = new Set<number>();
const users = new Map<number, User>();
const codes = new Map<string, RedeemCode>();
const boosts = new Map<string, BoostRequest>();
const updates = new Map<string, TradingUpdate>();
let boostCounter = 0;
let updateCounter = 0;

export function isInvited(userId: number): boolean {
  return inviteList.has(userId);
}

export function addInvite(userId: number): void {
  inviteList.add(userId);
}

export function removeInvite(userId: number): boolean {
  return inviteList.delete(userId);
}

export function getInvitedIds(): number[] {
  return [...inviteList];
}

export function getUser(userId: number): User | undefined {
  return users.get(userId);
}

export function getOrCreateUser(userId: number, username?: string): User {
  let u = users.get(userId);
  if (!u) {
    u = {
      id: userId,
      username,
      joinedAt: Date.now(),
      redemptions: 0,
      boostQuota: 1,
      boostsUsed: 0,
    };
    users.set(userId, u);
  }
  return u;
}

export function hasRedeemedToday(user: User): boolean {
  if (!user.lastRedemption) return false;
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  return now - user.lastRedemption < dayMs;
}

export function getActiveCode(): RedeemCode | undefined {
  const now = Date.now();
  for (const code of codes.values()) {
    if (code.expiresAt > now && code.usedBy.length < code.totalUses) {
      return code;
    }
  }
  return undefined;
}

export function redeemCode(codeStr: string, userId: number): { ok: boolean; message: string } {
  const code = codes.get(codeStr);
  if (!code) return { ok: false, message: "Invalid code." };
  if (code.expiresAt <= Date.now()) return { ok: false, message: "This code has expired." };
  if (code.usedBy.includes(userId)) return { ok: false, message: "You've already redeemed this code." };
  if (code.usedBy.length >= code.totalUses) return { ok: false, message: "This code has reached its usage limit." };
  code.usedBy.push(userId);
  const user = getOrCreateUser(userId);
  user.redemptions++;
  user.lastRedemption = Date.now();
  return { ok: true, message: "Code redeemed successfully!" };
}

export function createCode(codeStr: string, totalUses: number, expiresAt: number): RedeemCode {
  const code: RedeemCode = {
    code: codeStr,
    totalUses,
    usedBy: [],
    expiresAt,
    issuedAt: Date.now(),
  };
  codes.set(codeStr, code);
  return code;
}

export function listCodes(): RedeemCode[] {
  return [...codes.values()];
}

export function createBoostRequest(userId: number, handle: string, amount: number): BoostRequest {
  const id = `boost-${++boostCounter}`;
  const req: BoostRequest = {
    id,
    userId,
    handle,
    amount,
    status: "pending",
    requestedAt: Date.now(),
    adminNotes: "",
  };
  boosts.set(id, req);
  return req;
}

export function getBoostRequests(status?: BoostRequest["status"]): BoostRequest[] {
  const all = [...boosts.values()];
  if (status) return all.filter((b) => b.status === status);
  return all;
}

export function updateBoostStatus(id: string, status: BoostRequest["status"], notes?: string): boolean {
  const req = boosts.get(id);
  if (!req) return false;
  req.status = status;
  if (notes) req.adminNotes = notes;
  return true;
}

export function createTradingUpdate(title: string, body: string): TradingUpdate {
  const id = `upd-${++updateCounter}`;
  const upd: TradingUpdate = {
    id,
    title,
    body,
    timestamp: Date.now(),
    delivered: false,
  };
  updates.set(id, upd);
  return upd;
}

export function getLatestUpdates(count = 3): TradingUpdate[] {
  return [...updates.values()]
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, count);
}

export function markUpdateDelivered(id: string): boolean {
  const upd = updates.get(id);
  if (!upd) return false;
  upd.delivered = true;
  return true;
}

export function getAdminIds(): number[] {
  const raw = process.env.ADMIN_IDS;
  if (!raw) return [];
  return raw.split(",").map((s) => parseInt(s.trim(), 10)).filter((n) => !isNaN(n));
}

export function isAdmin(userId: number): boolean {
  const admins = getAdminIds();
  if (admins.length === 0) return userId === 1;
  return admins.includes(userId);
}

export function hashUser(salt: string, userId: number): string {
  return createHash("sha256").update(`${salt}:${userId}`).digest("hex");
}

// Pre-seed a default welcome code so first-time users always see one available.
createCode("WELCOME2026", 10, Date.now() + 24 * 60 * 60 * 1000);
