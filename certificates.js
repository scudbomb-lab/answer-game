/* All keepsakes stay in IndexedDB on this browser. No network or account. */
'use strict';
window.AnswerCertificates = (() => {
  const limit = 10;
  const storeName = 'certificates';
  let connection;
  function open() {
    if (!connection) {
      connection = new Promise((resolve, reject) => {
        const request = indexedDB.open('answer-game-keepsakes-v1', 1);
        request.onupgradeneeded = () => request.result.createObjectStore(storeName, { keyPath: 'id', autoIncrement: true });
        request.onsuccess = () => {
          const db = request.result;
          db.onversionchange = () => { db.close(); connection = undefined; };
          resolve(db);
        };
        request.onerror = () => reject(request.error);
      }).catch((error) => { connection = undefined; throw error; });
    }
    return connection;
  }
  async function transaction(mode, operation) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const store = tx.objectStore(storeName);
      let result;
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(tx.error || new Error('Storage aborted'));
      operation(store, value => { result = value; });
    });
  }
  function all() {
    return transaction('readonly', (store, set) => {
      const req = store.getAll();
      req.onsuccess = () => set(req.result.reverse());
    });
  }
  function clear() { return transaction('readwrite', store => { store.clear(); }); }
  function remove(id) { return transaction('readwrite', store => { store.delete(id); }); }
  function arrange(ctx, value, width) {
    const lines = [];
    let active = '';
    for (const word of value.split(/\s+/u)) {
      if (active && ctx.measureText(active + ' ' + word).width <= width) {
        active += ' ' + word;
      } else {
        if (active) lines.push(active);
        active = '';
        for (const character of word) {
          if (active && ctx.measureText(active + character).width > width) {
            lines.push(active);
            active = '';
          }
          active += character;
        }
      }
    }
    if (active) lines.push(active);
    return lines;
  }
  function certificate(name, question, dateLabel) {
    const canvas = document.createElement('canvas');
    canvas.width = 1440; canvas.height = 1000;
    const ctx = canvas.getContext('2d');
    // Keep decorative ink out of the text area so a phone-sized image still reads.
    const pink = '#f0a9c2', plum = '#592f61', berry = '#8e3e6f', lilac = '#c5a7df';
    const wash = ctx.createLinearGradient(90,30,1350,970);
    wash.addColorStop(0,'#f9dce9'); wash.addColorStop(.53,'#ffedf1'); wash.addColorStop(1,'#e8d9f9');
    ctx.fillStyle=wash; ctx.fillRect(0,0,1440,1000);
    function box(x,y,w,h,r,fill,stroke,t=2) {
      ctx.beginPath(); ctx.roundRect(x,y,w,h,r);
      if (fill) { ctx.fillStyle=fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle=stroke; ctx.lineWidth=t; ctx.stroke(); }
    }
    box(37,37,1366,926,48,'#fffafd','#c881a9',3);
    box(55,55,1330,890,36,null,'#efd1ea',2);
    function text(value,x,y,font,color=plum) {
      ctx.font=font;ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(value,x,y);
    }
    function block(value,center,width,maxLines,start,min,color) {
      let size=start, lines;
      do {
        ctx.font='bold '+size+'px Georgia, serif';
        lines=arrange(ctx,value,width);
        if (lines.length<=maxLines || size===min) break;
        size=Math.max(min,size-2);
      } while(true);
      const step=size*1.12, y=center-(lines.length-1)*step/2+size*.29;
      lines.forEach((row,i)=>text(row,720,y+i*step,'bold '+size+'px Georgia, serif',color));
    }
    function heart(x,y,r,color,rotation=0) {
      ctx.save();ctx.translate(x,y);ctx.rotate(rotation);
      ctx.beginPath();ctx.moveTo(0,r*.86);
      ctx.bezierCurveTo(-r*.42,r*.53,-r,-r*.02,-r,-r*.45);
      ctx.bezierCurveTo(-r,-r*1.08,-r*.26,-r*1.16,0,-r*.61);
      ctx.bezierCurveTo(r*.26,-r*1.16,r,-r*1.08,r,-r*.45);
      ctx.bezierCurveTo(r,-r*.02,r*.42,r*.53,0,r*.86);ctx.closePath();
      ctx.fillStyle=color;ctx.fill();ctx.restore();
    }
    function star(x,y,r,color) {
      ctx.beginPath();ctx.moveTo(x,y-r);ctx.quadraticCurveTo(x+r*.17,y-r*.17,x+r,y);
      ctx.quadraticCurveTo(x+r*.17,y+r*.17,x,y+r);ctx.quadraticCurveTo(x-r*.17,y+r*.17,x-r,y);
      ctx.quadraticCurveTo(x-r*.17,y-r*.17,x,y-r);ctx.fillStyle=color;ctx.fill();
    }
    function bow(x,y,scale) {
      ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.lineJoin='round';
      ctx.strokeStyle='#c06b99';ctx.lineWidth=2;ctx.fillStyle='#f3a8c5';
      for (const side of [-1,1]) {
        ctx.save();ctx.scale(side,1);
        ctx.beginPath();ctx.moveTo(2,3);ctx.quadraticCurveTo(18,11,35,33);
        ctx.lineTo(47,26);ctx.lineTo(40,50);ctx.lineTo(19,48);ctx.quadraticCurveTo(17,23,2,12);ctx.closePath();ctx.fill();ctx.stroke();
        ctx.fillStyle='#fac3da';ctx.beginPath();ctx.moveTo(6,0);
        ctx.bezierCurveTo(30,-13,54,-43,62,-19);ctx.bezierCurveTo(72,17,50,29,9,11);
        ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
      }
      box(-11,-9,22,23,7,'#f6a7c8','#c06b99',2);ctx.restore();
    }
    function bunnyStamp(x,y) {
      ctx.save();ctx.translate(x,y);ctx.rotate(.13);
      ctx.beginPath();ctx.arc(0,0,66,0,Math.PI*2);ctx.fillStyle='#f6e8fb';ctx.fill();
      ctx.strokeStyle='#b17ab9';ctx.lineWidth=3;ctx.setLineDash([5,6]);ctx.stroke();ctx.setLineDash([]);
      ctx.strokeStyle='#7e477c';ctx.lineWidth=3.5;ctx.lineJoin='round';ctx.lineCap='round';
      ctx.fillStyle='#f8cde0';
      ctx.beginPath();ctx.moveTo(-21,-12);ctx.bezierCurveTo(-34,-37,-29,-59,-21,-56);
      ctx.bezierCurveTo(-14,-54,-8,-37,-7,-19);ctx.moveTo(4,-19);ctx.bezierCurveTo(3,-38,10,-59,19,-56);
      ctx.bezierCurveTo(28,-53,23,-29,20,-14);ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.ellipse(0,6,37,28,0,0,Math.PI*2);ctx.fillStyle='#fff8f6';ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(-11,1);ctx.lineTo(-11,4);ctx.moveTo(12,1);ctx.lineTo(12,4);
      ctx.moveTo(-3,14);ctx.quadraticCurveTo(0,11,3,14);ctx.stroke();
      for(const x of [-19,20]) {ctx.beginPath();ctx.ellipse(x,10,4,2.5,0,0,Math.PI*2);ctx.fillStyle=pink;ctx.fill();}
      heart(29,24,7,'#e791bb',.28);ctx.restore();
    }
    bow(720,97,1.00);
    for (const [x,y,r,rotation,color] of [[128,151,18,-.22,pink],[173,185,9,.15,lilac],[1314,149,18,.22,lilac],
      [1269,178,10,-.2,pink],[172,286,16,-.22,pink],[179,319,8,.2,lilac],
      [106,875,15,-.21,lilac],[1328,876,17,.21,pink]]) heart(x,y,r,color,rotation);
    for(const [x,y,r,c] of [[233,239,18,lilac],[205,286,11,'#dbac66'],[1162,214,13,'#dbac66'],
      [1308,303,17,pink],[155,908,10,'#dbac66'],[1282,904,10,lilac]]) star(x,y,r,c);
    bunnyStamp(1223,267);
    text('T H E   Y E S   C L U B',720,185,'bold 26px sans-serif',berry);
    text('Certificate of',720,265,'italic 70px Georgia, serif');
    text('YES!',720,365,'bold 126px Georgia, serif',berry);
    heart(512,329,8,pink,-.28);heart(929,327,8,lilac,.27);
    text('A LITTLE KEEPSAKE FOR',720,414,'bold 25px sans-serif',berry);
    block(name,489,1130,2,76,28,plum);
    text('said YES enthusiastically and happily',720,582,'bold 40px sans-serif',plum);
    text('to the question:',720,626,'33px sans-serif','#644f74');
    box(125,649,1190,182,29,'#fbedf6','#e7c9e6',2);
    block('“'+question+'”',737,1080,4,50,25,plum);
    heart(509,883,10,pink,-.15);heart(931,883,10,lilac,.15);
    text(dateLabel,720,894,'bold 33px Georgia, serif',berry);
    text('JUST FOR GIGGLES  ·  ANSWER GAME',720,929,'bold 20px sans-serif','#644f74');
    return new Promise((resolve,reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG unavailable')), 'image/png'));
  }
  async function save(name, question) {
    // Capture the click-time instant and local date before an asynchronous storage/paint delay.
    const createdAt = Date.now();
    const dateLabel = new Date(createdAt).toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' });
    if ((await all()).length >= limit) return null;
    const png = await certificate(name, question, dateLabel);
    const record = { name, question, png, createdAt, dateLabel };
    // Read/write transaction serializes the count and insertion across tabs.
    return transaction('readwrite', (store, set) => {
      const count = store.count();
      count.onsuccess = () => {
        if (count.result >= limit) { set(null); return; }
        const add = store.add(record);
        add.onsuccess = () => set({ ...record, id: add.result });
      };
    });
  }
  function download(cert) {
    const url = URL.createObjectURL(cert.png);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'answer-game-yes-' + cert.id + '.png';
    document.body.append(anchor); anchor.click(); anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  return { limit, all, clear, remove, save, download };
})();
