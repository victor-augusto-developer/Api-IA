import test from "node:test";
import assert from "node:assert/strict";
import { validateMessages } from "../src/middleware/validate.js";

test("aceita mensagens user e assistant válidas", () => {
  assert.equal(validateMessages([{ role: "user", content: "Olá" }, { role: "assistant", content: "Oi" }]), true);
});

test("rejeita lista vazia, role desconhecida e conteúdo não textual", () => {
  assert.equal(validateMessages([]), false);
  assert.equal(validateMessages([{ role: "admin", content: "x" }]), false);
  assert.equal(validateMessages([{ role: "user", content: { text: "x" } }]), false);
});

test("rejeita conteúdo acima do limite e histórico excessivo", () => {
  assert.equal(validateMessages([{ role: "user", content: "x".repeat(12_001) }]), false);
  assert.equal(validateMessages(Array.from({ length: 41 }, () => ({ role: "user", content: "x" }))), false);
});
