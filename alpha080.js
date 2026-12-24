/* REPUBLIC: Rise of Nations — Alpha 0.80 / The Living Atlas
   Procedural geographic atlas, separate from province/state simulation.
   Terrain and transport networks are deterministic and cached between turns. */
(function(){
 'use strict';
 const W=1200,H=720,GRID=1,GW=Math.ceil(W/GRID)+1,GH=Math.ceil(H/GRID)+1;
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 const blend=(a,b,t)=>a+(b-a)*t;
 const hash=(x,y,k=0)=>{let z=Math.sin(x*127.1+y*311.7+k*113.17)*43758.5453;return z-Math.floor(z)};
 const smooth=t=>t*t*(3-2*t);
 function noise(x,y,k=0){let a=Math.floor(x),b=Math.floor(y),u=smooth(x-a),v=smooth(y-b);return blend(blend(hash(a,b,k),hash(a+1,b,k),u),blend(hash(a,b+1,k),hash(a+1,b+1,k),u),v)}
 const ranges=[
  {width:53,strength:.89,points:[[112,572],[210,544],[315,483],[433,446],[550,479],[650,439],[768,467],[870,514],[985,577]]},
  {width:43,strength:.68,points:[[799,67],[864,156],[910,245],[939,343],[1014,414],[1084,489],[1122,598]]},
  {width:26,strength:.37,points:[[319,101],[423,153],[529,171],[632,153],[743,207],[818,251]]}
 ];
 function distSegment(x,y,a,b){let dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy));return Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t)}
 function mountainInfluence(x,y){let v=0;for(let r of ranges){let d=1e5;for(let i=1;i<r.points.length;i++)d=Math.min(d,distSegment(x,y,r.points[i-1],r.points[i]));v=Math.max(v,r.strength*Math.exp(-Math.pow(d/r.width,2)))}return v}
 function terrainAt(x,y){let m=mountainInfluence(x,y),wet=noise(x/66,y/61,8)*.62+noise(x/24,y/33,2)*.38;
  return m>.51?'mountain':m>.32?'hills':wet>.54?'forest':'plains'}
 let raster=null;
 function texture(ps,cs,defs){
  if(raster)return raster;
  try{
   const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)return '';
   const mask=document.createElement('canvas');mask.width=W;mask.height=H;
   const mc=mask.getContext('2d',{willReadFrequently:true});mc.fillStyle='#fff';
   for(const p of ps)mc.fill(new Path2D(p.path));
   const land=mc.getImageData(0,0,W,H).data;
   const hmap=new Float32Array(GW*GH),fmap=new Float32Array(GW*GH),drymap=new Float32Array(GW*GH);
   for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){
    const x=i*GRID,y=j*GRID,m=mountainInfluence(x,y);
    const mainRidge=Math.pow(1-Math.abs(2*noise(x/24,y/18,4)-1),2.2);
    const smallRidge=Math.pow(1-Math.abs(2*noise(x/10,y/11,5)-1),2);
    const warpX=x+22*(noise(x/45,y/45,31)-.5),warpY=y+22*(noise(x/48,y/48,32)-.5);
    const ridge=(a,b,k)=>Math.pow(1-Math.abs(2*noise(warpX/a,warpY/b,k)-1),2.8);
    const relief=.045+.13*noise(x/115,y/106,1)+m*(.20+.40*ridge(35,24,4)+.23*ridge(15,11,5)+.12*ridge(6,5,33));
    const forestBase=noise(x/58,y/50,8)*.7+noise(x/24,y/29,2)*.3;
    const forest=clamp((forestBase-.48)*5)*(1-clamp((relief-.48)*2));
    const dry=noise(x/136,y/108,17)*.64+noise(x/44,y/46,12)*.36;
    let idx=j*GW+i;hmap[idx]=relief;fmap[idx]=forest;drymap[idx]=dry;
   }
   function sample(field,x,y){x=clamp(x/GRID,0,GW-1.0001);y=clamp(y/GRID,0,GH-1.0001);let i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;return blend(blend(field[j*GW+i],field[j*GW+i+1],u),blend(field[(j+1)*GW+i],field[(j+1)*GW+i+1],u),v)}
   const im=ctx.createImageData(W,H),pix=im.data;
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    let k=(y*W+x)*4;if(land[k+3]===0)continue;
    let h=sample(hmap,x,y),f=sample(fmap,x,y),dry=sample(drymap,x,y);
    let slope=sample(hmap,x-4,y-4)-sample(hmap,x+4,y+4);
    let fine=sample(hmap,x-1,y-1)-sample(hmap,x+1,y+1);let light=clamp(.96+slope*7+fine*5,.38,1.65),rock=clamp((h-.38)*2.1),snow=clamp((h-.78)*5.5);
    let field=[blend(103,147,dry),blend(127,141,dry),blend(86,91,dry)];
    let vegetation=[blend(field[0],43,f),blend(field[1],77,f),blend(field[2],57,f)];
    let grain=((Math.imul(x+31,374761393)^Math.imul(y+71,668265263))>>>12)%33-16; grain+=f*18*(noise(x/2,y/2,43)-.5);
    let contour=0;
    for(let n=0;n<3;n++){
     let c=blend(vegetation[n],[137,137,123][n],rock);
     c=blend(c,[223,222,210][n],snow);
     pix[k+n]=clamp((c+grain*.42+contour)*light,0,255);
    }
    pix[k+3]=255;
   }
   ctx.putImageData(im,0,0);
   const lakes=[{x:460,y:318,rx:25,ry:9},{x:746,y:353,rx:21,ry:13},{x:838,y:574,rx:18,ry:8},{x:325,y:352,rx:13,ry:6}];
   for(let l of lakes){ctx.beginPath();for(let i=0;i<=36;i++){let t=i*Math.PI*2/36,r=1+.13*Math.sin(5*t+l.x)+.09*Math.cos(9*t+l.y),x=l.x+Math.cos(t)*l.rx*r,y=l.y+Math.sin(t)*l.ry*r;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)}ctx.closePath();ctx.fillStyle='#426b76';ctx.fill();ctx.strokeStyle='#c1c6a7';ctx.lineWidth=1.1;ctx.stroke();}
   for(let i=0;i<cs.length;i++){
    let c=cs[i],capital=!!defs[c.country]&&c.name===defs[c.country].capital;
    let r=capital?17:10;ctx.save();ctx.translate(c.x,c.y);ctx.rotate(((i*19)%28-14)*Math.PI/180);
    ctx.fillStyle='#858b78';ctx.globalAlpha=.52;
    for(let yy=-r;yy<=r;yy+=3)for(let xx=-r;xx<=r;xx+=4){if((xx/r)**2+(yy/r)**2>1||hash(i+xx,yy,22)>.84)continue;let w=2+hash(i+xx,yy,1)*2.2;ctx.fillRect(xx,yy,w,2+hash(xx,yy,3));}
    ctx.globalAlpha=.75;ctx.strokeStyle='#d7cfb1';ctx.lineWidth=.85;
    ctx.beginPath();ctx.moveTo(-r*.8,0);ctx.lineTo(r*.8,0);ctx.moveTo(0,-r*.8);ctx.lineTo(0,r*.8);ctx.stroke();ctx.restore();
   }
   raster=canvas.toDataURL('image/png');return raster;
  }catch(e){console.error('Atlas terrain generation:',e);return ''}
 }
 const rivers=[
  [[332,425],[374,430],[418,413],[480,440],[552,458],[600,512],[642,555],[658,641],[685,683]],
  [[816,217],[799,269],[751,320],[728,375],[759,443],[752,516],[791,585],[819,678]],
  [[523,172],[504,226],[527,285],[560,331],[601,389],[636,444]],
  [[1026,361],[977,396],[933,432],[904,485],[865,538],[840,595]],
  [[277,498],[321,475],[365,445]],
  [[706,384],[741,402],[757,450]]
 ];
 function curve(pts){if(!pts.length)return '';let s='M'+pts[0].x.toFixed(1)+' '+pts[0].y.toFixed(1);for(let i=0;i<pts.length-1;i++){let p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(pts.length-1,i+2)];let a={x:p1.x+(p2.x-p0.x)/6,y:p1.y+(p2.y-p0.y)/6},b={x:p2.x-(p3.x-p1.x)/6,y:p2.y-(p3.y-p1.y)/6};s+=' C'+a.x.toFixed(1)+' '+a.y.toFixed(1)+' '+b.x.toFixed(1)+' '+b.y.toFixed(1)+' '+p2.x.toFixed(1)+' '+p2.y.toFixed(1)}return s}
 let vectorCache=new Map();
 function details(ps,cs,v,defs){
  let band=v.w<550?2:v.w<900?1:0;if(vectorCache.has(band))return vectorCache.get(band);
  let out='<g class="atlas080-infrastructure" pointer-events="none">';
  for(let i=0;i<rivers.length;i++){
   let pts=rivers[i].map(([x,y],j)=>({x:x+Math.sin(j*2.7+i)*3.1,y:y+Math.cos(j*2.3+i)*3})),d=curve(pts);
   out+='<path d="'+d+'" fill="none" stroke="#1c3439" stroke-width="'+(i<4?5:3)+'" opacity=".55"/>';
   out+='<path d="'+d+'" fill="none" stroke="#80adbb" stroke-width="'+(i<4?2.45:1.55)+'" opacity=".95"/>';
  }
  const by=new Map(ps.map(p=>[p.id,p])),routes=[];
  function route(a,b){let start=by.get(a.province),goal=by.get(b.province);if(!start||!goal)return [];
   const dist=new Map([[start.id,0]]),prev=new Map(),open=[start.id],visited=new Set();
   while(open.length){open.sort((u,v)=>dist.get(u)-dist.get(v));let id=open.shift();if(visited.has(id))continue;visited.add(id);
    if(id===goal.id){let path=[goal];while(prev.has(id)){id=prev.get(id);path.unshift(by.get(id))}return path}
    let p=by.get(id);for(let n of p.neighbors){let q=by.get(n);if(!q)continue;let dd=dist.get(p.id)+Math.hypot(p.x-q.x,p.y-q.y)*(q.terrain==='mountain'?2.9:q.terrain==='hills'?1.5:1);if(dd<(dist.get(n)??Infinity)){dist.set(n,dd);prev.set(n,p.id);open.push(n)}}
   }
   return [];
  }
  const seen=new Set();
  for(let i=0;i<cs.length;i++){
   let a=cs[i],near=cs.map((b,j)=>({b,j,d:Math.hypot(b.x-a.x,b.y-a.y)})).filter(x=>x.j!==i).sort((a,b)=>a.d-b.d).slice(0,2);
   for(let n of near){let key=[i,n.j].sort((a,b)=>a-b).join(':');if(seen.has(key))continue;seen.add(key);
    let pts=route(a,n.b);if(pts.length<2)continue;
    let rail=cs[i].name===defs[a.country]?.capital||n.b.name===defs[n.b.country]?.capital;
    routes.push({d:curve(pts),rail});
   }
  }
  for(let {d,rail} of routes){out+='<path d="'+d+'" fill="none" stroke="#26312e" stroke-width="'+(rail?4.1:3.1)+'" opacity=".65"/>';
   out+='<path d="'+d+'" fill="none" stroke="'+(rail?'#c2bbab':'#b8a47a')+'" stroke-width="'+(rail?1.8:1.4)+'" opacity=".88"/>';
   if(rail)out+='<path d="'+d+'" fill="none" stroke="#374037" stroke-width="1.8" stroke-dasharray="1 6" opacity=".95"/>';
  }
  if(band){for(let p of ps){if(p.development<45||p.terrain==='mountain')continue;
   let q=p.neighbors.map(id=>by.get(id)).find(n=>n&&n.id>p.id&&n.country===p.country&&n.development>50);
   if(q){let d=curve([p,q]);out+='<path d="'+d+'" stroke="#b6ab8a" fill="none" stroke-width=".65" opacity=".58"/>'}
  }}
  if(band){for(const c of cs){const size=c.name===defs[c.country]?.capital?34:20;out+='<image href="assets/atlas081/urban-district.svg" x="'+(c.x-size/2)+'" y="'+(c.y-size/2)+'" width="'+size+'" height="'+size+'" opacity=".92"/>';}}
  out+='</g>';vectorCache.set(band,out);return out;
 }
 window.REPUBLIC_ATLAS080={texture,details,terrainAt};
})();