import { probeOpenAI } from "../dist/model-providers/openai-probe.js";

const apiKey = process.env.OPENAI_API_KEY;
const model = process.env.MOODLE_AGENT_OPENAI_MODEL;
if (process.argv.length !== 2 || !apiKey?.trim() || !model?.trim()) {
  console.error("Run without arguments and set OPENAI_API_KEY and MOODLE_AGENT_OPENAI_MODEL for this process.");
  process.exitCode = 2;
} else {
  try {
    const result = await probeOpenAI(apiKey, model);
    console.log(JSON.stringify(result));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
