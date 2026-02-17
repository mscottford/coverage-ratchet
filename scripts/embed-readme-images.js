#!/usr/bin/env node

import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const repoRoot = execSync('git rev-parse --show-toplevel', {
  encoding: 'utf8',
}).trim();
const readmePath = join(repoRoot, 'README.md');
let readme = readFileSync(readmePath, 'utf8');

readme = readme.replace(
  /src="(images\/[^"]+\.svg)"/g,
  (_match, relativePath) => {
    const svgPath = join(repoRoot, relativePath);
    const svgContent = readFileSync(svgPath);
    const base64 = svgContent.toString('base64');
    return `src="data:image/svg+xml;base64,${base64}"`;
  }
);

writeFileSync(readmePath, readme);
