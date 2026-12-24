/* Alpha 0.82: resolution-independent cartographic feature layer. */
(function(){
 const hash=(x,y,k=0)=>{const n=Math.sin(x*127.1+y*311.7+k*71.3)*43758.5453;return n-Math.floor(n)};
 const f=n=>n.toFixed(2);
 const inside=(x,y,p)=>{let b=false;for(let i=0,j=p.length-1;i<p.length;j=i++){let a=p[i],c=p[j];let ax=a.x??a[0],ay=a.y??a[1],cx=c.x??c[0],cy=c.y??c[1];if((ay>y)!=(cy>y)&&x<(cx-ax)*(y-ay)/(cy-ay)+ax)b=!b}return b};
 const cache=new Map();
 function urban(cs,v,defs){
 if(v.w>800)return '';
 let out='<g pointer-events="none" stroke-linejoin="round">';
 for(const c of cs){
 const capital=c.name===defs[c.country].capital;
 if(!capital&&v.w>460)continue;
 const industrial=/industrial/i.test(c.name), n=capital?4:2;
 out+='<g transform="translate('+f(c.x)+' '+f(c.y)+') rotate('+f(hash(c.x,c.y)*80-40)+')">';
 for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){
 if(Math.abs(i)+Math.abs(j)>n+1||hash(c.x+i,c.y+j,9)<.22)continue;
 const x=i*3.8,y=j*3.8,w=1.7+hash(i+c.x,j+c.y,3)*1.1,h=1.6+hash(i+c.x,j+c.y,4)*1.2;
 out+='<rect x="'+f(x+.65)+'" y="'+f(y+.85)+'" width="'+f(w)+'" height="'+f(h)+'" fill="#252a25" opacity=".65"/><rect x="'+f(x)+'" y="'+f(y)+'" width="'+f(w)+'" height="'+f(h)+'" fill="'+(industrial?'#9caaa6':hash(x+c.x,y+c.y,7)>.5?'#a78c70':'#c2b39a')+'" stroke="#504c40" stroke-width=".25"/><path d="M'+f(x)+' '+f(y)+'h'+f(w)+'" stroke="#e3d5b7" stroke-width=".35"/>';
 }
 out+='</g>';
 }
 return out+'</g>';
 }
 function layer(ps,cs,v,defs){
 const band=v.w<430?2:v.w<800?1:0;if(cache.has(band))return cache.get(band)+urban(cs,v,defs);
 let out='<defs><g id="tree082"><path d="M0 2v-5" stroke="#443e2e" stroke-width=".8"/><path d="M-3 0L0-8 3 0Z" fill="#182f24"/><path d="M0-8L0 0H-3Z" fill="#52754b"/><path d="M-2.2-1L0-6" stroke="#8c9b66" stroke-width=".45"/></g><g id="peak082"><path d="M-12 7L-5-3 0-16 7-5 14 7Z" fill="#68685b"/><path d="M-12 7L0-16 1-3 -4 7Z" fill="#b2ac93"/><path d="M0-16L7-5 3-6 1-3 -2-7Z" fill="#e1ddc8"/><path d="M0-16L1-3 9 7M-5-3L-4 7" fill="none" stroke="#494c43" stroke-width=".65"/></g></defs><g pointer-events="none">';
 for(const p of ps){
 if(p.terrain!=='forest'&&p.terrain!=='mountain'&&p.terrain!=='hills')continue;
 const step=p.terrain==='forest'?(band===2?4:band===1?6:10):p.terrain==='mountain'?12:20;
 for(let dy=-24;dy<=24;dy+=step)for(let dx=-24;dx<=24;dx+=step){
 const x=p.x+dx+(hash(p.x+dx,p.y+dy,1)-.5)*step,y=p.y+dy+(hash(p.x+dx,p.y+dy,2)-.5)*step;
 if(!inside(x,y,p.corners)||hash(x,y,3)<.23)continue;
 const scale=p.terrain==='forest'?.55+hash(x,y,4)*.65:p.terrain==='mountain'?.55+hash(x,y,4)*.8:.38;
 out+='<use href="#'+(p.terrain==='forest'?'tree082':'peak082')+'" transform="translate('+f(x)+' '+f(y)+') scale('+f(scale)+')" opacity="'+(p.terrain==='hills'?'.55':'.92')+'"/>';
 }}
 out+='</g>';cache.set(band,out);return out+urban(cs,v,defs);
 }
 window.REPUBLIC_CARTOGRAPHY082={layer};
})();