import { GoogleGenAI } from "@google/genai";
import { AiPipelineError } from "@/lib/ai/errors";
import type {
  AiProvider,
  AiProviderGenerateParams,
  AiProviderGenerateResult,
} from "@/lib/ai/types";

export type GeminiGenerateFn = (params: {
  model: string;
  contents: string;
  systemInstruction: string;
  maxOutputTokens: number;
}) => Promise<{ text?: string; usageMetadata?: { totalTokenCount?: number } }>;

function isTransient503Error(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { status?: number; code?: number; message?: string };
  if (e.status === 503 || e.code === 503) return true;
  const msg = typeof e.message === "string" ? e.message : "";
  return msg.includes('"code":503') || msg.includes('"status":"UNAVAILABLE"');
}

export class GeminiAiProvider implements AiProvider {
  public readonly name = "google-gemini";
  private readonly apiKey: string;
  private readonly model: string;
  private readonly generateFn?: GeminiGenerateFn;

  constructor(
    apiKey: string,
    model: string,
    generateFn?: GeminiGenerateFn
  ) {
    this.apiKey = apiKey;
    this.model = model;
    this.generateFn = generateFn;
  }

  private async callWithDeadline(
    params: AiProviderGenerateParams,
    remainingMs: number
  ): Promise<{ text?: string; usageMetadata?: { totalTokenCount?: number } }> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(
          new AiPipelineError(
            "PROVIDER_TIMEOUT",
            "AI provider request timed out.",
            504
          )
        );
      }, Math.max(1, remainingMs));
    });

    try {
      const invoke = async () => {
        if (this.generateFn) {
          return this.generateFn({
            model: this.model,
            contents: params.userPrompt,
            systemInstruction: params.systemInstruction,
            maxOutputTokens: params.maxOutputTokens,
          });
        }
        const client = new GoogleGenAI({ apiKey: this.apiKey });
        return client.models.generateContent({
          model: this.model,
          contents: params.userPrompt,
          config: {
            systemInstruction: params.systemInstruction,
            responseMimeType: "application/json",
            maxOutputTokens: params.maxOutputTokens,
            temperature: 0.2,
          },
        });
      };

      return await Promise.race([invoke(), timeoutPromise]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async generateStructuredJson(
    params: AiProviderGenerateParams
  ): Promise<AiProviderGenerateResult> {
    const start = Date.now();
    const deadline = start + params.timeoutMs;
    const maxAttempts = 2; // Initial attempt + at most 1 bounded retry on transient 503

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const remainingMs = deadline - Date.now();
      if (remainingMs <= 0) {
        throw new AiPipelineError(
          "PROVIDER_TIMEOUT",
          "AI provider request timed out.",
          504
        );
      }

      try {
        const response = await this.callWithDeadline(params, remainingMs);
        return {
          rawText: response.text ?? "",
          model: this.model,
          tokensUsed: response.usageMetadata?.totalTokenCount ?? 0,
          latencyMs: Date.now() - start,
        };
      } catch (err) {
        if (err instanceof AiPipelineError) throw err;

        const canRetry503 =
          attempt < maxAttempts &&
          isTransient503Error(err) &&
          deadline - Date.now() > 600;

        if (canRetry503) {
          const jitterMs = 150 + Math.floor(Math.random() * 200);
          await new Promise((r) => setTimeout(r, jitterMs));
          continue;
        }

        throw new AiPipelineError(
          "PROVIDER_UNAVAILABLE",
          "AI provider is temporarily unavailable.",
          503
        );
      }
    }

    throw new AiPipelineError(
      "PROVIDER_UNAVAILABLE",
      "AI provider is temporarily unavailable.",
      503
    );
  }
}
