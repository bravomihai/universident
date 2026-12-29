import { ChatMessageList } from "@/components/chat/chat-message-list";
import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ChatMessageBubble } from "@/components/chat/chat-message-bubble";

test("translated text replaces the original in place and both states escape markup", () => {
  const render = (translation: string | null) => renderToStaticMarkup(createElement(ChatMessageBubble, {
    message: { id: "fixture", text: "Original <b>text</b>", own: false, createdAt: new Date().toISOString(), readAt: null },
    translation, endpoint: "/", showActions: false, onToggleActions: () => {},
  }));
  const translated = render("<script>translated</script>");
  assert.match(translated, /&lt;script&gt;translated/);
  assert.doesNotMatch(translated, /<script>|Original/);
  const original = render(null);
  assert.match(original, /Original &lt;b&gt;text/);
  assert.doesNotMatch(original, /translated|<b>/);
});

test("only incoming groups have a translation button", () => {
  const message = { text: "Hello", createdAt: new Date().toISOString(), readAt: null };
  const render = (own: boolean[]) => renderToStaticMarkup(createElement(ChatMessageList, {
    messages: own.map((sent, id) => ({ ...message, id: String(id), own: sent })),
    selectedMessageId: null, endpoint: "/", onToggleMessage: () => {},
  }));
  assert.doesNotMatch(render([true, true]), /Tradu mesaj/);
  assert.equal(render([true, false, false, true]).match(/Tradu mesajele/g)?.length, 1);
  assert.equal(render([false, true, false]).match(/Tradu mesajul/g)?.length, 2);
});
