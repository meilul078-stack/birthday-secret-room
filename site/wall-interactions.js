import {fireflies} from './effects.js?v=49';
import {cameraMarkup} from './camera-booth.js?v=secure2';
export {mountCamera} from './camera-booth.js?v=secure2';
export {guestbookContent,mountGuestbook} from './paper-boats.js?v=domain1';
export function wallContent(route){
 if(route==='camera')return cameraMarkup();
 if(route==='chalkboard')return `<div class="full-chalkboard"><div class="chalk-stage"><img class="chalk-crop" src="assets/revision/chalkboard-25.webp" width="3200" height="1815" alt="今天是十二月十二日的生日黑板"><a class="chalk-notes" href="#guestbook" aria-label="查看纸船留言"></a></div>${fireflies()}<a class="chalk-back" href="#wall">‹ wall</a></div>`;
 return '';
}
export function mountChalkboard(){return()=>{};}
