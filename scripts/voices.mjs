// Lists TTS voices so you can pick one per interviewer.
// Usage: npm run voices            (all providers)
//        npm run voices -- cartesia (one provider)
import { Speko } from "@spekoai/sdk";

const apiKey = process.env.SPEKO_API_KEY;
if (!apiKey) {
  console.error("Set SPEKO_API_KEY in .env.local first.");
  process.exit(1);
}
const speko = new Speko({ apiKey });
const provider = process.argv[2];
const result = await speko.voices.list(provider ? { provider } : undefined);
console.log(JSON.stringify(result, null, 2).slice(0, 20000));
