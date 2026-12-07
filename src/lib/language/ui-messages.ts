import { interfaceCopy } from "./interface-copy";
import type { Language } from "./language";
import { responseCopy } from "./response-copy";

const messages: Record<string, readonly [string, string]> = {
  ...interfaceCopy,
  ...responseCopy,
};

type MessageKey = keyof typeof interfaceCopy | keyof typeof responseCopy;
type Parameter = string | number;

export type UiMessages = (message: MessageKey, ...parameters: Parameter[]) => string;

export function hasUiMessage(message: string) {
  return Object.hasOwn(messages, message);
}

export function translateUiMessage(language: Language, message: string, ...parameters: Parameter[]) {
  const translation = hasUiMessage(message) ? messages[message] : undefined;
  const text = language === "ro" || !translation ? message : translation[language === "en" ? 0 : 1];

  return parameters.length
    ? text.replace(/\{(\d+)\}/g, (token, index: string) => String(parameters[Number(index)] ?? token))
    : text;
}

export function uiMessages(language: Language): UiMessages {
  return (message, ...parameters) => translateUiMessage(language, message, ...parameters);
}
