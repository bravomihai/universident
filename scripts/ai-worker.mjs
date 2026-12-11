import { setTimeout } from "node:timers/promises";
import { evaluateWorkerHealth, isProcessingResult, readWorkerHealth, workerHealthFile, writeWorkerHealth } from "./ai-worker-health.mjs";

const healthFile = workerHealthFile();
if (process.argv.includes("--healthcheck")) {
  const status = await readWorkerHealth(healthFile);
  console.log(JSON.stringify(status));
  process.exit(status.healthy ? 0 : 1);
}

const baseUrl = process.env.CHAT_WORKER_URL || process.env.BETTER_AUTH_URL;
const secret = process.env.CHAT_WORKER_SECRET;
if (!baseUrl || !secret || secret.length < 32) {
  console.error("Set CHAT_WORKER_URL (or BETTER_AUTH_URL) and CHAT_WORKER_SECRET (at least 32 characters).");
  process.exit(1);
}
const abort = new AbortController();
process.on("SIGTERM", () => abort.abort());
process.on("SIGINT", () => abort.abort());
console.log("The AI worker is running.");
const state = {
  lastSuccessAt: null, lastErrorCode: "STARTING", result: null,
  translation: { lastSuccessAt: null, lastErrorCode: "TRANSLATION_STARTING" },
};
await writeWorkerHealth(healthFile, state);

async function processJobs(path, timeout) {
  const response = await fetch(new URL(path, baseUrl), {
    method: "POST", headers: { Authorization: `Bearer ${secret}` },
    signal: AbortSignal.any([abort.signal, AbortSignal.timeout(timeout)]),
  });
  if (!response.ok) throw new Error(`HTTP_${response.status}`);
  return response.json();
}

async function runEmails() {
  let previousStatus = "";
  while (!abort.signal.aborted) {
    try {
      const result = await processJobs("/api/internal/chat-emails", 55_000);
      if (!isProcessingResult(result)) throw new Error("INVALID_RESPONSE");
      state.lastSuccessAt = Date.now();
      state.lastErrorCode = null;
      state.result = result;
    } catch (error) {
      if (!abort.signal.aborted) {
        const code = error instanceof Error ? error.message : "";
        state.lastErrorCode = /^(HTTP_\d{3}|INVALID_RESPONSE)$/.test(code) ? code : "PROCESSING_UNAVAILABLE";
      }
    }
    if (abort.signal.aborted) break;
    await writeWorkerHealth(healthFile, state);
    const status = evaluateWorkerHealth(state);
    const summary = JSON.stringify({ ...status, result: state.result });
    if (summary !== previousStatus) {
      (status.healthy ? console.log : console.error)(`AI worker email jobs: ${summary}`);
      previousStatus = summary;
    }
    try { await setTimeout(15_000, undefined, { signal: abort.signal }); } catch { break; }
  }
}

async function runTranslations() {
  let previousError = "";
  while (!abort.signal.aborted) {
    let error = "";
    try {
      const result = await processJobs("/api/internal/content-translations", 25_000);
      if (!Number.isSafeInteger(result?.translated) || !Number.isSafeInteger(result?.failed)) {
        state.translation.lastErrorCode = "TRANSLATION_INVALID_RESPONSE";
        error = state.translation.lastErrorCode;
      } else {
        state.translation.lastSuccessAt = Date.now();
        state.translation.lastErrorCode = null;
        if (result.failed > 0) error = "TRANSLATION_RETRY_PENDING";
      }
    } catch {
      state.translation.lastErrorCode = "TRANSLATION_PROCESSING_UNAVAILABLE";
      error = state.translation.lastErrorCode;
    }
    if (abort.signal.aborted) break;
    if (error !== previousError) {
      if (error) console.error(`AI worker translation jobs: ${error}`);
      else console.log("AI worker translation jobs recovered.");
      previousError = error;
    }
    try { await setTimeout(5_000, undefined, { signal: abort.signal }); } catch { break; }
  }
}

await Promise.all([runEmails(), runTranslations()]);
state.lastErrorCode = "STOPPED";
await writeWorkerHealth(healthFile, state);
