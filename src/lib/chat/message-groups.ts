import type { ChatMessageDto } from "./types";

export function groupChatMessages(messages: readonly ChatMessageDto[]) {
  const groups: ChatMessageDto[][] = [];
  for (const message of messages) {
    const group = groups.at(-1);
    if (group && group[0].own === message.own) {
      group.push(message);
    } else {
      groups.push([message]);
    }
  }
  return groups;
}
