let fill:HTMLElement,label:HTMLElement,root:HTMLElement;
export function createLoadingScreen(){
  root=document.createElement('div'); root.id='loading';
  root.innerHTML='<h1>ARCHITECTURAL 3D SHOWROOM</h1><div class="bar"><div class="fill"></div></div><p>Loading apartment… 0%</p>';
  document.body.appendChild(root); fill=root.querySelector('.fill')!; label=root.querySelector('p')!;
}
export function setLoadingProgress(pct:number,text='Loading apartment…'){if(fill){fill.style.width=pct+'%';label.textContent=`${text} ${Math.round(pct)}%`;}}
export function hideLoadingScreen(){setLoadingProgress(100,'Ready');setTimeout(()=>{root?.classList.add('done');setTimeout(()=>root?.remove(),700);},250);}
