import { AIMessage, ToolMessage } from "@langchain/core/messages";
import type { BaseMessage } from "@langchain/core/messages";

const INTERRUPTED_TOOL_RESULT = JSON.stringify({
  message:
    "The caller spoke before this action reported a result, so it may or may not have completed. Do not say it succeeded or failed. Respond to what the caller just said, and check with them before trying this action again.",
  status: "interrupted",
});

/**
 * Pairs every tool request with a result before the history goes to the model.
 *
 * When a caller interrupts while a tool is running, LangGraph has already saved
 * the model's tool request but never saves the result. Model providers reject a
 * history with an unanswered request, which would fail every later turn.
 */
export const closeInterruptedToolCalls = (messages: BaseMessage[]) => {
  const answeredIds = new Set<string>();

  for (const message of messages) {
    if (ToolMessage.isInstance(message)) {
      answeredIds.add(message.tool_call_id);
    }
  }

  const repaired: BaseMessage[] = [];

  for (const message of messages) {
    repaired.push(message);

    if (AIMessage.isInstance(message)) {
      for (const toolCall of message.tool_calls ?? []) {
        if (toolCall.id !== undefined && !answeredIds.has(toolCall.id)) {
          repaired.push(
            new ToolMessage({
              content: INTERRUPTED_TOOL_RESULT,
              name: toolCall.name,
              tool_call_id: toolCall.id,
            })
          );
        }
      }
    }
  }

  return repaired;
};
