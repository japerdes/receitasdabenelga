import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const REPO_URL = 'https://github.com/japerdes/receitasdabenelga.git';
const GIT_USER_NAME = 'japerdes';
const GIT_USER_EMAIL = '281376458+japerdes@users.noreply.github.com';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const publicCatalogPath = path.join(rootDir, 'public', 'data', 'lab-catalog.json');
const indexHtml = path.join(distDir, 'index.html');

if (!fs.existsSync(indexHtml)) {
  throw new Error('dist/index.html not found. Run "npm run build" first.');
}

// Ensure SPA fallback and Jekyll bypass in published bundle
fs.copyFileSync(indexHtml, path.join(distDir, '404.html'));
const nojekyll = path.join(distDir, '.nojekyll');
if (!fs.existsSync(nojekyll)) {
  fs.writeFileSync(nojekyll, '');
}

// Reset temporary git directory inside dist/ so each deploy is a clean single commit
const distGitDir = path.join(distDir, '.git');
if (fs.existsSync(distGitDir)) {
  fs.rmSync(distGitDir, { recursive: true, force: true });
}

const run = (cmd) => execSync(cmd, { cwd: distDir, stdio: 'inherit' });
const runQuiet = (cmd) => execSync(cmd, { cwd: distDir, stdio: 'pipe', encoding: 'utf-8' });

run('git init -b gh-pages');
run(`git config user.name "${GIT_USER_NAME}"`);
run(`git config user.email "${GIT_USER_EMAIL}"`);

// Preserve cloud-published lab images and newer lab-catalog.json from remote gh-pages
try {
  runQuiet(`git fetch --depth=1 "${REPO_URL}" gh-pages`);
  const remoteFiles = runQuiet('git ls-tree -r --name-only FETCH_HEAD').split(/\r?\n/).filter(Boolean);

  if (remoteFiles.some((f) => f.startsWith('images/lab/'))) {
    runQuiet('git checkout FETCH_HEAD -- images/lab');
    console.log('Preserved remote images/lab/ assets from gh-pages.');
  }

  if (remoteFiles.includes('data/lab-catalog.json')) {
    const remoteRaw = runQuiet('git show FETCH_HEAD:data/lab-catalog.json');
    const remoteCatalog = JSON.parse(remoteRaw);
    const distCatalogPath = path.join(distDir, 'data', 'lab-catalog.json');
    const localCatalog = fs.existsSync(distCatalogPath)
      ? JSON.parse(fs.readFileSync(distCatalogPath, 'utf-8'))
      : { updatedAt: '1970-01-01T00:00:00.000Z', customRecipes: [], overrides: {}, hiddenIds: [] };

    const remoteTime = Date.parse(remoteCatalog.updatedAt || '') || 0;
    const localTime = Date.parse(localCatalog.updatedAt || '') || 0;
    const remoteHasData =
      (Array.isArray(remoteCatalog.customRecipes) && remoteCatalog.customRecipes.length > 0) ||
      (remoteCatalog.overrides && Object.keys(remoteCatalog.overrides).length > 0) ||
      (Array.isArray(remoteCatalog.hiddenIds) && remoteCatalog.hiddenIds.length > 0);

    if (remoteHasData && remoteTime > localTime) {
      fs.mkdirSync(path.dirname(distCatalogPath), { recursive: true });
      fs.writeFileSync(distCatalogPath, JSON.stringify(remoteCatalog, null, 2) + '\n', 'utf-8');
      fs.mkdirSync(path.dirname(publicCatalogPath), { recursive: true });
      fs.writeFileSync(publicCatalogPath, JSON.stringify(remoteCatalog, null, 2) + '\n', 'utf-8');
      console.log('Preserved newer cloud data/lab-catalog.json from gh-pages.');
    }
  }
} catch {
  console.log('No remote lab data to merge (continuing clean deploy).');
}

run('git add -A');
run('git commit -m "Deploy Receitas da Benelga to GitHub Pages"');
run(`git push --force "${REPO_URL}" HEAD:gh-pages`);

// Clean up temporary .git inside dist/
fs.rmSync(distGitDir, { recursive: true, force: true });
console.log('Published dist/ to gh-pages successfully.');
