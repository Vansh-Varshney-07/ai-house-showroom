export type LoadTier='EAGER'|'EAGER_SHELL'|'LAZY'|'LAZY_PROPS';
export interface ManifestEntry{id:string;key:string;url:string;byteBudget:number;loadTier:LoadTier;reuseKey?:string;version?:string}
const names:[number,string][]=[
[1,'foyer-double-door'],[2,'tv-media-wall'],[3,'sofa-centre-table-rug'],[4,'dining-table-set'],[5,'puja-backwall-drawer-table'],[6,'puja-idol-platform'],[7,'puja-side-wooden-cabinet'],[8,'master-house-chair'],[9,'bedroom-upper-tv-section'],[10,'bedroom-upper-bed-set'],[11,'bedroom-upper-couch'],[12,'bedroom-upper-table-round-seat'],[13,'bath-upper-tub-washing'],[14,'bath-upper-mirror-vanity'],[15,'bath-upper-pot-wall-section'],[16,'closet-long-almirah'],[17,'closet-medium-almirah-1'],[18,'closet-medium-almirah-2'],[19,'bedroom-lower-bed-couch'],[20,'bedroom-lower-computer-table-chair'],[21,'bedroom-lower-long-almirah'],[22,'room1-makeup-storage'],[23,'room2-lower-walkin-closet'],[24,'room3-lower-bathroom'],
[28,'bed3-bed-set'],[29,'bed3-tv-section'],[30,'bed3-couch-table'],[31,'bed3-wardrobe'],[32,'bed3-gaming-mini'],[33,'bed3-bath-vanity'],[34,'bed3-bath-pot-shower'],[35,'bed3-garden-balconies'],[36,'bed3-desk-chair'],[37,'kitchen-island-stools'],[38,'kitchen-counters-cabinets'],[39,'kitchen-hob-sink'],[40,'kitchen-appliance-tower'],[41,'pantry-shelving'],[42,'pantry-cabinets'],[43,'utility-washer-dryer'],[44,'kitchen-breakfast'],[45,'deck-pool'],[46,'deck-pergola'],[47,'deck-sofa'],[48,'deck-loungers'],[49,'deck-dining-bar'],[50,'deck-planters'],[51,'deck-floor-railing'],[52,'deck-fireplace']];
const v2=new Set([3,4,22,39]); // canonical v2; 25-27 cancelled, never listed
const eager=new Set([1,2,3,4,5,6,7,8]);
export const MANIFEST:ManifestEntry[]=names.map(([n,name])=>{
  const id=String(n).padStart(2,'0')+'-'+name;
  return {id,key:id.replaceAll('-','_'),url:`/models/${id}.glb`,byteBudget:n===8?350_000:900_000,
    loadTier:eager.has(n)?'EAGER':'LAZY',version:v2.has(n)?'v2':undefined,
    reuseKey:n===8?'master_house_chair':n===37?'master_island_stool':n===49?'master_bar_stool':undefined};
});
export const MANIFEST_BY_ID=new Map(MANIFEST.map(m=>[m.id,m]));
export const EXCLUSIONS=['no dining pendant/chandelier','puja drawer/platform/cabinet EMPTY, no diya/agarbatti/statue','Room1 makeup/storage NO pot','Room2 walk-in closet NO tub/washing','strip Ground*/Studio*/camera/light on load'] as const;
