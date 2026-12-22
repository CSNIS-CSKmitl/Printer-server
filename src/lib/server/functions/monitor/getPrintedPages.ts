import { readFile } from "node:fs/promises";

const PAGE_LOG_PATH = "/var/log/cups/page_log";

export async function getPrintedPages(
  cupsJobId: number,
): Promise<{ printed: number; isLogEnabled: boolean }> {
  const numericId = Number(cupsJobId);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return { printed: 0, isLogEnabled: false };
  }

  try {
    const content = await readFile(PAGE_LOG_PATH, "utf-8");
    const isLogEnabled = content.trim().length > 0;
    const jobPattern = new RegExp(`^\\S+\\s+\\S+\\s+${numericId}(?:\\s|$)`);

    let totalFromLog: number | null = null;
    let pageSum = 0;

    for (const line of content.split("\n")) {
      if (!line || !jobPattern.test(line)) continue;
      const bracketIndex = line.indexOf("]");
      if (bracketIndex !== -1) {
        const afterDate = line.substring(bracketIndex + 1).trim();
        const tokens = afterDate.split(/\s+/);
        if (tokens.length >= 2) {
          const pageNumOrTotal = tokens[0];
          const copiesOrPages = parseInt(tokens[1], 10);
          if (Number.isInteger(copiesOrPages) && copiesOrPages > 0) {
            if (pageNumOrTotal.toLowerCase() === "total") {
              totalFromLog = copiesOrPages;
            } else {
              pageSum += copiesOrPages;
            }
          }
        }
      }
    }

    const printed = totalFromLog !== null ? totalFromLog : pageSum;
    return { printed, isLogEnabled };
  } catch (err) {
    console.warn(
      "[Monitor] Unable to inspect CUPS page_log:",
      err instanceof Error ? err.message : err,
    );
    return { printed: 0, isLogEnabled: false };
  }
}
