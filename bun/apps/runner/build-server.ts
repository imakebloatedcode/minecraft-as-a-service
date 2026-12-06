import { existsSync } from "fs";
import { rm } from "fs/promises";
import path from "path";

process.stderr.write("Starting build process...\n");

const outdir = path.join(process.cwd(), "dist");

if (existsSync(outdir)) {
  process.stderr.write(`Cleaning previous build at ${outdir}\n`);
  await rm(outdir, { recursive: true, force: true });
}

const start = performance.now();

const entrypoints = ["./index.ts"];

const result = await Bun.build({
  entrypoints,
  outdir,
  plugins: [],
  target: "bun",
  compile: true,
  bytecode: true, // Decrease startup time
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
});

const end = performance.now();

process.stderr.write(`Output file path: `);
process.stdout.write(path.relative(process.cwd(), result.outputs[0]!.path));
process.stderr.write("\n");
const buildTime = (end - start).toFixed(2);

process.stderr.write(`Build completed in ${buildTime}ms\n`);
