// Keep game handoffs unpredictable even on browsers without randomUUID().
export function createHandoffNonce(){
 const source=globalThis.crypto;
 if(typeof source?.randomUUID==='function')return source.randomUUID();
 if(typeof source?.getRandomValues!=='function')throw Error('浏览器无法生成安全的游戏连接标识。');
 return Array.from(source.getRandomValues(new Uint8Array(16)),value=>value.toString(16).padStart(2,'0')).join('');
}
