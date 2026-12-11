import assert from "node:assert/strict";
import test from "node:test";
import { groupChatMessages } from "./message-groups";
import type { ChatMessageDto } from "./types";

function message(id: string, own: boolean): ChatMessageDto {
  return { id, own, text: id, createdAt: "2026-12-11T08:00:00Z", readAt: null };
}

test("chat groups consecutive messages from the same sender and preserves their order", () => {
  const messages = [message("a", true), message("b", true), message("c", false), message("d", true), message("e", true)];
  assert.deepEqual(groupChatMessages(messages).map((group) => group.map(({ id }) => id)), [
    ["a", "b"], ["c"], ["d", "e"],
  ]);
  assert.deepEqual(groupChatMessages([]), []);
});
