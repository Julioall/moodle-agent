export async function probeOpenAI(apiKey: string, model: string, request: typeof fetch = fetch) {
  if (!apiKey?.trim() || !/^[a-zA-Z0-9._-]{1,100}$/.test(model)) {
    throw new Error("OpenAI laboratory credentials or model missing");
  }
  const response = await request("https://api.openai.com/v1/responses", {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(30_000),
    headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
    body: JSON.stringify({
      model, store: false, max_output_tokens: 64,
      input: "Reply with exactly the ASCII word BLUE, with no punctuation.",
    }),
  }).catch(() => {
    throw new Error("OpenAI laboratory request failed");
  });
  if (!response.ok || !response.body) {
    await response.body?.cancel().catch(() => {});
    throw new Error(`OpenAI laboratory probe failed (HTTP ${response.status})`);
  }
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    for await (const chunk of response.body) {
      bytes += chunk.byteLength;
      if (bytes > 32768) break;
      chunks.push(chunk);
    }
  } catch {
    throw new Error("OpenAI laboratory response could not be read");
  }
  if (bytes > 32768) throw new Error("OpenAI laboratory response exceeds the limit");
  try {
    const result = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)));
    const messages = result.output?.filter((item: { type: string }) => item.type === "message");
    const content = messages?.[0]?.content;
    if (result.status === "completed" && messages?.length === 1 && messages[0].role === "assistant" &&
        content?.length === 1 && content[0].type === "output_text" && content[0].text?.trim() === "BLUE") {
      return { status: "verified" } as const;
    }
  } catch {
    // Report a fixed error without exposing the provider response.
  }
  throw new Error("Invalid OpenAI laboratory response");
}
