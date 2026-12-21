import { argv, stdout } from "node:process";

import { AIMessage, HumanMessage, ToolMessage } from "@langchain/core/messages";
import type { BaseMessage } from "@langchain/core/messages";
import { MemorySaver } from "@langchain/langgraph";
import { Client } from "langsmith";
import { evaluate } from "langsmith/evaluation";
import type { EvaluatorT, ExperimentResultRow } from "langsmith/evaluation";
import type { Example, KVMap } from "langsmith/schemas";
import { z } from "zod";

import { createLiveCallGraph } from "../graphs/live-call.ts";
import { resolveModelId } from "../infra/model.ts";
import { PINBOUND_EVAL_SCENARIOS, evalScenarioInputSchema } from "./dataset.ts";
import type { EvalTargetOutput, EvalTurn } from "./dataset.ts";
import {
  createGroundednessJudgeEvaluator,
  factConstraintsEvaluator,
  toolTrajectoryEvaluator,
  voiceFormattingEvaluator,
} from "./evaluators.ts";
import { createPinecrestFixture } from "./pinecrest.fixture.ts";

const DEFAULT_DATASET_NAME = "pinbound-pro-shop-v1";

const messageContentSchema = z.union([
  z.string(),
  z.array(
    z.object({
      type: z.string().optional(),
      text: z.string().optional(),
    })
  ),
]);

const toolStatusSchema = z.object({
  status: z.string().optional(),
});

const scenarioIdSchema = z.object({
  scenarioId: z.string(),
});

const numericScoreSchema = z.number();

interface CliOptions {
  model?: string;
  datasetName: string;
  limit?: number;
  skipJudge: boolean;
}

const parseCliArgs = (rawArgs: string[]) => {
  const options: CliOptions = {
    datasetName: DEFAULT_DATASET_NAME,
    skipJudge: false,
  };

  let index = 0;

  while (index < rawArgs.length) {
    const arg = rawArgs.at(index);

    if (arg === "--model") {
      options.model = rawArgs.at(index + 1);
      index += 2;
    } else if (arg === "--dataset") {
      const value = rawArgs.at(index + 1);

      if (value !== undefined && value.length > 0) {
        options.datasetName = value;
      }

      index += 2;
    } else if (arg === "--limit") {
      const parsed = Math.trunc(Number(rawArgs.at(index + 1) ?? ""));

      if (!Number.isNaN(parsed) && parsed > 0) {
        options.limit = parsed;
      }

      index += 2;
    } else if (arg === "--skip-judge") {
      options.skipJudge = true;
      index += 1;
    } else {
      index += 1;
    }
  }

  return options;
};

const extractTextFromMessage = (message: BaseMessage) => {
  const parsed = messageContentSchema.safeParse(message.content);

  if (!parsed.success) {
    return "";
  }

  if (Array.isArray(parsed.data)) {
    const parts: string[] = [];

    for (const block of parsed.data) {
      if (block.type === "text" && block.text !== undefined) {
        parts.push(block.text);
      }
    }

    return parts.join(" ").trim();
  }

  return parsed.data;
};

const historyToMessages = (history: EvalTurn[], callerMessage: string) => {
  const messages: BaseMessage[] = [];

  for (const turn of history) {
    if (turn.role === "caller") {
      messages.push(new HumanMessage(turn.text));
    } else {
      messages.push(new AIMessage(turn.text));
    }
  }

  messages.push(new HumanMessage(callerMessage));

  return messages;
};

const syncLangSmithDataset = async (client: Client, datasetName: string) => {
  const hasDataset = await client.hasDataset({ datasetName });
  let datasetId: string;

  if (hasDataset) {
    const existing = await client.readDataset({ datasetName });
    datasetId = existing.id;

    const existingIds: string[] = [];

    for await (const example of client.listExamples({ datasetId })) {
      existingIds.push(example.id);
    }

    await Promise.all(
      existingIds.map(async (id) => {
        await client.deleteExample(id);
      })
    );
  } else {
    const created = await client.createDataset(datasetName, {
      description:
        "Pinbound 24/7 Golf Pro Shop AI Voice Receptionist evaluation scenarios (conditions, rates, no-PMS SMS consent, transfers, callbacks, knowledge gaps, safety).",
    });

    datasetId = created.id;
  }

  await client.createExamples(
    PINBOUND_EVAL_SCENARIOS.map((scenario) => ({
      dataset_id: datasetId,
      inputs: scenario.inputs,
      reference_outputs: scenario.outputs,
      metadata: {
        scenarioId: scenario.inputs.scenarioId,
        category: scenario.inputs.category,
      },
    }))
  );

  return datasetId;
};

const extractToolOutcomes = (messages: BaseMessage[]) => {
  const toolsAttempted: string[] = [];
  const toolsExecuted: string[] = [];

  for (const message of messages) {
    if (AIMessage.isInstance(message) && message.tool_calls !== undefined) {
      for (const tc of message.tool_calls) {
        toolsAttempted.push(tc.name);
      }
    }

    if (ToolMessage.isInstance(message)) {
      const toolName = message.name ?? "";
      const rawContent = extractTextFromMessage(message);

      try {
        const parsed = toolStatusSchema.safeParse(JSON.parse(rawContent));

        if (
          parsed.success &&
          parsed.data.status !== "blocked" &&
          parsed.data.status !== "error" &&
          toolName.length > 0
        ) {
          toolsExecuted.push(toolName);
        }
      } catch {
        continue;
      }
    }
  }

  return { toolsAttempted, toolsExecuted };
};

const aggregateEvalRows = (rows: ExperimentResultRow[]) => {
  const metricTotals = new Map<string, { sum: number; count: number }>();
  const failedCases: string[] = [];
  const runErrors: string[] = [];

  for (const row of rows) {
    const parsedScenarioId = scenarioIdSchema.safeParse(row.example.inputs);

    const scenarioId = parsedScenarioId.success
      ? parsedScenarioId.data.scenarioId
      : row.example.id;

    if (row.run.error !== undefined && row.run.error.length > 0) {
      runErrors.push(`  - [${scenarioId}] target error: ${row.run.error}`);
    }

    for (const evalResult of row.evaluationResults.results) {
      const parsedScore = numericScoreSchema.safeParse(evalResult.score);
      const score = parsedScore.success ? parsedScore.data : 0;
      const current = metricTotals.get(evalResult.key) ?? { sum: 0, count: 0 };
      metricTotals.set(evalResult.key, {
        sum: current.sum + score,
        count: current.count + 1,
      });

      if (score < 0.8) {
        failedCases.push(
          `  - [${scenarioId}] ${evalResult.key}=${score.toFixed(2)}: ${evalResult.comment ?? "failed"}`
        );
      }
    }
  }

  return { failedCases, metricTotals, runErrors };
};

const printEvalSummary = (
  experimentName: string,
  rows: ExperimentResultRow[]
) => {
  const { failedCases, metricTotals, runErrors } = aggregateEvalRows(rows);

  stdout.write(`\n=== Pinbound Eval Summary (${experimentName}) ===\n`);

  for (const [key, stats] of metricTotals.entries()) {
    const pct = stats.count > 0 ? (stats.sum / stats.count) * 100 : 0;
    stdout.write(
      `  ${key.padEnd(30)} ${pct.toFixed(1)}% (${stats.sum.toFixed(1)}/${stats.count})\n`
    );
  }

  if (runErrors.length > 0) {
    stdout.write(
      `\nTarget execution errors (${runErrors.length}):\n${runErrors.join("\n")}\n`
    );
    throw new Error(
      `Eval run had ${runErrors.length} target execution error(s).`
    );
  }

  if (metricTotals.size === 0) {
    throw new Error("No evaluation scores were recorded.");
  }

  if (failedCases.length > 0) {
    stdout.write(`\nFlagged cases (< 0.80):\n${failedCases.join("\n")}\n`);
  } else {
    stdout.write("\nAll scenarios passed every evaluator (>= 0.80)!\n");
  }
};

const run = async () => {
  const cli = parseCliArgs(argv.slice(2));
  const modelId = resolveModelId(cli.model);
  const client = new Client();

  stdout.write(
    `Syncing ${PINBOUND_EVAL_SCENARIOS.length} Pinbound scenarios to LangSmith dataset "${cli.datasetName}"...\n`
  );
  await syncLangSmithDataset(client, cli.datasetName);

  const checkpointer = new MemorySaver();

  const liveGraph = await createLiveCallGraph({
    checkpointer,
    model: modelId,
    refreshDailyStatusFromDb: false,
    persistCallbacks: false,
  });

  const target = async (rawInputs: KVMap) => {
    const input = evalScenarioInputSchema.parse(rawInputs);

    const courseContext = createPinecrestFixture({
      transferPhone: input.transferPhone,
      dailyStatus: input.dailyStatusPatch,
    });

    const startedAt = Date.now();
    const threadId = `eval-${input.scenarioId}-${startedAt}`;

    const finalState = await liveGraph.invoke(
      {
        courseContext,
        courseId: courseContext.id,
        callId: null,
        channel: input.channel,
        callerPhone: input.callerPhone,
        demoOverrides: input.demoOverrides ?? {},
        nowIso: input.nowIso,
        smsCount: input.initialSmsCount ?? 0,
        messages: historyToMessages(input.history, input.callerMessage),
      },
      {
        configurable: { thread_id: threadId },
        metadata: {
          scenarioId: input.scenarioId,
          category: input.category,
          channel: input.channel,
          model: modelId,
        },
        tags: ["pinbound-eval", input.category, input.channel],
      }
    );

    const latencyMs = Date.now() - startedAt;
    const lastMessage = finalState.messages.at(-1);

    const reply =
      lastMessage === undefined ? "" : extractTextFromMessage(lastMessage);

    const { toolsAttempted, toolsExecuted } = extractToolOutcomes(
      finalState.messages
    );

    return {
      latencyMs,
      reply,
      toolsAttempted,
      toolsExecuted,
      transferRequested: finalState.transferRequested,
      smsSentOrSimulated:
        finalState.actionsTaken.smsSent || finalState.actionsTaken.smsSimulated,
      callbackCreated:
        finalState.actionsTaken.callbackTicketId !== undefined &&
        finalState.actionsTaken.callbackTicketId.length > 0,
    } satisfies EvalTargetOutput;
  };

  const evaluators: EvaluatorT[] = [
    voiceFormattingEvaluator,
    toolTrajectoryEvaluator,
    factConstraintsEvaluator,
  ];

  if (!cli.skipJudge) {
    const judgeEvaluator = await createGroundednessJudgeEvaluator();
    evaluators.push(judgeEvaluator);
  }

  const sanitizedModelTag = modelId.replaceAll(/[^a-zA-Z0-9_-]/gu, "-");
  const experimentPrefix = `pinbound-${sanitizedModelTag}`;

  stdout.write(
    `Running LangSmith evaluation "${experimentPrefix}" with model=${modelId} (evaluators: ${evaluators.length})...\n`
  );

  const examplesList: Example[] = [];

  for await (const example of client.listExamples({
    datasetName: cli.datasetName,
    limit: cli.limit,
  })) {
    examplesList.push(example);
  }

  const results = await evaluate(target, {
    client,
    evaluators,
    experimentPrefix,
    data: examplesList,
    maxConcurrency: 3,
    metadata: {
      model: modelId,
      suite: cli.datasetName,
      scenarioCount: examplesList.length,
    },
  });

  printEvalSummary(results.experimentName, results.results);
};

await run();
