// Walkability audit on the built site, doors closed and open. Usage: npm run build && node scripts/audit-walkability.mjs
import {spawnSync} from 'node:child_process';
process.exit(spawnSync(process.execPath,['scripts/verify.mjs','walk'],{stdio:'inherit'}).status??1);
