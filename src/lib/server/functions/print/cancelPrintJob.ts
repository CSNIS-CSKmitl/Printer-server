import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { serverEnv } from "../../env";

const execFileAsync = promisify(execFile);

function sanitisePrinter(value: string, maxLen = 64): string {
  const cleaned = value.replace(/[^A-Za-z0-9._-]/g, "").trim();
  if (cleaned.length === 0)
    throw new Error(`Unsafe printer argument: "${value}"`);
  if (cleaned.length > maxLen)
    throw new Error(`Argument too long: ${cleaned.length} > ${maxLen}`);
  return cleaned;
}

export async function cancelPrintJob(
  cupsJobId: number,
  printerName?: string,
): Promise<void> {
  const numericId = Number(cupsJobId);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    console.warn(`[Print] Refusing to cancel invalid CUPS job id:`, cupsJobId);
    return;
  }
  try {
    const printer = sanitisePrinter(printerName ?? serverEnv.printerName, 64);
    await execFileAsync("cancel", [`${printer}-${numericId}`], {
      timeout: 15_000,
    });
    console.log(`[Print] Canceled CUPS job ${printer}-${numericId}`);
  } catch (err) {
    console.error(`[Print] Failed to cancel CUPS job ${numericId}:`, err);
  }
}
