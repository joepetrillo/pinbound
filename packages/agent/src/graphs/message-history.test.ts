import assert from "node:assert/strict";
import { it } from "node:test";

import { AIMessage, HumanMessage, ToolMessage } from "@langchain/core/messages";

import { closeInterruptedToolCalls } from "./message-history.ts";

const createToolRequest = () =>
  new AIMessage({
    content: "",
    tool_calls: [{ args: {}, id: "call-1", name: "take_callback_message" }],
  });

await it("answers an interrupted tool request before the caller's next message", () => {
  const messages = [
    new HumanMessage("Take a message"),
    createToolRequest(),
    new HumanMessage("Actually, one more thing"),
  ];

  const repaired = closeInterruptedToolCalls(messages);
  const inserted = repaired.at(2);

  assert.deepEqual(
    repaired.map((message) => message.type),
    ["human", "ai", "tool", "human"]
  );
  assert.ok(ToolMessage.isInstance(inserted));
  assert.equal(inserted.tool_call_id, "call-1");
});

await it("leaves a completed tool request unchanged", () => {
  const messages = [
    new HumanMessage("Take a message"),
    createToolRequest(),
    new ToolMessage({ content: "saved", tool_call_id: "call-1" }),
    new AIMessage("Your message is saved."),
  ];

  assert.deepEqual(closeInterruptedToolCalls(messages), messages);
});
