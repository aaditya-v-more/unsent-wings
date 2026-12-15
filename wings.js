// Two drafts, one night.
const drafts = ["i miss you", "i miss you too"];
const canvas = document.querySelector("canvas");
const ctx = canvas.getContext("2d");
const { sin, cos, PI, hypot, atan2 } = Math;
const turn = PI * 2;
let seed = 419;
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}
function fade(t, start, end) {
  const u = Math.min(1, Math.max(0, (t-start)/(end-start)));
  return u*u*(3-2*u);
}
const mix = (x,y,u) => x+(y-x)*u;
const palettes = [
  ["#716aff","#498bff","#4eeaff","#acffff","#ffefd4"],
  ["#ba53ff","#ff4993","#ff896b","#ffd1a3","#fffadd"]
];
// Reuse the same ink across thousands of tiny moving words. Offline
// stills and film frames can afford fresh type at every angle and size.
const capture = new URLSearchParams(location.search).has("capture");
const ink = palettes.map((colors,id)=>colors.map(color=>{
  const stamp=document.createElement("canvas");
  const pen=stamp.getContext("2d");
  pen.font="bold 20px Arial";
  stamp.width=Math.ceil(pen.measureText(drafts[id]).width)+4;
  stamp.height=26;
  pen.font="bold 20px Arial";
  pen.fillStyle=color;
  pen.textBaseline="middle";
  pen.fillText(drafts[id],2,13);
  return stamp;
}));

// Trace the outer edge of a forewing and a scalloped hindwing.
// Each curve ends at the tip of a vein.
const edge = [
  [11,-30], [75,-120,363,-384,460,-344],
  [494,-333,449,-246,442,-215], [448,-182,420,-136,409,-117],
  [414,-88,386,-65,374,-44], [372,-13,327,10,293,24],
  [340,32,377,72,341,100], [362,128,337,170,301,172],
  [310,205,278,242,246,232], [241,267,204,282,180,261],
  [156,310,127,274,115,254], [71,264,39,208,30,148],
  [19,115,10,68,9,32]
];
function border(i,u) {
  const a=edge[i], b=edge[i+1], v=1-u;
  return [0,1].map(k=>v**3*a.at(k-2)+3*v*v*u*b[k]+3*v*u*u*b[k+2]+u**3*b[k+4]);
}
const scales=[];
function mark(x,y,angle,size,tone,opacity,dot=false) {
  scales.push({x,y,angle,size,tone,opacity,dot,spin:random()*turn,drift:random()});
}
for(let i=0;i<edge.length-1;i++) {
  let last=border(i,0);
  for(let n=1;n<=180;n++){
    const p=border(i,n/180);
    if(hypot(p[0]-last[0],p[1]-last[1])>4){
      mark(...p,0,1+random()*1.7,3,.9,true);
      last=p;
    }
  }
  // A fan of words, separated by narrow strips of night.
  const count = i===0 ? 28 : i===11 ? 9 : 16;
  for(let j=0;j<count;j++){
    const u=(j+.5)/count;
    const [x,y]=border(i,u);
    const length=hypot(x,y), angle=atan2(y,x);
    for(let r=16+random()*54;r<length-5;){
      const size=5+random()*6;
      const f=(r+size*2.2)/length;
      const eye = ((u-.5)*3)**2 + ((f-.82)*13)**2;
      const vein = sin(PI*u)**.55;
      if(f<1 && (eye>.7 || eye<.28)){
        const tone = eye<1.6 || j===0 ? 4 : f>.88 ? 0 : f>.68 ? 2 : f>.36 ? 1 : 0;
        mark(x*f,y*f,angle,size,tone,(.32+.67*random())*vein*(f>.9?.55:1));
      }
      r+=size*4.9;
    }
  }
}
// Antennae and the beaded spine.
for(let n=0;n<55;n++) mark(5+n*n*.03,-29-n*2.8,0,n>50?3:1.3,4,.9,true);
for(let n=0;n<66;n++) mark(5*sin(PI*n/66),-42+n*2.6,0,3+2*sin(n*.3),3,.95,true);

const stars=Array.from({length:460},()=>[random()*1080,random()*1920,random()**3,random()*turn]);
function glow(x,y,r,color){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color); g.addColorStop(1,"transparent");
  ctx.fillStyle=g;
  ctx.fillRect(x-r,y-r,2*r,2*r);
}
function butterfly(t,id,x,y,scale,tilt){
  if(t<0) return;
  const colors=palettes[id];
  const beat = (1-cos(t*5.4))*.5;
  const fold = .99-.55*beat**3;
  ctx.save();
  ctx.translate(x,y+21*sin(4*t)); ctx.rotate(tilt);
  ctx.scale(scale,scale);
  ctx.globalCompositeOperation="lighter";
  for(const side of [-1,1]){
    ctx.save();
    ctx.scale(side,1);
    ctx.globalAlpha=fade(t,.3,1.9)*.33;
    glow(208*fold,-43,360,colors[1]);
    for(const s of scales){
      const a=fade(t,.05+s.drift*.58,1.35+s.drift*.85);
      const swirl=(1-a)*6+s.spin;
      const burst=fade(t,0,.82);
      const radius=(1-a)*(260+540*s.drift)*burst;
      const px=s.x*fold*burst+radius*cos(swirl);
      const py=(s.y+s.x*.1*beat)*burst+radius*sin(swirl);
      const size=s.size*(1+(1-a)**3*(s.dot?1:4));
      ctx.globalAlpha=fade(t,s.drift*.52,.65+s.drift*.5)*s.opacity*(.8+.2*cos(4*t+s.spin))*(.18+.82*fade(t,.8,1.65));
      ctx.fillStyle=colors[s.tone];
      if(s.dot) {
        ctx.fillRect(px,py,size,size);
      } else {
        ctx.save(); ctx.translate(px,py); ctx.scale(side,1);
        ctx.rotate(side*(s.angle*a+(1-a)*sin(s.spin)));
        ctx.scale(fold*size/20,size/20);
        if(capture) ctx.fillText(drafts[id],0,0);
        else {
          const stamp=ink[id][s.tone];
          ctx.drawImage(stamp,-stamp.width/2,-13);
        }
        ctx.restore();
      }
    }
    ctx.restore();
  }
  ctx.restore();
}
function line(text,y,font,color,alpha=1){
  ctx.globalAlpha=alpha; ctx.font=font; ctx.fillStyle=color;
  ctx.fillText(text,540,y); ctx.globalAlpha=1;
}
function frame(t){
  ctx.fillStyle="#040517"; ctx.fillRect(0,0,1080,1920);
  glow(540,910,1000,"#151541");
  for(const [x,y,s,p] of stars){
    ctx.globalAlpha=(.6+.4*sin(p+turn*t/3))*.74;
    ctx.fillStyle="#c1dbff";
    ctx.fillRect(x+12*sin(p+t*turn/6),(y+1920-t*160)%1920,s*3+1,s*3+1);
  }
  ctx.globalAlpha=1;
  ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.font="bold 20px Arial";
  const pair=fade(t,5,7.1), fly=fade(t,9.85,12);
  const zoom=1+.42*(1-fade(t,1,3.45));
  butterfly(t-.52,0,540-156*pair+280*fly,928-281*pair-1300*fly,
    zoom-.39*pair,-.15*sin(t*2)+.44*pair);
  butterfly(t-6.4,1,698-490*fly,1188-1700*fly,.64,-.48+.19*sin(t*2));
  const intro=1-fade(t,.62,1.18)+fade(t,11.1,11.85);
  const reply=fade(t,5.22,5.66)*(1-fade(t,6.6,7.3));
  line(drafts[0],915,"italic 122px Georgia","#aefaff",intro);
  line(drafts[1],1180,"italic 104px Georgia","#ffb69f",reply);
  const title=1-fade(t,4.4,5.1)+fade(t,11.1,11.85);
  ctx.shadowBlur=15; ctx.shadowColor="#040517";
  line("i coded wings for the texts",321,"bold 58px Arial","#fff9ed",title);
  line("i never sent.",395,"bold 58px Arial","#fff9ed",title);
  ctx.shadowBlur=0;
}
let start=performance.now();
const still=matchMedia("(prefers-reduced-motion: reduce)").matches;
function animate(now){
  frame(still ? 8.7 : ((now-start)/1000)%12);
  if(!still) requestAnimationFrame(animate);
}
canvas.onclick=()=>{start=performance.now()};
if(!capture) animate(start);
