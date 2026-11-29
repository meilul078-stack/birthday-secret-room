/* Sparse wildlife: two walkers on the actual maze graph and one free-flying bird. */
(function(root){'use strict';
function create(data,options={}){const random=options.random||Math.random,E=root.MazeEngine,N=data.size,path=E.route(data,0);let clock=0,walkers=[],birds=[];
function neighbors(u){return ['up','right','down','left'].map(d=>E.neighbor(data,u,d)).filter(v=>v!==null)}
function choose(u,previous){const all=neighbors(u),forward=all.filter(v=>v!==previous),pool=forward.length&&random()>.08?forward:all;return pool[Math.min(pool.length-1,Math.floor(random()*pool.length))]??u}
function target(){return {x:1+random()*(N-2),z:1+random()*(N-2)}}
function reset(){clock=0;walkers=[24,71].map((index,kind)=>{const from=path[Math.min(index,path.length-1)];return {kind,from,to:choose(from,-1),previous:-1,progress:0,travel:0,duration:2.6+random()*1.8}});birds=[{from:{x:17.5,z:3.5},to:target(),progress:0,duration:22+random()*14}];return sample()}
function sample(){return {walkers:walkers.map(w=>{const p=Math.floor(w.progress*48)/48;return {kind:w.kind,species:w.kind===0?'shiba':'black-cat',from:w.from,to:w.to,progress:w.progress,frame:Math.floor(w.travel*24)%8,x:w.from%N+.5+(w.to%N-w.from%N)*p,z:Math.floor(w.from/N)+.5+(Math.floor(w.to/N)-Math.floor(w.from/N))*p,bob:0}}),birds:birds.map(b=>({kind:2+Math.floor(clock*5)%2,x:b.from.x+(b.to.x-b.from.x)*b.progress,z:b.from.z+(b.to.z-b.from.z)*b.progress,y:1.95+Math.sin(clock*.8)*.14})),clock}}
function advance(dt){dt=Math.max(0,Math.min(.25,Number.isFinite(dt)?dt:0));clock+=dt;for(const w of walkers){w.travel+=dt/w.duration;w.progress+=dt/w.duration;while(w.progress>=1){w.progress-=1;w.previous=w.from;w.from=w.to;w.to=choose(w.from,w.previous);w.duration=2.6+random()*1.8}}for(const b of birds){b.progress+=dt/b.duration;if(b.progress>=1){b.from=b.to;b.to=target();b.progress=0;b.duration=22+random()*14}}return sample()}
reset();return {advance,sample,reset};}
root.PixelWildlife={create};
})(window);
