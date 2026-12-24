/* Alpha 0.82: resolution-independent cartographic feature layer. */
(function(){
 const hash=(x,y,k=0)=>{const n=Math.sin(x*127.1+y*311.7+k*71.3)*43758.5453;return n-Math.floor(n)};
 const f=n=>n.toFixed(2);
 const inside=(x,y,p)=>{let b=false;for(let i=0,j=p.length-1;i<p.length;j=i++){let a=p[i],c=p[j];let ax=a.x??a[0],ay=a.y??a[1],cx=c.x??c[0],cy=c.y??c[1];if((ay>y)!=(cy>y)&&x<(cx-ax)*(y-ay)/(cy-ay)+ax)b=!b}return b};
 const cache=new Map();
 function layer(ps,cs,v,defs){
 const band=v.w<430?2:v.w<800?1:0;if(cache.has(band))return cache.get(band);
 let out='<defs><g id="tree082"><path d="M0 2v-5" stroke="#443e2e" stroke-width=".8"/><path d="M-3 0L0-8 3 0Z" fill="#182f24"/><path d="M0-8L0 0H-3Z" fill="#52754b"/><path d="M-2.2-1L0-6" stroke="#8c9b66" stroke-width=".45"/></g><g id="peak082"><path d="M-12 7L-5-3 0-16 7-5 14 7Z" fill="#68685b"/><path d="M-12 7L0-16 1-3 -4 7Z" fill="#b2ac93"/><path d="M0-16L7-5 3-6 1-3 -2-7Z" fill="#e1ddc8"/><path d="M0-16L1-3 9 7M-5-3L-4 7" fill="none" stroke="#494c43" stroke-width=".65"/></g></defs><g pointer-events="none">';
 for(const p of ps){
 if(p.terrain!=='forest'&&p.terrain!=='mountain'&&p.terrain!=='hills')continue;
 const step=p.terrain==='forest'?(band===2?5:band===1?8:12):p.terrain==='mountain'?12:20;
 for(let dy=-24;dy<=24;dy+=step)for(let dx=-24;dx<=24;dx+=step){
 const x=p.x+dx+(hash(p.x+dx,p.y+dy,1)-.5)*step,y=p.y+dy+(hash(p.x+dx,p.y+dy,2)-.5)*step;
 if(!inside(x,y,p.corners)||hash(x,y,3)<.23)continue;
 const scale=p.terrain==='forest'?.55+hash(x,y,4)*.65:p.terrain==='mountain'?.55+hash(x,y,4)*.8:.38;
 out+='<use href="#'+(p.terrain==='forest'?'tree082':'peak082')+'" transform="translate('+f(x)+' '+f(y)+') scale('+f(scale)+')" opacity="'+(p.terrain==='hills'?'.55':'.92')+'"/>';
 }}
 out+='</g>';cache.set(band,out);return out;
 }
 window.REPUBLIC_CARTOGRAPHY082={layer};
})();