/** Keyboard shortcuts + URL hash deep-links (#view=..&mood=..). */
export interface ShortcutHandlers{
  presetByIndex:(i:number)=>void; preset:(id:string)=>void;
  toggleWalk:()=>void; toggleTour:()=>void; escape:()=>void; photoreal:()=>void;
  loop?:()=>void; mood?:()=>void; hideHud?:()=>void;
  tourStep?:(d:number)=>void; lamps?:()=>void; sun?:(d:number)=>void;
  doorsAll?:(open:boolean)=>void; nextSpot?:()=>void;}
export function installShortcuts(h:ShortcutHandlers){
  addEventListener('keydown',e=>{
    const t=e.target as HTMLElement;
    if(t&&['INPUT','SELECT','TEXTAREA'].includes(t.tagName))return;
    if(e.key>='1'&&e.key<='9')h.presetByIndex(+e.key-1);
    else switch(e.key.toLowerCase()){
      case 't':h.preset('top-down');break;
      case 'i':h.preset('isometric');break;
      case 'v':h.toggleWalk();break;
      case 'r':h.photoreal();break;
      case 'l':if(e.shiftKey)h.loop?.();else h.lamps?.();break;
      case '[':h.sun?.(-1);break;
      case ']':h.sun?.(1);break;
      case 'o':h.doorsAll?.(true);break;
      case 'c':h.doorsAll?.(false);break;
      case 'tab':e.preventDefault();h.nextSpot?.();break;
      case 'm':h.mood?.();break;
      case 'h':h.hideHud?.();break;
      case 'arrowleft':h.tourStep?.(-1);break;
      case 'arrowright':h.tourStep?.(1);break;
      case ' ':e.preventDefault();h.toggleTour();break;
      case 'escape':h.escape();break;}});}
export function readHash():{view?:string;mood?:string;concept?:string;doors?:string;walls?:string}{
  const q=new URLSearchParams(location.hash.replace(/^#/,''));
  const s=new URLSearchParams(location.search);
  const get=(k:string)=>q.get(k)??s.get(k)??undefined;
  return{view:get('view'),mood:get('mood')?.toLowerCase(),concept:get('concept')?.toLowerCase(),
         doors:get('doors')?.toLowerCase(),walls:get('walls')};}
export function writeHash(view:string,mood:string,concept='c2'){
  history.replaceState(null,'','#view='+view+'&mood='+mood.toLowerCase()+'&concept='+concept);}
