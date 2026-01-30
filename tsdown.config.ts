import { defineConfig } from 'tsdown';
import Macros from 'unplugin-macros/rolldown';

export default defineConfig({
  entry: ['src/index.ts'],
  format: 'esm',
  platform: 'node',
  target: 'node18',
  fixedExtension: false,
  minify: true,
  sourcemap: true,
  clean: true,
  plugins: [Macros()],
});
