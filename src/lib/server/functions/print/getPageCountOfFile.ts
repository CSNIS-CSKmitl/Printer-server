import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export async function getPageCountOfFile(
  filePath: string,
  ext: string,
): Promise<number> {
  const cleanExt = ext.toLowerCase();
  if (cleanExt === ".pdf") {
    const headerBuf = await readFile(filePath);
    const header = headerBuf.subarray(0, 8).toString("latin1");
    if (!header.startsWith("%PDF-")) {
      throw new Error("ไฟล์ PDF ไม่ถูกต้อง (ไม่พบลายเซ็น %PDF-)");
    }

    try {
      const { stdout } = await execFileAsync("pdfinfo", [filePath], {
        timeout: 15_000,
      });
      const match = stdout.match(/Pages:\s+(\d+)/i);
      if (match) {
        const pages = parseInt(match[1], 10);
        if (pages > 0) return pages;
      }
    } catch (err) {
      console.warn("[PageCount] pdfinfo failed, trying fallback regex:", err);
    }

    const content = headerBuf.toString("latin1");
    const matches = [...content.matchAll(/\/Count\s+(\d+)/g)];
    if (matches.length > 0) {
      const counts = matches
        .map((m) => parseInt(m[1], 10))
        .filter((c) => c > 0);
      if (counts.length > 0) {
        return Math.max(...counts);
      }
    }
    throw new Error("ไม่สามารถนับจำนวนหน้าของไฟล์ PDF ได้ กรุณาตรวจสอบไฟล์อีกครั้ง");
  }

  if (cleanExt === ".txt") {
    const text = await readFile(filePath, "utf-8");
    const lines = text.split(/\r?\n/);
    let visualLines = 0;
    for (const line of lines) {
      visualLines += Math.max(1, Math.ceil(line.length / 80));
    }
    return Math.max(1, Math.ceil(visualLines / 55));
  }

  if (cleanExt === ".png" || cleanExt === ".jpg" || cleanExt === ".jpeg") {
    return 1;
  }

  throw new Error("ไม่รองรับประเภทไฟล์นี้สำหรับการพิมพ์");
}
