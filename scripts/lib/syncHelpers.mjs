import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';

export function loadEnvLocal(rootDir) {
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

function evalTsDataModule(filePath, exportName) {
  const source = fs.readFileSync(filePath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const moduleObj = { exports: {} };
  const context = vm.createContext({
    module: moduleObj,
    exports: moduleObj.exports,
    require: () => ({}),
  });
  vm.runInContext(transpiled.outputText, context, { filename: filePath });
  return moduleObj.exports[exportName];
}

export function loadCardCatalog(rootDir) {
  const logicalCards = evalTsDataModule(
    path.join(rootDir, 'src', 'data', 'logicalCards.ts'),
    'LOGICAL_CARDS',
  );
  const physicalCards = evalTsDataModule(
    path.join(rootDir, 'src', 'data', 'physicalCards.ts'),
    'PHYSICAL_CARDS',
  );
  return { logicalCards, physicalCards };
}

export function loadMarketSyncModule(rootDir) {
  return loadTsModule(rootDir, path.join('src', 'lib', 'marketSync.ts'));
}

export function loadDailyPriceLogModule(rootDir) {
  return loadTsModule(rootDir, path.join('src', 'lib', 'dailyPriceLog.ts'));
}

function loadTsModule(rootDir, relativePath) {
  const filePath = path.join(rootDir, relativePath);
  const source = fs.readFileSync(filePath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const moduleObj = { exports: {} };
  const context = vm.createContext({
    module: moduleObj,
    exports: moduleObj.exports,
    require: () => ({}),
  });
  vm.runInContext(transpiled.outputText, context, { filename: filePath });
  return moduleObj.exports;
}

export function readSnapshot(snapshotPath) {
  if (!fs.existsSync(snapshotPath)) {
    return { updatedAt: null, cards: {} };
  }
  return JSON.parse(fs.readFileSync(snapshotPath, 'utf8'));
}

export function writeSnapshot(snapshotPath, snapshot) {
  fs.writeFileSync(snapshotPath, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
}
