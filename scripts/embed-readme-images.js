#!/usr/bin/env node

import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const repoRoot = execSync('git rev-parse --show-toplevel', {
  encoding: 'utf8',
}).trim();
const readmePath = join(repoRoot, 'README.md');
let readme = readFileSync(readmePath, 'utf8');

const imageMap = {
  logo: 'images/coverage-ratchet-logo.svg',
  supplementary: 'images/coverage-ratchet-supplementary.svg',
};

readme = readme.replace(
  /^\[(\w+)\]:\s*\S+\s*$/gm,
  (match, refName) => {
    const relativePath = imageMap[refName];
    if (!relativePath) return match;
    const svgPath = join(repoRoot, relativePath);
    const svgContent = readFileSync(svgPath);
    const base64 = svgContent.toString('base64');
    return `[${refName}]: data:image/svg+xml;base64,${base64}`;
  },
);

writeFileSync(readmePath, readme);
