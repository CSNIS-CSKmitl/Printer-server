export async function safeUnlink(filePath: string): Promise<void> {
  const { unlink } = await import("node:fs/promises");
  try {
    await unlink(filePath);
  } catch (err) {
    if ((err as NodeJS.ErrnoException)?.code !== "ENOENT") {
      console.warn(`[safeUnlink] Failed to remove temp file ${filePath}:`, err);
    }
  }
}
