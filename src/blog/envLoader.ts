import fs from 'node:fs';
import path from 'node:path';

export function loadEnvLocal(rootDir: string = process.cwd()): void {
  const envPath = path.join(rootDir, '.env.local');
  if (!fs.existsSync(envPath)) return;

  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    const val = line.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, '');
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
}

export function getArgValue(args: string[], prefix: string): string | undefined {
  const found = args.find((arg) => arg.startsWith(prefix));
  if (!found) return undefined;
  return found.slice(prefix.length).trim() || undefined;
}
