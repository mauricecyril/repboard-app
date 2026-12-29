// Signs the Mac app without a certificate and packs it. Macs with Apple chips refuse to start an app that has no signature at all.
// On a Mac this uses codesign. Elsewhere it needs rcodesign (cargo install apple-codesign), named by RCODESIGN or on the path.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';

const out = path.join(import.meta.dirname, 'out'), { version } = JSON.parse(readFileSync(path.join(import.meta.dirname, 'package.json'), 'utf8')), run = (cmd, args, cwd = out) => execFileSync(cmd, args, { cwd, stdio: 'inherit' });
for (const [dir, arch] of [['mac-arm64', 'arm64'], ['mac', 'x64']]) {
  const at = path.join(out, dir), app = path.join(at, 'Repboard.app'); if (!existsSync(app)) continue;
  if (process.platform === 'darwin') run('codesign', ['--force', '--deep', '--sign', '-', app]); else run(process.env.RCODESIGN ?? 'rcodesign', ['sign', app]);
  const zip = path.join(out, `Repboard-${version}-mac-${arch}.zip`); rmSync(zip, { force: true }); run('zip', ['-qry', zip, 'Repboard.app'], at); console.log(zip);
}
