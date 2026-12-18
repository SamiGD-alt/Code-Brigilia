const $ = id => document.getElementById(id);
function build(text, size, ecl, fg, bg){
  const qr = qrcode(0, ecl);
  qr.addData(text, 'Byte');
  qr.make();
  const n = qr.getModuleCount(), margin = 4;
  const cell = Math.max(1, Math.floor(size / (n + margin * 2)));
  const px = cell * (n + margin * 2);
  const c = document.createElement('canvas');
  c.width = c.height = px;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, px, px);
  g.fillStyle = fg;
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++)
    if (qr.isDark(r, k)) g.fillRect((k + margin) * cell, (r + margin) * cell, cell, cell);
  return c.toDataURL('image/png');
}
function renumber(){
  [...$('list').children].forEach((e, i) => e.querySelector('.num').textContent = i + 1);
}
function addEntry(value, focus){
  const e = document.createElement('div'); e.className = 'entry';
  const num = document.createElement('div'); num.className = 'num';
  const ta = document.createElement('textarea');
  ta.placeholder = 'Texte ou lien. « Entrée » = nouvelle ligne dans ce QR';
  ta.value = value || '';
  ta.addEventListener('input', render);
  const qw = document.createElement('div'); qw.className = 'qwrap';
  const ql = document.createElement('label'); ql.textContent = 'Qté';
  const q = document.createElement('input'); q.type = 'number'; q.className = 'qty'; q.min = 1; q.max = 100; q.value = 1;
  q.title = 'Nombre d’étiquettes'; q.setAttribute('aria-label', 'Nombre d’étiquettes');
  q.addEventListener('input', render);
  qw.append(ql, q);
  const del = document.createElement('button');
  del.type = 'button'; del.className = 'icon del'; del.title = 'Supprimer ce QR code';
  del.setAttribute('aria-label', 'Supprimer ce QR code'); del.textContent = '✕';
  del.onclick = () => {
    e.remove();
    if (!$('list').children.length) addEntry('');
    renumber(); render();
  };
  e.append(num, ta, qw, del);
  $('list').appendChild(e);
  renumber();
  if (focus) ta.focus();
}
function render(){
  const out = $('out'), msg = $('msg');
  out.innerHTML = ''; msg.textContent = '';
  out.style.setProperty('--cols', $('cols').value);
  out.dataset.cap = $('cap').checked;
  out.dataset.layout = $('lay').value;
  out.style.setProperty('--lw', Math.min(200, Math.max(20, parseFloat($('lw').value) || 100)) + 'mm');
  out.style.setProperty('--lh', Math.min(200, Math.max(15, parseFloat($('lh').value) || 30)) + 'mm');
  out.style.setProperty('--cs', $('cs').value + 'pt');
  out.style.setProperty('--csp', $('cs').value + 'pt');
  out.style.setProperty('--f1', $('f1').value);
  out.style.setProperty('--cw', $('bold').checked ? '700' : '400');
  if (tcSet) out.style.setProperty('--cc', $('tc').value); else out.style.removeProperty('--cc');
  const size = Math.min(1000, Math.max(100, parseInt($('size').value) || 300));
  const items = [...$('list').children]
    .map(e => ({t: e.querySelector('textarea').value.replace(/\r/g, '').trim(), n: Math.min(100, Math.max(1, parseInt(e.querySelector('.qty').value) || 1))}))
    .filter(x => x.t).flatMap(x => Array(x.n).fill(x.t)).slice(0, 300);
  let failed = 0;
  items.forEach(t => {
    try {
      const url = build(t, size, $('ecl').value, $('fg').value, $('bg').value);
      const d = document.createElement('div'); d.className = 'item';
      const im = document.createElement('img'); im.src = url; im.alt = 'QR code : ' + t;
      const cap = document.createElement('div'); cap.className = 'cap';
      t.split('\n').forEach(l => {
        const ln = document.createElement('div'); ln.className = 'line';
        l.split(/\s{2,}|\t/).filter(Boolean).forEach(s => {
          const sp = document.createElement('span'); sp.className = 'seg';
          const m = s.match(/^([^:]{1,30}?)\s*:(?:\s+(.*))?$/);
          if (m) { const b = document.createElement('b'); b.textContent = m[1] + ' :'; const v = document.createElement('span'); v.className = 'v'; v.textContent = ' ' + (m[2] || ''); sp.append(b, v); }
          else sp.textContent = s;
          ln.appendChild(sp);
        });
        cap.appendChild(ln);
      });
      const b = document.createElement('button'); b.type = 'button'; b.className = 'noprint'; b.textContent = 'Copier l’image';
      b.onclick = async () => {
        try {
          const blob = await (await fetch(url)).blob();
          await navigator.clipboard.write([new ClipboardItem({'image/png': blob})]);
          b.textContent = 'Copié ✓';
        } catch (e) { b.textContent = 'Utilisez le clic droit'; }
        setTimeout(() => b.textContent = 'Copier l’image', 2000);
      };
      d.append(im, cap, b); out.appendChild(d);
    } catch (e) { failed++; }
  });
  if (failed) msg.textContent = failed + ' texte(s) trop long(s) pour un QR code. Essayez la correction d’erreur « Faible ».';
}
let tcSet = false;
$('tc').addEventListener('input', () => { tcSet = true; });
['size','ecl','fg','bg','cols','cap','cs','bold','tc','lay','lw','lh','f1'].forEach(id => $(id).addEventListener('input', render));
$('add').onclick = () => addEntry('', true);
$('prt').onclick = () => window.print();
if (typeof qrcode === 'undefined') $('msg').textContent = 'La bibliothèque QR n’a pas pu se charger.';
else { addEntry('TAV : 70\nNom Sur Table : J12\nConnecteur : 282762-1\nCable : DE534194\nCable : DE534196-2\nCable : DE534198-1\nCable : DE534223'); render(); }
