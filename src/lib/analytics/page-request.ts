export function isPageRequest(headers: Pick<Headers, "get" | "has">) {
  return !headers.has("next-router-prefetch") &&
    !headers.has("next-router-segment-prefetch") &&
    !headers.has("next-action") &&
    !/prefetch|prerender/i.test([headers.get("purpose"), headers.get("sec-purpose")].join(" ")) &&
    !/bot|spider|crawler|preview|lighthouse/i.test(headers.get("user-agent") ?? "");
}
