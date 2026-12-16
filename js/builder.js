(() => {
  const canvas = document.querySelector("#island");
  const ctx = canvas.getContext("2d");
  const nx = 18, ny = 14, tw = 36, th = 19;
  const terrainColors = {grass:["#80bc7a","#609b68","#4e845f"],sand:["#e6ce97","#d0b77f","#bda26c"],stone:["#a5b1aa","#86958e","#75837d"],water:["#79c1c5","#5eaab6","#4a929f"]};
  let board = [], selected = {kind:"terrain",value:"grass"}, night = false, zoom = .8, camera = {x:0,y:0}, cursor = {x:8,y:6};
  let history = [], future = [], dpr = 1, pointer = null, toastTimer;
  const toast = message => {
    const node = document.querySelector("#toast"); node.textContent = message; node.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => node.classList.remove("show"), 1800);
    document.querySelector("#status").textContent = message;
  };
  const freshCell = terrain => ({terrain, object:null});
  const clone = value => JSON.parse(JSON.stringify(value));
  function remember() { history.push(clone(board)); if(history.length > 40) history.shift(); future = []; refreshHistory(); }
  function refreshHistory() { document.querySelector("#undo").disabled = !history.length; document.querySelector("#redo").disabled = !future.length; }
  function hashSeed(text) { let h=2166136261; for(const c of text) {h^=c.charCodeAt(0); h=Math.imul(h,16777619);} return h>>>0; }
  function randomFrom(seed) { let a=seed||1; return () => {a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296;}; }
  function generate(seedText) {
    remember(); const random=randomFrom(hashSeed(seedText)); const cx=(nx-1)/2,cy=(ny-1)/2;
    board=Array.from({length:ny},(_,y)=>Array.from({length:nx},(_,x)=>{
      const d=Math.sqrt(((x-cx)/(nx*.48))**2+((y-cy)/(ny*.49))**2);
      if(d>.88+(random()-.5)*.09) return freshCell("water");
      if(d>.72) return freshCell("sand");
      if(random()<.055) return freshCell("stone");
      const cell=freshCell("grass");
      if(d<.58&&random()<.1) cell.object=random()<.72?"tree":"flower";
      if(d<.27&&random()<.025) cell.object="house";
      return cell;
    }));
    camera={x:0,y:0}; draw(); toast(`Island grown from “${seedText}”.`);
  }
  function resize() {
    const rect=canvas.getBoundingClientRect(); if(!rect.width||!rect.height)return;
    dpr=Math.min(window.devicePixelRatio||1,2); canvas.width=Math.round(rect.width*dpr); canvas.height=Math.round(rect.height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0); draw();
  }
  function origin(width,height) {
    const midX=((nx-1)-(ny-1))*tw/2, midY=((nx-1)+(ny-1))*th/2;
    return {x:width/2-midX*zoom+camera.x,y:height/2-midY*zoom+camera.y};
  }
  function iso(x,y) { return {x:(x-y)*tw/2,y:(x+y)*th/2}; }
  function polygon(points,fill,stroke) {
    ctx.beginPath(); ctx.moveTo(points[0].x,points[0].y); for(let i=1;i<points.length;i++)ctx.lineTo(points[i].x,points[i].y); ctx.closePath();
    ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.7;ctx.stroke();}
  }
  function drawCell(x,y,cell,o) {
    const p=iso(x,y), sx=o.x+p.x*zoom, sy=o.y+p.y*zoom, w=tw*zoom,h=th*zoom;
    const colors=terrainColors[cell.terrain]||terrainColors.grass;
    const top=[{x:sx,y:sy},{x:sx+w/2,y:sy+h/2},{x:sx,y:sy+h},{x:sx-w/2,y:sy+h/2}];
    if(cell.terrain==="water"){
      polygon(top,night?"#416f82":colors[0],"#ffffff20");
      ctx.strokeStyle=night?"#9acbd0":"#d2f3e5";ctx.globalAlpha=.4;ctx.lineWidth=Math.max(.6,zoom);
      ctx.beginPath();ctx.moveTo(sx-w*.2,sy+h*.52);ctx.lineTo(sx-w*.02,sy+h*.65);ctx.stroke();ctx.globalAlpha=1;
    }else{
      polygon([{x:sx-w/2,y:sy+h/2},{x:sx,y:sy+h},{x:sx,y:sy+h+5*zoom},{x:sx-w/2,y:sy+h/2+5*zoom}],colors[1]);
      polygon([{x:sx,y:sy+h},{x:sx+w/2,y:sy+h/2},{x:sx+w/2,y:sy+h/2+5*zoom},{x:sx,y:sy+h+5*zoom}],colors[2]);
      polygon(top,night?shade(colors[0],.48):colors[0],"#ffffff2e");
      if(cell.terrain==="grass"&&zoom>.48&&((x*7+y*13)%5===0)){
        ctx.fillStyle=night?"#8eaa78":"#a8cd83";ctx.fillRect(sx-2*zoom,sy+h*.48,1.8*zoom,1.8*zoom);
      }
      if(cell.terrain==="stone"&&zoom>.5){ctx.fillStyle="#d7ddd4";ctx.fillRect(sx-5*zoom,sy+h*.42,3*zoom,2*zoom);}
    }
    if(cell.object) drawObject(cell.object,sx,sy+h*.42,zoom,night);
  }
  function shade(hex,factor){const n=parseInt(hex.slice(1),16),r=Math.max(0,Math.floor((n>>16)*factor)),g=Math.max(0,Math.floor(((n>>8)&255)*factor)),b=Math.max(0,Math.floor((n&255)*factor));return `rgb(${r},${g},${b})`;}
  function drawObject(kind,x,y,z,isNight){
    ctx.save();ctx.translate(x,y);ctx.scale(z,z);ctx.lineJoin="round";
    if(kind==="tree"){
      ctx.fillStyle="#70513e";ctx.fillRect(-2,1,4,14);
      ctx.fillStyle=isNight?"#385d4e":"#478a58";
      ctx.beginPath();ctx.moveTo(0,-29);ctx.lineTo(-12,-11);ctx.lineTo(-7,-12);ctx.lineTo(-16,-1);ctx.lineTo(-7,-3);ctx.lineTo(-11,5);ctx.lineTo(11,5);ctx.lineTo(7,-3);ctx.lineTo(16,-1);ctx.lineTo(7,-12);ctx.lineTo(12,-11);ctx.closePath();ctx.fill();
      ctx.fillStyle="#91c879";ctx.fillRect(-2,-24,3,3);
    }else if(kind==="house"){
      ctx.fillStyle="#c27e61";ctx.fillRect(-12,-13,24,16);
      polygon([{x:-15,y:-13},{x:0,y:-25},{x:15,y:-13}],isNight?"#854e58":"#a85e54");
      ctx.fillStyle="#f3d9a1";ctx.fillRect(-8,-9,5,5);ctx.fillRect(4,-9,5,5);
      ctx.fillStyle="#694c42";ctx.fillRect(-2,-5,5,8);
    }else if(kind==="flower"){
      ctx.fillStyle="#4a8156";ctx.fillRect(-1,-6,2,9);
      ctx.fillStyle="#edb7b2";for(let a=0;a<5;a++){const r=a*Math.PI*2/5;ctx.beginPath();ctx.arc(Math.cos(r)*3,-8+Math.sin(r)*3,2.4,0,Math.PI*2);ctx.fill();}
      ctx.fillStyle="#f2d578";ctx.beginPath();ctx.arc(0,-8,2,0,Math.PI*2);ctx.fill();
    }else if(kind==="path"){
      polygon([{x:0,y:-6},{x:11,y:0},{x:0,y:6},{x:-11,y:0}],isNight?"#b8a986":"#d4bd8e","#aa9874");
      ctx.strokeStyle=isNight?"#d4c7a6":"#eee0b9";ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(-5,-1);ctx.lineTo(0,2);ctx.lineTo(5,-1);ctx.stroke();
    }else if(kind==="bridge"){
      polygon([{x:-14,y:-3},{x:0,y:4},{x:14,y:-3},{x:0,y:-10}],isNight?"#765d4b":"#aa805a","#654d3e");
      ctx.strokeStyle="#d6b98e";ctx.lineWidth=1;
      for(let i=-8;i<=8;i+=5){ctx.beginPath();ctx.moveTo(i,-3-i*.25);ctx.lineTo(i,1-i*.25);ctx.stroke();}
      ctx.strokeStyle="#59483c";ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-12,-4);ctx.lineTo(0,3);ctx.lineTo(12,-4);ctx.moveTo(-12,-7);ctx.lineTo(0,0);ctx.lineTo(12,-7);ctx.stroke();
    }else if(kind==="lamp"){
      ctx.fillStyle="#685849";ctx.fillRect(-1, -8, 2,12);ctx.fillRect(-4,-9,8,2);
      ctx.fillStyle=isNight?"#ffdb85":"#fff0bd";ctx.beginPath();ctx.arc(0,-12,4,0,Math.PI*2);ctx.fill();
      if(isNight){ctx.fillStyle="#ffe5a225";ctx.beginPath();ctx.arc(0,-12,10,0,Math.PI*2);ctx.fill();}
    }
    ctx.restore();
  }
  function draw(){
    if(!canvas.width)return;
    const width=canvas.clientWidth,height=canvas.clientHeight;ctx.clearRect(0,0,width,height);
    const o=origin(width,height);
    for(let sum=0;sum<nx+ny-1;sum++)for(let x=0;x<nx;x++){const y=sum-x;if(y>=0&&y<ny)drawCell(x,y,board[y][x],o);}
    if(document.activeElement===canvas){
      const p=iso(cursor.x,cursor.y),sx=o.x+p.x*zoom,sy=o.y+p.y*zoom,w=tw*zoom,h=th*zoom;
      ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx+w/2,sy+h/2);ctx.lineTo(sx,sy+h);ctx.lineTo(sx-w/2,sy+h/2);ctx.closePath();
      ctx.strokeStyle="#fff";ctx.lineWidth=2;ctx.stroke();
    }
    if(night){
      for(let i=0;i<34;i++){const x=((i*137+41)%Math.max(1,width)),y=((i*83+21)%Math.max(1,height));ctx.fillStyle=i%3?"#dce3a880":"#fff2bbbd";ctx.fillRect(x,y,1.6,1.6);}
    }
  }
  function cellAt(clientX,clientY){
    const rect=canvas.getBoundingClientRect(),o=origin(rect.width,rect.height);
    const px=(clientX-rect.left-o.x)/zoom,py=(clientY-rect.top-o.y)/zoom;
    const gx=px/tw+py/th,gy=py/th-px/tw;
    const x=Math.round(gx),y=Math.round(gy);
    return x>=0&&x<nx&&y>=0&&y<ny?{x,y}:null;
  }
  function setTool(button){
    document.querySelectorAll(".tool").forEach(item=>{const on=item===button;item.classList.toggle("selected",on);item.setAttribute("aria-pressed",on);});
    selected={kind:button.dataset.kind,value:button.dataset.value};
    toast(selected.kind==="erase"?"Tap a tile to clear it.":`Selected ${selected.value}.`);
  }
  document.querySelectorAll(".tool").forEach(button=>button.addEventListener("click",()=>setTool(button)));
  canvas.addEventListener("pointerdown",e=>{canvas.focus({preventScroll:true});const cell=cellAt(e.clientX,e.clientY);if(cell)cursor=cell;pointer={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false,id:e.pointerId};canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener("pointermove",e=>{if(!pointer||pointer.id!==e.pointerId)return;const dx=e.clientX-pointer.lastX,dy=e.clientY-pointer.lastY;if(Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>4)pointer.moved=true;if(pointer.moved){camera.x+=dx;camera.y+=dy;draw();}pointer.lastX=e.clientX;pointer.lastY=e.clientY;});
  function placeAt(x,y){
    const target=board[y][x];
    if(selected.kind==="object"&&target.terrain==="water"&&selected.value!=="bridge"){toast("Choose a shore tile for that.");return;}
    remember();
    if(selected.kind==="terrain")target.terrain=selected.value;
    else if(selected.kind==="object")target.object=selected.value;
    else {target.terrain="water";target.object=null;}
    draw();
  }
  canvas.addEventListener("pointerup",e=>{if(!pointer||pointer.id!==e.pointerId)return;const wasMoved=pointer.moved;pointer=null;if(!wasMoved){const cell=cellAt(e.clientX,e.clientY);if(!cell)return;cursor=cell;placeAt(cell.x,cell.y);}});
  canvas.addEventListener("pointercancel",()=>{pointer=null;});
  canvas.addEventListener("keydown",e=>{
    const moves={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
    if(moves[e.key]){e.preventDefault();cursor.x=Math.max(0,Math.min(nx-1,cursor.x+moves[e.key][0]));cursor.y=Math.max(0,Math.min(ny-1,cursor.y+moves[e.key][1]));draw();document.querySelector("#status").textContent=`Board cursor: column ${cursor.x+1}, row ${cursor.y+1}.`;return;}
    if(e.key==="Enter"||e.key===" "){e.preventDefault();placeAt(cursor.x,cursor.y);}
  });
  canvas.addEventListener("focus",draw);canvas.addEventListener("blur",draw);
  canvas.addEventListener("wheel",e=>{e.preventDefault();zoom=Math.max(.42,Math.min(1.45,zoom*(e.deltaY<0?1.08:.92)));updateZoom();draw();},{passive:false});
  function updateZoom(){document.querySelector("#zoom-readout").textContent=`${Math.round(zoom*100)}%`;}
  document.querySelector("#zoom-in").addEventListener("click",()=>{zoom=Math.min(1.45,zoom*1.12);updateZoom();draw();});
  document.querySelector("#zoom-out").addEventListener("click",()=>{zoom=Math.max(.42,zoom/1.12);updateZoom();draw();});
  document.querySelector("#center-board").addEventListener("click",()=>{camera={x:0,y:0};zoom=.8;updateZoom();draw();});
  document.querySelector("#lighting").addEventListener("click",e=>{night=!night;e.currentTarget.setAttribute("aria-pressed",night);e.currentTarget.textContent=night?"☾ NIGHT":"☼ DAY";document.querySelector(".canvas-wrap").classList.toggle("night",night);draw();});
  document.querySelector("#generate").addEventListener("click",()=>generate(document.querySelector("#seed-input").value.trim()||"little-island"));
  document.querySelector("#undo").addEventListener("click",()=>{if(!history.length)return;future.push(clone(board));board=history.pop();refreshHistory();draw();toast("One little change undone.");});
  document.querySelector("#redo").addEventListener("click",()=>{if(!future.length)return;history.push(clone(board));board=future.pop();refreshHistory();draw();toast("Change brought back.");});
  document.querySelector("#save").addEventListener("click",()=>{try{localStorage.setItem("pocketworld-island",JSON.stringify({board,seed:document.querySelector("#seed-input").value}));toast("Island saved on this device.");}catch{toast("This browser could not save the island.");}});
  document.querySelector("#load").addEventListener("click",()=>{try{
    const saved=JSON.parse(localStorage.getItem("pocketworld-island")||"null");
    const terrains=Object.keys(terrainColors),objects=["tree","house","flower","lamp","path","bridge"];
    const valid=saved&&Array.isArray(saved.board)&&saved.board.length===ny&&saved.board.every(row=>Array.isArray(row)&&row.length===nx&&row.every(cell=>cell&&terrains.includes(cell.terrain)&&(cell.object===null||objects.includes(cell.object))));
    if(!valid)throw Error();
    remember();board=clone(saved.board);document.querySelector("#seed-input").value=typeof saved.seed==="string"?saved.seed:"";draw();toast("Saved island loaded.");
  }catch{toast("No saved island was found here.");}});
  document.querySelector("#export").addEventListener("click",()=>{const link=document.createElement("a");link.download="pocketworld-island.png";link.href=canvas.toDataURL("image/png");link.click();toast("Island PNG exported.");});
  board=Array.from({length:ny},()=>Array.from({length:nx},()=>freshCell("water")));
  generate(document.querySelector("#seed-input").value);history=[];refreshHistory();
  if("ResizeObserver" in window)new ResizeObserver(resize).observe(canvas.parentElement);else window.addEventListener("resize",resize);
  resize();
})();
