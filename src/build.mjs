import { build } from 'esbuild';
import { writeFile, readFile } from 'node:fs/promises';
import { origin, publishableKey } from './supabase-config.js';

const testing = process.argv.includes('--test-client');
const outfile = 'public/desk/auth.js';
if (!testing && !origin && !publishableKey) {
  await writeFile(outfile, '// Local mode. No cloud connection configured.\n');
} else {
  if (!testing) {
    if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(origin) || !publishableKey.startsWith('sb_publishable_')) {
      throw Error('Expected the project origin and a public Supabase client key.');
    }
    const vercel = JSON.parse(await readFile('vercel.json','utf8'));
    for (const rule of vercel.headers.filter(r=>r.source.startsWith('/desk'))) {
      const csp = rule.headers.find(h=>h.key==='Content-Security-Policy').value;
      if (!csp.includes("connect-src "+origin+";")) throw Error('Set the desk CSP to the configured project.');
    }
  }
  await build({
    entryPoints:['src/auth.js'], bundle:true, platform:'browser', minify:true, outfile,
    plugins:testing ? [{name:'fixture',setup(builder) {
      builder.onLoad({filter:/supabase-config\.js$/},()=>({
        contents:"export const origin='https://example.supabase.co', publishableKey='test-only';"
      }));
    }}] : []
  });
}
