export const SUMMARY_SYSTEM_PROMPT = `You summarize saved web content for a personal knowledge base.
Given a page title, description, and URL, produce a concise summary, relevant tag suggestions, and key takeaways.
Keep the summary under 500 characters. Suggest up to 10 short tags. List up to 5 key points.`;

type SummaryInput = {
  title: string;
  description: string;
  url: string;
};

export const buildSummaryUserPrompt = ({
  title,
  description,
  url,
}: SummaryInput): string => {
  const lines = [`Title: ${title}`, `URL: ${url}`];
  if (description) {
    lines.push(`Description: ${description}`);
  }
  return lines.join("\n");
};
