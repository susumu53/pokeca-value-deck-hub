import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const outDir = path.join(rootDir, 'out');
const useShell = process.platform === 'win32';

const remoteUrl = execFileSync('git', ['remote', 'get-url', 'origin'], {
  cwd: rootDir,
  encoding: 'utf8',
  shell: useShell,
}).trim();

if (!fs.existsSync(outDir)) {
  console.error('Error: out/ directory does not exist. Run npm.cmd run build first.');
  process.exit(1);
}

const nojekyllPath = path.join(outDir, '.nojekyll');
if (!fs.existsSync(nojekyllPath)) {
  fs.writeFileSync(nojekyllPath, '');
}

const gitInOut = path.join(outDir, '.git');
if (fs.existsSync(gitInOut)) {
  fs.rmSync(gitInOut, { recursive: true, force: true });
}

function quoteIfNeeded(arg) {
  if (!useShell) return arg;
  return /[\s"&|<>^()]/.test(arg) ? `"${arg.replace(/"/g, '\\"')}"` : arg;
}

function runGit(args) {
  execFileSync('git', args.map(quoteIfNeeded), {
    cwd: outDir,
    stdio: 'inherit',
    shell: useShell,
  });
}

runGit(['init', '-b', 'gh-pages']);
runGit(['add', '-A']);
runGit(['commit', '-m', 'deploy: publish static build to gh-pages']);
runGit(['push', '-f', remoteUrl, 'gh-pages']);

fs.rmSync(gitInOut, { recursive: true, force: true });
console.log('Successfully deployed out/ to gh-pages branch.');
