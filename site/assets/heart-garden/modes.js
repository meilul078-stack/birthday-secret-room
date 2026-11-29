/* Independent progress and active-play clocks for the two views. */
(function(root){'use strict';
function create(classic,overview){const states={};for(const [id,data] of [['classic',classic],['overview',overview]])states[id]={id,data,engine:root.MazeEngine.create(data),started:false,elapsed:0,resumedAt:null};let active=states.classic;
 function time(now){return active.elapsed+(active.resumedAt===null?0:Math.max(0,now-active.resumedAt))}
 function activate(id,now){if(!states[id])throw new Error('Unknown game mode');if(active.id===id)return active;active.elapsed=time(now);active.resumedAt=null;active=states[id];active.resumedAt=active.engine.snapshot.state==='playing'?now:null;return active}
 function begin(now){active.engine.start();active.started=true;active.elapsed=0;active.resumedAt=now;return active}
 function finish(now){active.elapsed=time(now);active.resumedAt=null;return active.elapsed}
 return {get active(){return active},states,time,activate,begin,finish};}
root.GameModes={create};
})(typeof window!=='undefined'?window:globalThis);
