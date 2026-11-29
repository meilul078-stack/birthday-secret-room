import {esc,target,link,pct} from './art.js?v=49';
function groupedPages(runs){const pages=[];for(const run of runs){let page=pages[pages.length-1];if(!page||page.source!==run.source){page={source:run.source,runs:[]};pages.push(page);}page.runs.push(run);}return pages;}
function coloredText(page){return (page?.runs||[]).map(r=>`<span style="color:${/^#[0-9a-f]{3,8}$/i.test(r.color||'')?r.color:'#3b3026'}">${(r.text||'').split(/\n\n+/).map(p=>esc(p.replace(/\n/g,''))).join('<br><br>')}</span>`).join('');}
export function journalContent(route,params,data){
 const id=Math.max(1,Math.min(10,Number(params.get('topic'))||1));const topic=data.topics?.find(t=>t.id===id);
 if(route==='bookCover')return `<div class="book-reveal-paper" aria-hidden="true"></div><div class="book-cover-leaf" aria-hidden="true"><img src="assets/revision/bookCover.webp" alt=""></div><div class="book-patina" aria-hidden="true"></div>${target('展开复古手帐','open-book',[52.8,12.5,35.8,77])}${target('返回桌面','desk',[0,0,15,100])}`;
 if(route==='bookIndex')return target('有回声便签，随机播放音频','notebook-voice',[40.9,8.4,17.4,28.7],'data-notebook-voice data-voice-sign')+target('人物，随机播放音频','notebook-voice',[27.7,19.5,11.8,68.2],'data-notebook-voice')+link('房间','room',[13.3,61.5,9.2,9.4])+target('上一步','back',[14.3,75,8.2,10])+link('下一页，提到夜宵','bookQuestion?topic=1',[80.7,38.5,9,8]);
 const nav=link('房间','room',[13.3,61.5,9.2,9.4])+link('上一步',id===1?'bookIndex':`bookQuestion?topic=${id-1}`,[14.3,75,8.2,10])+(id<10?link('下一页',`bookQuestion?topic=${id+1}`,[80.7,38.5,9,8]):target('已到最后一个主题','last-topic',[80.7,38.5,9,8],'disabled'));
 if(route==='bookQuestion'){
  const art=link('阅读'+(topic?.title||'提到夜宵')+'的回声',`bookReader?topic=${id}&page=0`,[52.7,18.4,27.7,48.6],'data-drawing-target="true"');
  if(!topic)return nav+'<div class="book-question-copy" role="status">这一页正在整理，请稍后重试。</div>';
  return nav+`<article class="book-question-copy" data-typewriter><h1>${esc(topic.title)}</h1><div>${esc(topic.question||'').replace(/\n/g,'<br>')}</div></article><div class="question-art" style="${pct([52.7,18.4,27.7,48.6])}">${topic.art?`<img class="attribution-crop" src="${esc(topic.art)}" alt="${esc(topic.title)}的手绘主题图">`:id===1?`<div class="night-art-crop"><img class="attribution-crop" src="assets/revision/bookQuestion-clean-v58.webp" alt="提到夜宵的手绘主题图"></div>`:`<div class="unillustrated-theme">${esc(topic.title)}</div>`}</div>`+art;
 }
 if(route==='bookReader'){
  const pages=groupedPages(topic?.answerPages||[]);const index=Math.max(0,Math.min(Math.max(0,pages.length-1),Number(params.get('page'))||0));const p=pages[index];
  return `<article class="echo-reader" tabindex="0" aria-label="${esc(topic?.title||'回声')}，正文第 ${index+1} 页"><div class="handwritten-copy" style="color:${/^#[0-9a-f]{3,8}$/i.test(p?.color||'')?p.color:'#3b3026'}">${p?coloredText(p):'这一页的文字正在整理。'}</div></article>${index>0?link('上一段',`bookReader?topic=${id}&page=${index-1}`,[2.2,49.6,7.1,9],'data-reader-step="-1"'):target('向上阅读','reader-up',[2.2,49.6,7.1,9],'disabled data-reader-step="-1"')}${index<pages.length-1?link('下一段',`bookReader?topic=${id}&page=${index+1}`,[91.5,48.8,7.3,9.6],'data-reader-step="1"'):target('向下阅读','reader-down',[91.5,48.8,7.3,9.6],'data-reader-step="1"')}${link('关闭正文，回到对应主题页',`bookQuestion?topic=${id}`,[86.6,3.2,3.2,5.8])}<span class="reader-page-counter">${index+1} / ${Math.max(1,pages.length)}</span>`;
 }
 return '';
}
