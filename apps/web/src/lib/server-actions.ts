/** Whether a page's JavaScript sent this request to run a server action. */
export const isServerAction = (request: Request) =>
  request.method === "POST" && request.headers.has("next-action");
