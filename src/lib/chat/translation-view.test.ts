import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ChatMessageBubble } from "@/components/chat/chat-message-bubble";

test("translations are labelled, escaped and displayed with the original", () => {
  const html = renderToStaticMarkup(createElement(ChatMessageBubble, {
    message: { id: "fixture", text: "Original <b>text</b>", own: false, createdAt: new Date().toISOString(), readAt: null },
    translation: "<script>translated</script>", endpoint: "/", showActions: false, onToggleActions: () => {},
  }));
  assert.match(html, /Original &lt;b&gt;text/);
  assert.match(html, /Traducere automată/);
  assert.match(html, /&lt;script&gt;translated/);
  assert.doesNotMatch(html, /<script>/);
});
