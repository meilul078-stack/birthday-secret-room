/* 唯一地图数据见 maze-data.js。这里统一处理通路和碰撞。 */
(function(root){
  'use strict';
  const DIRS={up:{dx:0,dy:-1,bit:1,opposite:4},right:{dx:1,dy:0,bit:2,opposite:8},down:{dx:0,dy:1,bit:4,opposite:1},left:{dx:-1,dy:0,bit:8,opposite:2}};
  function neighbor(data,u,dir){
    const d=DIRS[dir];if(!d||!(data.cells[u]&d.bit))return null;
    const x=u%data.size+d.dx,y=Math.floor(u/data.size)+d.dy;
    if(x<0||y<0||x>=data.size||y>=data.size)return null;
    return y*data.size+x;
  }
  function route(data,from,to=data.end){
    const prev=new Map([[from,null]]),q=[from];
    for(let i=0;i<q.length;i++){
      const u=q[i];if(u===to)break;
      for(const dir of Object.keys(DIRS)){const v=neighbor(data,u,dir);if(v!==null&&!prev.has(v)){prev.set(v,u);q.push(v)}}
    }
    if(!prev.has(to))return [];
    const p=[];for(let u=to;u!==null;u=prev.get(u))p.push(u);return p.reverse();
  }
  function direction(data,a,b){const delta=b-a;return delta===1?'right':delta===-1?'left':delta===data.size?'down':'up'}
  function create(data){
    let state='ready',position=data.start,steps=0;
    return {get snapshot(){return {state,position,steps}},start(){state='playing';position=data.start;steps=0},move(dir){
      if(state!=='playing')return {moved:false,reason:'inactive'};
      if(position===data.end&&dir==='down'){state='won';steps++;return {moved:true,won:true,from:position,to:position,dir}}
      const to=neighbor(data,position,dir);if(to===null)return {moved:false,reason:'wall'};
      const from=position;position=to;steps++;return {moved:true,won:false,from,to,dir};
    },hint(){if(state!=='playing')return null;const path=route(data,position);return path.length>1?direction(data,path[0],path[1]):'down'}};
  }
  root.MazeEngine={DIRS,neighbor,route,direction,create};
})(typeof window!=='undefined'?window:globalThis);
