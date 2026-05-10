import { copyFile, mkdir, readdir, stat } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();
const dist = join(root, "dist");

async function copyRecursive(source, target) {
  const info = await stat(source);
  if (info.isDirectory()) {
    await mkdir(target, { recursive: true });
    const entries = await readdir(source);
    for (const entry of entries) {
      await copyRecursive(join(source, entry), join(target, entry));
    }
    return;
  }

  await mkdir(join(target, ".."), { recursive: true });
  await copyFile(source, target);
}

await copyRecursive(join(root, "index.html"), join(dist, "index.html"));
await copyRecursive(join(root, "src"), join(dist, "src"));
await copyRecursive(join(root, "server.mjs"), join(dist, "server.mjs"));

console.log("Build complete: dist/ is ready");

