import {applyConceptPalette,type ConceptId} from '../materials/materialLibrary';
import {applyFloorConcept} from '../materials/floorMaterials';
/** Part 5 concept switcher: live palette swaps, zero extra downloads. */
export const CONCEPTS:Record<ConceptId,{label:string;title:string}>={
  c2:{label:'CONCEPT 2: MODERN ITALIAN OPULENCE',title:'Concept 2: Modern Italian Opulence'},
  c1:{label:'CONCEPT 1: WARM TRAVERTINE MINIMAL',title:'Concept 1: Warm Travertine Minimal'},
  c3:{label:'CONCEPT 3: MIDNIGHT NERO LUXE',title:'Concept 3: Midnight Nero Luxe'}};
export class ConceptSwitcher{
  concept:ConceptId='c2';
  onChange:((c:ConceptId)=>void)|null=null;
  set(c:string){
    if(c!=='c1'&&c!=='c2'&&c!=='c3')return;
    this.concept=c;applyConceptPalette(c);applyFloorConcept(c);
    this.onChange?.(c);}
}
