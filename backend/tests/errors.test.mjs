import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../index.js';

async function failure(error){
 let calls=0;
 const statement={bind(){return this;}};
 const env={ALLOWED_ORIGINS:'["https://cfmcomjq.com"]',DB:{prepare(){return statement;},batch(){calls++;throw error;}}};
 const response=await worker.fetch(new Request('https://api.cfmcomjq.com/api/notes?feed=1',{headers:{Origin:'https://cfmcomjq.com',Authorization:'Bearer '+'a'.repeat(64)}}),env);
 return {response,data:await response.json(),calls};
}
for(const kind of ['read','write'])test(`D1 daily ${kind} limit explains the next reset without retrying SQL`,async()=>{
 const result=await failure(Error(`D1_ERROR: Your account has exceeded D1's free tier daily row ${kind} limit. Upgrade to a paid plan or wait until tomorrow (midnight UTC) to continue.`));
 assert.equal(result.response.status,503);assert.equal(result.data.code,'DATABASE_DAILY_LIMIT');assert.match(result.data.error,/请保留文字/);
 const reset=new Date(result.data.retryAt);assert.equal(reset.getUTCHours(),0);assert.equal(reset.getUTCMinutes(),0);assert.ok(reset>Date.now());assert.ok(Number(result.response.headers.get('Retry-After'))>0);
 assert.equal(result.response.headers.get('Access-Control-Allow-Origin'),'https://cfmcomjq.com');assert.equal(result.calls,1);
});
test('nested quota errors get the same safe explanation',async()=>{
 const result=await failure(Error('D1 execution failed',{cause:Error("Your account has exceeded D1's free tier daily row read limit.")}));assert.equal(result.data.code,'DATABASE_DAILY_LIMIT');
});
test('unknown database errors expose no statement or submitted content',async()=>{
 const result=await failure(Error('private SQL and user text'));assert.equal(result.response.status,503);assert.equal(result.data.error,'页面暂时无法读取，请稍后重试。');assert.equal(result.data.code,undefined);assert.equal(result.calls,1);
});
