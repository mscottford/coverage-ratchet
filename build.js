import { build } from 'esbuild';
import aliasPlugin from 'esbuild-plugin-path-alias';
import { rmSync, existsSync, cpSync } from 'node:fs';
import { resolve } from 'node:path';
import { cwd } from 'node:process';

const resolvePath = (str) => resolve(cwd(), str);

if (existsSync(resolvePath('dist'))) {
  rmSync(resolvePath('dist'), { recursive: true });
}

// Map alias' to file locations
const alias = Object.entries({
  '~': 'src',
}).reduce((memo, [key, path]) => {
  memo[key] = resolvePath('./' + path);
  return memo;
}, {});
await build({
  entryPoints: ['src/index.ts'],
  minify: true,
  bundle: true,
  sourcemap: true,
  outfile: `dist/index.js`,
  tsconfig: resolvePath('tsconfig.json'),
  platform: 'node',
  target: 'node18',
  format: 'esm',
  plugins: [aliasPlugin(alias)],
});
