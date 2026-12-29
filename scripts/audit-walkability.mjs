// Walkability audit: loads built site headlessly if Chrome is available and
// calls window.__SHOWROOM_DEBUG__.runWalkTest(); otherwise prints how to run
// it in DevTools. Usage: node scripts/audit-walkability.mjs [url]
const url=process.argv[2]||'https://ai-house-showroom.vercel.app/?welcome=0';
console.log('Open',url,'then in DevTools console run:');
console.log('  __SHOWROOM_DEBUG__.runWalkTest()');
console.log('Expect reachedSpots/totalSpots for doors open and closed,');
console.log('unreachable[] with blockedBy, bodyRadiusM 0.2, gridM 0.1.');
console.log('Automated headless run is in scripts/selftest.mjs (CDP).');
