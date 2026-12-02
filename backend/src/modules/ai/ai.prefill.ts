import { generateObject } from "ai";
import { z } from "zod";
import { getLanguageModel, isAiAvailable } from "../../services/ai/client";
import { PREFILL_SYSTEM_PROMPT, buildPrefillUserPrompt } from "./ai.prompts";

const prefillSchema = z.object({
  title: z.string().max(200),
  description: z.string().max(300),
  suggestedTags: z.array(z.string().max(30)).max(10),
});

type PrefillResult = z.infer<typeof prefillSchema>;

export async function generatePrefill(url: string): Promise<PrefillResult | null> {
  if (!isAiAvailable()) return null;
  const { object } = await generateObject({
    model: getLanguageModel(),
    schema: prefillSchema,
    system: PREFILL_SYSTEM_PROMPT,
    prompt: buildPrefillUserPrompt(url),
  });
  return {
    title: object.title.trim(),
    description: object.description.trim(),
    suggestedTags: object.suggestedTags.map((t) => t.trim().toLowerCase()).filter(Boolean),
  };
}
