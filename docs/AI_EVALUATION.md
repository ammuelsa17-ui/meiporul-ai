# AI Evaluation Suite — MEIPORUL AI

Location: `tests/phase7/ai-evaluation.test.ts`

- **Suite Size:** 34 deterministic intent/privacy/injection cases + mock Gemini grounded response, cache hit/invalidation, fabricated evidence rejection, unsafe HTML rejection, timeout fallback, rate limiting, and atomic daily budget tests.
- **Mock vs Live:** Automated CI/local runs use deterministic mock `AiProvider` implementations so tests require zero external API keys. Live Gemini integration remains unverified until `GEMINI_API_KEY` and `UPSTASH_REDIS_REST_*` credentials are provided.
