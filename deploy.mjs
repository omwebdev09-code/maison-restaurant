// Stage the publishable site files into dist/ and deploy them to Cloudflare.
// Usage: node deploy.mjs   (add --dry-run to preview)
import { cpSync, rmSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');
for (const f of ['index.html', '404.html', 'style.css', 'motion.css', 'script.js']) cpSync(f, `dist/${f}`);
cpSync('vendor', 'dist/vendor', { recursive: true });
const r = spawnSync('cf', ['deploy', './dist', ...process.argv.slice(2)], { stdio: 'inherit', shell: true });
process.exit(r.status ?? 1);
