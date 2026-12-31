import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const REPO_URL = 'https://github.com/japerdes/receitasdabenelga.git';
const GIT_USER_NAME = 'japerdes';
const GIT_USER_EMAIL = '281376458+japerdes@users.noreply.github.com';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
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

run('git init -b gh-pages');
run(`git config user.name "${GIT_USER_NAME}"`);
run(`git config user.email "${GIT_USER_EMAIL}"`);
run('git add -A');
run('git commit -m "Deploy Receitas da Benelga to GitHub Pages"');
run(`git push --force "${REPO_URL}" HEAD:gh-pages`);

// Clean up temporary .git inside dist/
fs.rmSync(distGitDir, { recursive: true, force: true });
console.log('Published dist/ to gh-pages successfully.');
