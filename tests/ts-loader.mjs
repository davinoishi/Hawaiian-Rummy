// Test-only loader: lets Node 24 run TypeScript sources written for a bundler, with no packages.
// resolve: extensionless relative imports try .ts, then /index.ts.
// load: removes from `import { ... }` the names the target exports only as types (interface/type),
// following `export * from`, because Node's type stripping keeps them and the import then fails.
import { existsSync, readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, resolve as join } from "node:path";

function toFile(spec, fromFile) {
  if (!spec.startsWith(".")) return null;
  const base = join(dirname(fromFile), spec);
  for (const p of [base, base + ".ts", base + "/index.ts"]) if (/\.ts$/.test(p) && existsSync(p)) return p;
  return null;
}

const typeCache = new Map();
function typeNames(file, seen = new Set()) {
  if (typeCache.has(file)) return typeCache.get(file);
  if (seen.has(file)) return new Set();
  seen.add(file);
  const src = readFileSync(file, "utf8"), names = new Set();
  for (const m of src.matchAll(/export\s+(?:declare\s+)?(?:interface|type)\s+(\w+)/g)) names.add(m[1]);
  for (const m of src.matchAll(/export\s+\*\s+from\s+['"]([^'"]+)['"]/g)) {
    const f = toFile(m[1], file);
    if (f) for (const n of typeNames(f, seen)) names.add(n);
  }
  typeCache.set(file, names);
  return names;
}

export async function resolve(spec, ctx, next) {
  if (spec.startsWith(".") && ctx.parentURL?.startsWith("file:") && !/\.[cm]?[jt]s$/.test(spec)) {
    const f = toFile(spec, fileURLToPath(ctx.parentURL));
    if (f) return next(pathToFileURL(f).href, ctx);
  }
  return next(spec, ctx);
}

export async function load(url, ctx, next) {
  if (!url.startsWith("file:") || !url.endsWith(".ts")) return next(url, ctx);
  const file = fileURLToPath(url);
  const src = readFileSync(file, "utf8").replace(
    /import\s+(type\s+)?\{([^}]*)\}\s+from\s+(['"])([^'"]+)\3/g, (all, isType, list, q, spec) => {
      if (isType) return all;
      const target = toFile(spec, file);
      if (!target) return all;
      const types = typeNames(target);
      const keep = list.split(",").map(s => s.trim()).filter(s => s && !s.startsWith("type ") &&
        !types.has(s.split(/\s+as\s+/)[0].trim()));
      return keep.length ? `import { ${keep.join(", ")} } from ${q}${spec}${q}` : `import ${q}${spec}${q}`;
    });
  return { format: "module", source: stripTypeScriptTypes(src, { mode: "transform", sourceUrl: url }), shortCircuit: true };
}
