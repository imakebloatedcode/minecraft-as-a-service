// Build the SPA bundle. Mostly borrowed from https://github.com/imakebloatedcode/urlpack. Uses standard esbuild instead of Bun's bundler to ease the eventual migration away from the slop that could only be known as "Bun"
import { join, resolve } from "path";
import { build } from "esbuild";
import tailwindPlugin from "esbuild-plugin-tailwindcss";
import { access, mkdir, readFile, rm, writeFile } from "fs/promises";
import assert from "assert";
import { minify } from "terser";
import { transform } from "lightningcss";
import { lookup } from "mime-types";
import { packAssets, packIntoBootstrapDocument } from "./packing";
import { root } from "./helpers";
import { existsSync } from "fs";

const numReservedItems = 2;

export async function buildSinglePageApp(useSlowMinification: boolean = false) {
  process.stderr.write("Starting backend build...\n");

  const outdir = join(process.cwd(), "dist-frontend");

  if (existsSync(outdir)) {
    process.stderr.write(`Cleaning previous build at ${outdir}\n`);
    await rm(outdir, { recursive: true, force: true });
  }

  await mkdir(outdir);

  const assetPaths: string[] = [];
  const buildOutput = await build({
    entryPoints: [resolve(root, "src", "frontend.tsx")],
    write: false,
    minify: !useSlowMinification,
    bundle: true,
    outdir: "/",
    plugins: [
      tailwindPlugin(),
      {
        name: "Asset loader",
        setup(build) {
          build.onResolve({ filter: /.*/ }, async (args) => {
            if (args.with.type && ["bytes", "url"].includes(args.with.type)) {
              const resolved = await build.resolve(args.path, {
                importer: args.importer,
                kind: args.kind,
                namespace: args.namespace,
                pluginData: args.pluginData,
                resolveDir: args.resolveDir,
              });

              if (resolved.errors.length > 0) {
                return { errors: resolved.errors };
              }

              return {
                path: resolved.path,
                namespace: args.with.type,
              };
            }
          });
          build.onLoad({ filter: /.*/, namespace: "bytes" }, async (args) => {
            // TODO: put this boilerplate into a function
            await access(args.path);
            assetPaths.push(args.path);
            const itemIndex = assetPaths.length - 1;
            return {
              contents: `export default l(${itemIndex + numReservedItems});`,
              loader: "js",
            };
          });
          build.onLoad({ filter: /.*/, namespace: "url" }, async (args) => {
            await access(args.path);
            assetPaths.push(args.path);
            const itemIndex = assetPaths.length - 1;
            return {
              contents: `const data = URL.createObjectURL(new Blob([l(${itemIndex + numReservedItems})],${JSON.stringify({ type: lookup(args.path) || "application/octet-stream" })})); export default data;`,
              loader: "js",
            };
          });
        },
      },
      {
        name: "Path shim",
        setup(build) {
          build.onResolve({ filter: /^path$/ }, (args) => {
            return { namespace: "node-shim", path: "path.js" };
          });
          build.onLoad(
            { namespace: "node-shim", filter: /^path.js$/ },
            (args) => {
              return {
                contents:
                  "module.exports = {extname: (path) => {const split = path.split('/'); const dotSplit = split[split.length-1].split('.'); return '.' + dotSplit[dotSplit.length-1]}, join: (...segments) => segments.join('/') }",
              };
            },
          );
        },
      },
    ],
    define: {
      "process.env.NODE_ENV": JSON.stringify("production"),
    },
  });
  assert(buildOutput.outputFiles.length === 2);

  const minifiedJs = useSlowMinification
    ? await minify(
        buildOutput.outputFiles.find((v) => v.path === "/frontend.js")!.text,
        {
          compress: {
            passes: 5,
            ecma: 2020,
            toplevel: true,
            pure_getters: true,
            unsafe: true,
            unsafe_math: true,
            hoist_funs: true,
            hoist_vars: true,
            reduce_funcs: true,
            reduce_vars: true,
          },
          mangle: {
            toplevel: true,
            reserved: ["l"],
          },
          format: {
            comments: false,
            beautify: false,
          },
        },
      )
    : {
        code: buildOutput.outputFiles.find((v) => v.path === "/frontend.js")!
          .text,
      };

  assert(minifiedJs.code);
  const minifiedCss = useSlowMinification
    ? transform({
        code: buildOutput.outputFiles.find((v) => v.path === "/frontend.css")!
          .contents,
        filename: "frontend.css",
        minify: true,
      })
    : {
        code: buildOutput.outputFiles.find((v) => v.path === "/frontend.css")!
          .contents,
      };

  const bundleData = [
    new TextEncoder().encode(minifiedJs.code),
    minifiedCss.code,
    ...(await Promise.all(
      assetPaths.map((path) =>
        readFile(path).then((value) => new Uint8Array(value)),
      ),
    )),
  ];

  const payloadName = "site.bin";
  const payload = await packAssets(bundleData);

  const packed = packIntoBootstrapDocument("/" + payloadName, "Minecraft as a Service");

  await writeFile(resolve(outdir, "index.html"), packed);
  await writeFile(resolve(outdir, payloadName), payload);
}
