import {paint} from './texturePaint';
const port=self as unknown as {onmessage:((e:MessageEvent<string>)=>void)|null;postMessage(m:unknown,t:Transferable[]):void};
port.onmessage=e=>{const p=paint(e.data);port.postMessage({key:e.data,...p},[p.albedo.buffer,p.rough.buffer,p.normal.buffer]);};
