import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const html = readFileSync('index.html', 'utf8').replace(/\r\n/g, '\n');
const inlineScripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)];

if (inlineScripts.length === 0) {
  throw new Error('Could not find any inline scripts in index.html');
}

const cspMatch = html.match(/http-equiv="Content-Security-Policy"[\s\S]*?content="([\s\S]*?)"/i);
if (!cspMatch) {
  throw new Error('Could not find Content-Security-Policy meta tag in index.html');
}

const cspContent = cspMatch[1];

for (const match of inlineScripts) {
  const hash = createHash('sha256').update(match[1], 'utf8').digest('base64');
  const cspToken = `'sha256-${hash}'`;
  if (!cspContent.includes(cspToken)) {
    throw new Error(`CSP hash is stale or missing. Expected index.html CSP to contain ${cspToken}`);
  }
  console.log(`CSP hash verified: ${cspToken}`);
}
