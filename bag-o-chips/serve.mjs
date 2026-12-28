// Small local server for trying the page: node serve.mjs
// To test the camera on a phone:           node serve.mjs --https
import { createServer } from 'node:http';
import { createServer as createSecure } from 'node:https';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { networkInterfaces, tmpdir } from 'node:os';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('.', import.meta.url)), secure = process.argv.includes('--https'), port = +process.env.PORT || (secure ? 8443 : 8080), web = secure ? 'https' : 'http';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.json': 'application/json' };
// Phones only open the camera on https pages, so make a throwaway certificate for this run.
function certificate() {
  const openssl = ['C:/Program Files/Git/mingw64/bin/openssl.exe', 'C:/Program Files/Git/usr/bin/openssl.exe'].find(existsSync) || 'openssl', dir = mkdtempSync(join(tmpdir(), 'boc-')), key = join(dir, 'key.pem'), cert = join(dir, 'cert.pem');
  const ips = Object.values(networkInterfaces()).flat().filter((l) => l.family === 'IPv4').map((l) => 'IP:' + l.address);
  try {
    execFileSync(openssl, ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '30', '-subj', '/CN=bag-o-chips-test', '-addext', `subjectAltName=DNS:localhost,${ips.join(',')}`, '-keyout', key, '-out', cert], { stdio: 'ignore' });
    return { key: readFileSync(key), cert: readFileSync(cert) };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
const answer = async (q, s) => {
  try {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
    const f = normalize(join(root, p)); if (!f.startsWith(root.endsWith(sep) ? root : root + sep)) throw 0;
    const b = await readFile(f); s.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' }); s.end(b);
  } catch { s.writeHead(404); s.end('Not found'); }
};
(secure ? createSecure(certificate(), answer) : createServer(answer)).listen(port, () => {
  console.log(`Home screen:  ${web}://localhost:${port}/\nPoster maker: ${web}://localhost:${port}/poster.html\nAR test:      ${web}://localhost:${port}/ar.html?test`);
  for (const l of Object.values(networkInterfaces()).flat()) if (l.family === 'IPv4' && !l.internal) console.log(`On your phone (same Wi-Fi): ${web}://${l.address}:${port}/${secure ? 'ar.html?test' : ''}`);
});
