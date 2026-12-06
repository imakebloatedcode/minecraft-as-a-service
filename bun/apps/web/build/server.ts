// Bundle the server's code into a single file executable via Bun.
import { existsSync } from "fs";
import { readdir, rm } from "fs/promises";
import path from "path";

export async function buildBackend() {
  process.stderr.write("Starting backend build...\n");

  const outdir = path.join(process.cwd(), "dist");

  if (existsSync(outdir)) {
    process.stderr.write(`Cleaning previous build at ${outdir}\n`);
    await rm(outdir, { recursive: true, force: true });
  }

  const entrypoints = ["./src/index.ts"];

  const result = await Bun.build({
    entrypoints,
    outdir,
    plugins: [],
    minify: true,
    target: "bun",
    compile: true,
    bytecode: true, // Decrease startup time for the server
    define: {
      "process.env.NODE_ENV": JSON.stringify("production"),
      "process.env.BIN_NAME": JSON.stringify(
        (await readdir(path.join(process.cwd(), "dist-frontend"))).find((v) =>
          v.endsWith(".bin"),
        )![0],
      ),
    },
  });

  return path.relative(process.cwd(), result.outputs[0]!.path);
}
