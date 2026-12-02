const endpoint = "http://127.0.0.1:11434/api/generate";
const model = "gemma3:1b";
const maxResponseBytes = 32 * 1024;

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("Invalid JSON in local model response");
  }
}

export async function probeLocalModel(request: typeof fetch = fetch) {
  const response = await request(endpoint, {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(30_000),
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model,
      prompt: 'Return a JSON object with the property "color" equal to "blue".',
      format: {
        type: "object",
        properties: { color: { const: "blue" } },
        required: ["color"],
        additionalProperties: false,
      },
      stream: false,
      keep_alive: 0,
      options: { num_predict: 32, num_ctx: 1024, temperature: 0 },
    }),
  });
  if (!response.ok || !response.body) {
    await response.body?.cancel();
    throw new Error("Local model probe failed");
  }

  const chunks: Uint8Array[] = [];
  let bytes = 0;
  for await (const chunk of response.body) {
    bytes += chunk.byteLength;
    if (bytes > maxResponseBytes) throw new Error("Local model response exceeds the limit");
    chunks.push(chunk);
  }
  const decoded = parseJson(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)));
  if (typeof decoded !== "object" || !decoded || !("model" in decoded) || decoded.model !== model ||
      !("done" in decoded) || decoded.done !== true ||
      !("response" in decoded) || typeof decoded.response !== "string") {
    throw new Error("Invalid local model envelope");
  }
  const answer = parseJson(decoded.response);
  if (!answer || typeof answer !== "object" || Object.keys(answer).length !== 1 ||
      !("color" in answer) || answer.color !== "blue") {
    throw new Error("Invalid local model output");
  }
  return { model, color: "blue" } as const;
}
