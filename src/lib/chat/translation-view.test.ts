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
