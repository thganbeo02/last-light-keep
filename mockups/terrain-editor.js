import { SCALE, COLS, ROWS, encodeMask, decodeMask, findRoute, openGround, navigation } from '../src/engine/navigation.ts';
import { W, H, paintedPoint } from '../src/engine/map.ts';

export function terrainEditor(canvas, tileAt, changed, status) {
  const $ = id => document.getElementById(id);
  const enabled = () => $('mode').value === 'terrain';
  const undo = [], redo = [];
  let data, cells, mask, cursor, stroke, start, route;
  function refresh() {
    mask = navigation(data.blocked, data.pads);
    start = route = null;
    $('undo').disabled = !undo.length;
    $('redo').disabled = !redo.length;
  }
  function load(p) {
    data = p; cells = decodeMask(p.blocked);
    stroke = cursor = null;
    undo.length = redo.length = 0;
    refresh();
  }
  function commit() {
    data.blocked = encodeMask(cells);
    refresh(); changed();
    status('Terrain draft saved in this browser.');
  }
  function restore(from, to) {
    if (!from.length || stroke) return;
    to.push(cells); cells = from.pop(); commit();
  }
  $('undo').onclick = () => restore(undo, redo);
  $('redo').onclick = () => restore(redo, undo);
  document.addEventListener('keydown', e => {
    if (!enabled() || !(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z') return;
    e.preventDefault(); $(e.shiftKey ? 'redo' : 'undo').click();
  });
  function tool() { return document.querySelector('input[name=brush]:checked').value; }
  $('terrainTools').onchange = () => { start = route = null; };
  const radius = () => Number($('radius').value);
  $('radius').oninput = () => { $('size').textContent = radius() + ' tiles'; };
  function paint([x,z]) {
    const r = radius(), [a,b] = stroke;
    const steps = Math.max(1,Math.ceil(Math.hypot(x-a,z-b)*SCALE*2));
    for (let k=1; k<=steps; k++) {
      const u = a+(x-a)*k/steps, v = b+(z-b)*k/steps;
      for (let j=Math.max(0,Math.floor((v-r)*SCALE)); j<Math.min(ROWS,(v+r)*SCALE); j++)
        for (let i=Math.max(0,Math.floor((u-r)*SCALE)); i<Math.min(COLS,(u+r)*SCALE); i++)
          if (((i+.5)/SCALE-u)**2+((j+.5)/SCALE-v)**2 <= r*r) cells[j*COLS+i] = +(tool()==='block');
    }
    stroke = [x,z];
  }
  function test(p) {
    if (!openGround(mask,p)) return status('Blocked. Pick an open point inside the board.');
    if (!start || route) { start = p; route = null; return status('Choose a destination.'); }
    const points = findRoute(mask,start,p);
    if (!points) return status('No route. Try another destination.');
    route = [start,...points];
    status('Route found. Click to start another path.');
  }
  canvas.addEventListener('pointerdown', e => {
    if (!enabled() || e.button !== 0) return;
    cursor = tileAt(e);
    if (tool()==='route') return test(paintedPoint(...cursor));
    canvas.setPointerCapture(e.pointerId);
    undo.push(cells.slice()); if (undo.length>60) undo.shift();
    redo.length = 0; stroke = cursor; paint(cursor);
  });
  canvas.addEventListener('pointermove', e => {
    if (!enabled()) return;
    cursor = tileAt(e);
    if (stroke) paint(cursor);
  });
  canvas.addEventListener('pointerleave', () => { cursor = null; });
  canvas.addEventListener('lostpointercapture', () => { if (stroke) { stroke = null; commit(); } });
  // Use the plate's blue pixels as a starting point. Manual paint can refine banks and bridges.
  function detect(plate) {
    if (!plate.naturalWidth) return status('Wait for the painting to load.');
    const ref = document.createElement('canvas');
    ref.width = COLS; ref.height = ROWS;
    const c = ref.getContext('2d');
    c.drawImage(plate,-9*SCALE,-2*SCALE,64*SCALE,36*SCALE);
    const pixels = c.getImageData(0,0,COLS,ROWS).data;
    undo.push(cells.slice()); redo.length = 0;
    for (let i=0; i<cells.length; i++) {
      const r = pixels[i*4], g = pixels[i*4+1], b = pixels[i*4+2];
      if (b>r+30 && b>g+8 && g>r+15) cells[i]=1;
    }
    commit(); status('Blue water added. Check both banks and erase any false matches.');
  }
  function draw(ctx, px, scale) {
    ctx.save(); ctx.translate(...px(0,0)); ctx.scale(scale,scale);
    for (let i=0; i<cells.length; i++) {
      if (!cells[i] && (!mask[i] || stroke)) continue;
      ctx.fillStyle = cells[i] ? '#da203d88' : '#54328499';
      ctx.fillRect(i%COLS/SCALE, Math.floor(i/COLS)/SCALE, 1/SCALE+.01, 1/SCALE+.01);
    }
    if (start) {
      const pts = route || [start];
      ctx.beginPath();
      for (const p of pts) ctx.lineTo(p.x+W/2,p.z+H/2);
      ctx.lineJoin='round'; ctx.strokeStyle='#153429'; ctx.lineWidth=.33; ctx.stroke();
      ctx.strokeStyle='#abff95'; ctx.lineWidth=.16; ctx.stroke();
      for (const p of [start,pts.at(-1)]) {
        ctx.beginPath(); ctx.arc(p.x+W/2,p.z+H/2,.35,0,Math.PI*2);
        ctx.fillStyle='#abff95'; ctx.fill(); ctx.strokeStyle='#153429'; ctx.stroke();
      }
    }
    if (cursor && tool()!=='route') {
      ctx.beginPath(); ctx.arc(...cursor,radius(),0,Math.PI*2);
      ctx.fillStyle=tool()==='block'?'#ff303080':'#28e88099'; ctx.fill();
      ctx.lineWidth=2/scale; ctx.strokeStyle='white'; ctx.stroke();
    }
    ctx.restore();
  }
  return { load, enabled, draw, detect, refresh };
}
