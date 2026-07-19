import { createCode, addInvite } from "../src/storage.js";

export function seedTestData(): void {
  addInvite(1);
  createCode("WELCOME2026", 10, Date.now() + 24 * 60 * 60 * 1000);
}
