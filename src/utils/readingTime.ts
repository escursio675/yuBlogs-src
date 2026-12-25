// Estimate reading time from the raw Markdown body (about 200 words per minute)
export function readingTime(body: string | undefined): number {
  const words = body?.trim().split(/\s+/).length ?? 0;
  return Math.max(1, Math.ceil(words / 200));
}