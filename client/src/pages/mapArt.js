// Draw independent paper, ink and wash layers once, then move them with the scroll.
export function createMapArt() {
  const W = 1280, H = 720, tau = Math.PI*2;
  const ink = '#382d21', sepia = '#816749';
  function random(seed) {
    return () => { seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; };
  }
  function layer(w,h,draw) {
    const c=document.createElement('canvas'); c.width=w; c.height=h;
    draw(c.getContext('2d')); return c;
  }
  function stroke(g,points,color=ink,width=1,closed=false) {
    g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
    if(closed)g.closePath();
    g.lineJoin='round';g.lineCap='round';g.strokeStyle=color;g.lineWidth=width;g.stroke();
  }
  function shape(g,points,fill) {
    g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
    g.closePath();g.fillStyle=fill;g.fill();
  }
  function curve(g,path,color=ink,width=1) {
    g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.lineJoin='round';g.stroke(new Path2D(path));
  }
  function circle(g,x,y,r,color) {
    g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=color;g.fill();
  }
  const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};

  const parchment=layer(W,H,g=>{
    const r=random(1709);
    function noiseGrid(cell){
      const cols=Math.ceil(W/cell)+1, rows=Math.ceil(H/cell)+1;
      const data=Array.from({length:cols*rows},()=>r());
      return (x,y)=>{
        const ix=Math.floor(x/cell),iy=Math.floor(y/cell),k=iy*cols+ix;
        const a=smooth(x/cell-ix),b=smooth(y/cell-iy);
        return (1-b)*(data[k]*(1-a)+data[k+1]*a)+b*(data[k+cols]*(1-a)+data[k+cols+1]*a);
      };
    }
    const broad=noiseGrid(148),fine=noiseGrid(26),rough=noiseGrid(7);
    const image=g.createImageData(W,H), d=image.data;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const n=broad(x,y),m=fine(x,y),j=rough(x,y);
      const edge=Math.max(0,Math.min(x,W-1-x,y,H-1-y)-(m*12+j*7));
      const char=25*Math.exp(-edge/24)+36*Math.exp(-edge/5);
      const radial=Math.hypot((x-W*.46)/W,(y-H*.38)/H);
      const v=(n-.5)*21+(m-.5)*8+(j-.5)*3+(r()-.5)*9-18*radial-char;
      const i=(y*W+x)*4;d[i]=246+v*.74;d[i+1]=228+v*.87;d[i+2]=192+v*.99;d[i+3]=255;
    }
    g.putImageData(image,0,0);
    for(let i=0;i<13500;i++){
      const x=r()*W,y=r()*H;
      stroke(g,[[x,y],[x+(r()-.43)*5,y+r()*1.7]],i%3?'rgba(104,75,41,.10)':'rgba(255,249,215,.30)',.45+r()*.6);
    }
    // Shallow creases and small fractured areas in the darker rim.
    for(const x of [327,953]){
      const pts=Array.from({length:24},(_,i)=>[x+Math.sin(i*.72)*1.8+r()*2,i*32]);
      stroke(g,pts,'rgba(91,63,34,.075)',3);stroke(g,pts.map(([a,b])=>[a+2,b]),'rgba(255,249,213,.17)',2);
    }
    for(let i=0;i<33;i++){
      const x=r()*W, y=i%2?H:0,dir=i%2?-1:1;
      const depth=4+r()**3*33;
      stroke(g,[[x,y],[x+2,y+dir*depth*.37],[x-1,y+dir*depth*.64],[x+4,y+dir*depth]],'rgba(76,49,27,.42)',.8);
    }
  });

  const island=layer(1320,630,g=>{
    g.scale(2,2);g.translate(-22,8);
    const r=random(913), coast=new Path2D(
      'M149 166 Q161 160 161 151 L177 146 183 133 199 128 209 110 230 106 240 98 262 99 275 83 292 87 315 73 330 78 350 63 370 66 382 60 398 67 417 65 428 77 450 76 463 86 477 88 482 100 508 104 519 117 543 119 558 131 547 140 528 143 520 154 504 154 492 166 469 171 475 180 465 186 447 184 432 199 415 196 400 211 385 205 372 212 354 205 337 219 322 215 309 229 294 222 277 228 265 216 246 219 236 207 218 209 207 196 192 198 189 185 171 186 167 175 150 175 Z');
    function coastStroke(s,color,w){
      g.save();g.translate(352,151);g.scale(s,s);g.translate(-352,-151);
      g.lineJoin='round';g.lineWidth=w;g.strokeStyle=color;g.stroke(coast);g.restore();
    }
    for(let j=20;j>0;j--){
      g.save();
      g.translate(352,151);g.scale(1+j*.009,1+j*.018);g.translate(-352,-151);
      g.fillStyle='rgba(73,135,139,.048)';g.fill(coast);g.restore();
    }
    // Engraved wavelets extend into the negative space around the shore.
    for(let i=0;i<530;i++){
      const x=68+r()*555,y=25+r()*251;
      if(((x-350)/285)**2+((y-156)/142)**2>1||g.isPointInPath(coast,x,y))continue;
      const len=3+r()*13;
      curve(g,'M'+x+' '+y+' q'+len*.45+' -2 '+len+' 0','rgba(45,88,89,.49)',.7);
    }
    coastStroke(1.16,'#6c8c85',.65);coastStroke(1.095,'rgba(92,83,63,.42)',.85);coastStroke(1.055,'#9c8c70',1.1);
    g.fillStyle='#d2c38f';g.fill(coast);coastStroke(1,ink,2);
    g.save();g.clip(coast);
    for(let i=0;i<6100;i++){
      const x=147+r()*414,y=52+r()*185;
      if(!g.isPointInPath(coast,x,y))continue;
      if(!g.isPointInPath(coast,x+5,y+6))stroke(g,[[x,y],[x+2,y-3]],'#8c7856',.75);
      else if(i%3===0)circle(g,x,y,.35+r()*.4,'rgba(102,91,62,.28)');
    }
    for(let i=0;i<450;i++){
      const x=150+r()*410,y=60+r()*165;
      circle(g,x,y,3+r()*10,'rgba(111,123,63,.045)');
    }
    function mountain(x,y,w,h){
      const a=[x-w*.5,y],b=[x-w*.16,y-h*.6],top=[x,y-h],d=[x+w*.21,y-h*.54],e=[x+w*.5,y+1];
      shape(g,[a,b,top,d,e],'#f0deb4');shape(g,[top,d,e,[x+w*.1,y]],'#a69469');stroke(g,[a,b,top,d,e],ink,1.45);
      const foot=[x+w*.14,y-h*.14];stroke(g,[top,[x+w*.05,y-h*.56],[x+w*.02,y-h*.48],foot],sepia,1);
      for(let j=1;j<11;j++){
        const f=j/12;
        stroke(g,[[x+w*.14*f,y-h*(1-.86*f)],[x+w*.45*f,y-h*(1-f)]],'#7e6b4d',.85);
      }
    }
    for(const specs of [[265,129,49,31],[293,124,53,36],[315,121,57,44],[341,115,44,35],[361,108,37,28],
      [278,144,49,39],[308,138,67,51],[336,135,55,42],[364,125,46,38],[389,116,40,32]]) mountain(...specs);
    function pine(x,y,s){
      g.save();g.translate(x,y);g.scale(s,s);
      shape(g,[[0,-12],[-4,1],[4,1]],'#788155');
      stroke(g,[[0,3],[0,-11]],ink,1.2);
      for(let j=0;j<3;j++){const a=j*3;stroke(g,[[-2.2-j,-6+a],[0,-12+a],[2.2+j,-6+a]],ink,1);}
      g.restore();
    }
    for(const [cx,cy] of [[211,157],[243,132],[258,186],[283,204],[310,199],[396,136],[425,125],[451,108],[482,138],[385,185]])for(let i=0;i<13;i++){pine(cx+(r()-.5)*35,cy+(r()-.5)*14,.55+r()*.35);}
    curve(g,'M350 132 C335 154 368 151 353 172 S364 185 335 225','#658e90',3.4);
    // Trail terminates in a small crossed-ink destination mark.
    g.setLineDash([1.8,6.1]);curve(g,'M203 174 C241 184 242 138 278 158 S322 198 357 168 S391 180 412 168 S445 158 469 132','#983b25',2.7);g.setLineDash([]);
    stroke(g,[[464,127],[474,137]],'#9e3421',3.5);stroke(g,[[474,126],[464,138]],'#9e3421',3.5);
    g.restore();
    function islet(x,y,s){
      g.save();g.translate(x,y);g.scale(s,s);
      const pts=[[-19,3],[-12,-3],[-6,-2],[1,-8],[12,-7],[16,-1],[8,3],[0,4],[-9,7]];
      shape(g,pts,'#c8b48b');stroke(g,pts,ink,1.3,true);g.restore();
    }
    islet(516,180,.94);islet(537,175,.45);islet(172,213,.52);
  });
  const compass=layer(240,240,g=>{
    g.translate(120,120);g.scale(2.4,2.4);g.save();
    for(const [rad,width] of [[37,.65],[33,1.2],[28,.6]]){
      g.beginPath();g.arc(0,0,rad,0,tau);g.strokeStyle=sepia;g.lineWidth=width;g.stroke();
    }
    for(let i=0;i<32;i++){
      g.save();g.rotate(i*tau/32);stroke(g,[[0,-33],[0,i%4?-35:-39]],sepia,.75);g.restore();
    }
    for(let i=0;i<8;i++){
      g.save();g.rotate(i*tau/8);
      const length=i%2?28:46, half=i%2?4:7;
      shape(g,[[0,-length],[-half,-half],[0,0]],ink);
      shape(g,[[0,-length],[half,-half],[0,0]],'#e9d7ad');
      stroke(g,[[0,-length],[half,-half],[0,0],[-half,-half],[0,-length]],ink,.95);
      g.restore();
    }
    shape(g,[[0,-46],[-7,-7],[0,0]],'#a03d24');
    circle(g,0,0,3.2,ink);circle(g,0,0,1.2,'#e9d7ad');g.restore();
  });

  function note(w,h,seed,ruled) {
    const pad=28;
    return layer(w+pad*2,h+pad*2,g=>{
      const r=random(seed), pts=[];
      const sides=[[[0,0],[w,0]],[[w,0],[w,h]],[[w,h],[0,h]],[[0,h],[0,0]]];
      for(const [[x,y],[a,b]] of sides){
        const n=Math.ceil(Math.hypot(a-x,b-y)/5);
        for(let i=0;i<n;i++)pts.push([x+(a-x)*i/n+(r()-.5)*2.9,y+(b-y)*i/n+(r()-.5)*3.5]);
      }
      g.translate(pad,pad);g.shadowColor='rgba(75,48,22,.34)';g.shadowBlur=7;g.shadowOffsetY=4;
      shape(g,pts,'#f4e7bf');g.shadowColor='transparent';
      g.save();g.clip();
      const tint=g.createLinearGradient(0,0,w,h);tint.addColorStop(0,'#f8edcf');tint.addColorStop(.6,'#eee0b8');tint.addColorStop(1,'#dfc99b');
      g.fillStyle=tint;g.fillRect(-2,-2,w+4,h+4);
      for(let i=0;i<w*h*.16;i++){circle(g,r()*w,r()*h,r()*.75+.2,i%2?'rgba(110,78,42,.085)':'rgba(255,252,226,.31)');}
      if(ruled){
        for(let y=31;y<h;y+=19)stroke(g,[[0,y],[w*.46,y+.6],[w,y-.4]],'rgba(96,119,120,.46)',1);
        stroke(g,[[24,0],[23.5,h]],'rgba(160,99,80,.40)',1.1);
      }
      g.restore();stroke(g,pts,'rgba(124,99,62,.45)',.9,true);
      if(!ruled)return;
      g.save();g.translate(w*.48,1);g.rotate(seed%2?.075:-.08);
      const tape=[[-40,-12],[38,-11],[36,-7],[39,-3],[37,1],[39,7],[37,12],[-41,11],[-39,7],[-41,3],[-39,-1],[-41,-6]];
      shape(g,tape,'rgba(184,151,83,.48)');stroke(g,tape,'rgba(127,102,62,.26)',.75,true);
      for(let i=0;i<70;i++){const x=-37+r()*71,y=-9+r()*18;stroke(g,[[x,y],[x+2+r()*4,y+.3]],'rgba(255,246,205,.29)',.6);}
      g.restore();
    });
  }
  const papers=[note(242,151,31,true),note(242,151,52,true)];
  const small=[note(173,88,85,false),note(173,88,98,false)];
  const boat=layer(336,284,g=>{
    g.scale(4,4);
    // The bow's waterline is the registration point on the original wave.
    g.translate(66,55);
    function paint(d,fill,width=1.3){
      const p=new Path2D(d);g.fillStyle=fill;g.fill(p);curve(g,d,ink,width);
    }
    curve(g,'M-29 -6 L-29 -44',ink,1.9);
    curve(g,'M-30 -42 L-52 -8 M-27 -40 L2 -8','#76674d',.85);
    paint('M-31 -40 Q-34 -24 -50 -14 Q-41 -14 -31 -10 Q-27 -25 -31 -40 Z','#f0deac');
    paint('M-26 -37 Q-19 -23 -6 -12 Q-16 -14 -26 -10 Q-23 -23 -26 -37 Z','#e4cd95');
    curve(g,'M-32 -33 Q-33 -22 -41 -16 M-24 -29 Q-21 -20 -16 -16','#b7a077',.8);
    paint('M-29 -45 Q-22 -48 -13 -43 Q-20 -44 -29 -40 Z','#af4327',.8);
    paint('M-54 -11 Q-27 -5 5 -9 Q0 -1 -8 2 Q-31 7 -46 1 Z','#9f7048',1.55);
    curve(g,'M-49 -6 Q-28 0 -2 -5','#e3bd83',1.4);
    curve(g,'M-45 -2 Q-28 3 -10 0','#725038',1);
  });
  const formPaper = note(490, 680, 31, true);
  return {parchment,island,compass,papers,small,boat,formPaper};
}
