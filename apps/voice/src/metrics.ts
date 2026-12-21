import type { metrics } from "@livekit/agents";
import type { LatencyMetrics } from "@pinbound/shared/types";

const averageRounded = (values: number[]) => {
  if (values.length === 0) {
    return null;
  }

  let total = 0;

  for (const value of values) {
    total += value;
  }

  return Math.round(total / values.length);
};

export const createLatencyCollector = () => {
  const sttDelaysMs: number[] = [];
  const llmTtftValuesMs: number[] = [];
  const ttsTtfbValuesMs: number[] = [];

  const record = (metric: metrics.AgentMetrics) => {
    if (metric.type === "eou_metrics") {
      const combinedSttMs =
        metric.transcriptionDelayMs + metric.endOfUtteranceDelayMs;

      if (combinedSttMs > 0) {
        sttDelaysMs.push(combinedSttMs);
      }

      return;
    }

    if (metric.type === "llm_metrics" && metric.ttftMs > 0) {
      llmTtftValuesMs.push(metric.ttftMs);

      return;
    }

    if (metric.type === "tts_metrics" && metric.ttfbMs > 0) {
      ttsTtfbValuesMs.push(metric.ttfbMs);
    }
  };

  const snapshot = () => {
    const avgSttMs = averageRounded(sttDelaysMs) ?? undefined;
    const avgLlmTtftMs = averageRounded(llmTtftValuesMs) ?? undefined;
    const avgTtsTtfbMs = averageRounded(ttsTtfbValuesMs) ?? undefined;

    const turnCount = Math.max(
      llmTtftValuesMs.length,
      ttsTtfbValuesMs.length,
      sttDelaysMs.length
    );

    const hasAllLegs =
      avgSttMs !== undefined &&
      avgLlmTtftMs !== undefined &&
      avgTtsTtfbMs !== undefined;

    const avgE2eMs = hasAllLegs
      ? avgSttMs + avgLlmTtftMs + avgTtsTtfbMs
      : undefined;

    return {
      avgE2eMs,
      avgLlmTtftMs,
      avgSttMs,
      avgTtsTtfbMs,
      turnCount,
    } satisfies LatencyMetrics;
  };

  return {
    record,
    snapshot,
  };
};
