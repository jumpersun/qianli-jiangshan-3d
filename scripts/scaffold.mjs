#!/usr/bin/env node
/**
 * Scaffold a runnable Vite + TypeScript + Three.js 《千里江山图》3D starter project.
 * Compatible with Node 14+ (no fs.cpSync dependency).
 * Usage: node scripts/scaffold.mjs <target-directory> [--force]
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const templateDir = path.resolve(__dirname, '../templates/starter');

const args = process.argv.slice(2);
const force = args.includes('--force');
const targetArg = args.find((a) => !a.startsWith('-'));

if (!targetArg) {
  console.error('Usage: node scripts/scaffold.mjs <target-directory> [--force]');
  process.exit(1);
}

const targetDir = path.resolve(process.cwd(), targetArg);
if (fs.existsSync(targetDir) && fs.readdirSync(targetDir).length > 0 && !force) {
  console.error(`Target directory is not empty: ${targetDir}\nPass --force to overwrite existing files.`);
  process.exit(1);
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

copyDir(templateDir, targetDir);

console.log(`Scaffolded qianli-jiangshan-3d starter into:\n  ${targetDir}\n`);
console.log('Next steps:');
console.log(`  cd ${targetArg}`);
console.log('  npm install');
console.log('  npm run dev');
