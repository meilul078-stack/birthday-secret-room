import fs from 'node:fs';
const config=JSON.parse(fs.readFileSync(new URL('./wrangler.json',import.meta.url)));
if(!config.d1_databases[0].database_id||config.d1_databases[0].database_id==='00000000-0000-4000-8000-000000000000')throw Error('Create the Cloudflare D1 database and configure its returned database_id before deployment.');
if(!JSON.parse(config.vars.ALLOWED_ORIGINS).includes('https://meilul078-stack.github.io'))throw Error('GitHub Pages origin missing');
console.log('Backend deployment configuration is ready.');
