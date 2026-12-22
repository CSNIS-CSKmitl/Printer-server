import { readFile } from "node:fs/promises";

const ERROR_LOG_PATH = "/var/log/cups/error_log";

/**
 * Parses printer output or status blocks to detect known faults,
 * specifically error 017-734 (IPP Data Error) and generic printer fault codes.
 *
 * @param {string | null | undefined} text
 * @returns {{ isError: boolean; isIppDataError: boolean; message?: string }}
 */
export function parsePrinterError(text) {
  if (!text) return { isError: false, isIppDataError: false };

  if (/017-?734/i.test(text) || /IPP\s+Data\s+Error/i.test(text)) {
    return {
      isError: true,
      isIppDataError: true,
      message: "Completed with error(017-734): IPP Data Error",
    };
  }

  const faultMatch = text.match(
    /(?:Completed with [Ee]rror|fault code)[:\s(]*([0-9]{3}-[0-9]{3})\)?(?::\s*([^\n\r]+))?/i,
  );
  if (faultMatch) {
    const code = faultMatch[1];
    const detail = faultMatch[2] ? `: ${faultMatch[2].trim()}` : "";
    return {
      isError: true,
      isIppDataError: code === "017-734",
      message: `Completed with error(${code})${detail}`,
    };
  }

  if (/cancell?ed\s+due\s+to\s+an\s+error/i.test(text)) {
    return {
      isError: true,
      isIppDataError: false,
      message: "The job was canceled due to an error",
    };
  }

  if (/job-completed-with-errors/i.test(text)) {
    return {
      isError: true,
      isIppDataError: false,
      message: "Completed with errors at printer",
    };
  }

  return { isError: false, isIppDataError: false };
}

/**
 * Check /var/log/cups/error_log for error messages logged for the given CUPS job id.
 *
 * @param {number} cupsJobId
 * @returns {Promise<string | null>}
 */
export async function checkCupsErrorLog(cupsJobId) {
  const numericId = Number(cupsJobId);
  if (!Number.isInteger(numericId) || numericId <= 0) return null;

  try {
    const content = await readFile(ERROR_LOG_PATH, "utf-8");
    const jobPattern = new RegExp(`\\[Job\\s+${numericId}\\]`, "i");
    const matchingLines = content
      .split("\n")
      .filter((line) => jobPattern.test(line))
      .slice(-25);
    if (matchingLines.length === 0) return null;

    const parsed = parsePrinterError(matchingLines.join("\n"));
    if (parsed.isError && parsed.message) {
      return parsed.message;
    }
  } catch (err) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? err.code
        : undefined;
    if (code !== "ENOENT") {
      console.warn(
        "[printer-errors] Unable to read CUPS error_log:",
        err instanceof Error ? err.message : err,
      );
    }
  }
  return null;
}
