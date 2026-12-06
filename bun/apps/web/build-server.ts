import { buildSinglePageApp } from "./build/spa";
import { buildBackend } from "./build/server";

process.stderr.write("Starting build process...\n");

const start = performance.now();

await buildSinglePageApp(false); // True for the last little bit of size reduction
const outputPath = await buildBackend();

const end = performance.now();

process.stderr.write("Output file path: ");
process.stdout.write(outputPath); // Used by the dockerfile
process.stderr.write("\n");

const buildTime = (end - start).toFixed(2);

process.stderr.write(`Build completed in ${buildTime}ms\n`);
