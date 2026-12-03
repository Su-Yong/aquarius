import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { command, runAquarius } from "./product.ts";

export async function runUndoChecks(
  cwd: string,
  target: string,
  originalText: string,
  config: object,
) {
  const undo = () => runAquarius(cwd, "format", config, ["--undo"]);
  const source = join(cwd, target);
  const transformed = await readFile(source);
  const edited = Buffer.concat([
    transformed,
    Buffer.from((transformed.at(-1) === 10 ? "" : "\n") + "// local edit after formatting\n"),
  ]);
  const scratch = await mkdtemp(join(tmpdir(), "aquarius-undo-compare-"));
  try {
    const reference = join(scratch, "before");
    await writeFile(reference, originalText);
    await writeFile(source, edited);
    const editedUndo = await undo();
    const afterEditedUndo = await readFile(source);
    const errorCodes = editedUndo.output?.errors?.map((error) => error.code);
    const undoProtected =
      editedUndo.code === 2 &&
      errorCodes?.includes("FILE_CHANGED") === true &&
      afterEditedUndo.equals(edited);
    // Both measurements use the original transaction while its root-bound Git ref is available.
    await writeFile(source, transformed);
    const pristineUndo = await undo();
    const comparison = await command(cwd, "cmp", ["-s", reference, source]);
    const restoredFiles = pristineUndo.output?.restoredFiles;
    return {
      undoProtected,
      undoRestored:
        pristineUndo.code === 0 &&
        Array.isArray(restoredFiles) &&
        restoredFiles.includes(target) &&
        comparison.code === 0,
      editedUndo,
      pristineUndo,
      comparison,
    };
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}
