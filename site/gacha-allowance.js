import {createHandoffNonce} from './handoff-nonce.js?v=1';
export const GACHA_STORAGE_KEY='birthday-gacha-three-v1';
export function createGachaAllowance(storage,locks){
 function read(){const raw=storage.getItem(GACHA_STORAGE_KEY);if(!raw)return[];const data=JSON.parse(raw);if(data.version!==1||!Array.isArray(data.draws)||data.draws.length>3||data.draws.some(d=>typeof d.id!=='string'||!Number.isInteger(d.index)||d.index<0||d.index>=15||typeof d.opened!=='boolean'))throw Error('Invalid saved draws');return data.draws;}
 function write(draws){storage.setItem(GACHA_STORAGE_KEY,JSON.stringify({version:1,draws}));}
 const locked=fn=>locks?.request?locks.request(GACHA_STORAGE_KEY,{mode:'exclusive'},fn):Promise.resolve().then(fn);
 return{read,reserve:choose=>locked(()=>{const draws=read();if(draws.length>=3)return null;const draw={id:createHandoffNonce(),index:choose(),opened:false};draws.push(draw);write(draws);if(!read().some(d=>d.id===draw.id))throw Error('Draw was not saved');return draw;}),open:id=>locked(()=>{const draws=read(),draw=draws.find(d=>d.id===id);if(!draw)throw Error('Draw unavailable');draw.opened=true;write(draws);return draws;})};
}
