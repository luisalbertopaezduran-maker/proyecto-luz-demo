/* Proyecto Luz · demo v0.1 — todo corre en el navegador, sin backend. Datos ficticios. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const cop = n => (n < 0 ? '−' : '') + '$' + Math.round(Math.abs(n)).toLocaleString('es-CO');
const copM = n => (n < 0 ? '−' : '') + '$' + (Math.abs(n) / 1e6).toLocaleString('es-CO', { maximumFractionDigits: 1 }) + ' M';
const pct = (n, d = 1) => (n * 100).toLocaleString('es-CO', { maximumFractionDigits: d }) + ' %';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

/* ---------- datos de ejemplo por empresa (tenant) ---------- */
const TENANTS = {
  t1: { nombre: 'Panadería La Espiga S.A.S.', nit: '901987654', base: 62e6, meta: 70e6, mb: .46, mo: .14, fijos: 18.5e6, caja: 41e6, estacional: [.86, .88, .95, .97, 1, .98, 1.02, 1.03, 1.0, 1.05, 1.1, 1.32] },
  t2: { nombre: 'Taller Mecánico Rueda Libre', nit: '900555321', base: 38e6, meta: 40e6, mb: .52, mo: .09, fijos: 14.2e6, caja: 12e6, estacional: [.9, .95, 1.02, 1.04, 1.06, 1.0, .96, 1.05, 1.08, 1.02, .98, 1.1] }
};
const facturas = { t1: [], t2: [] };
let tenant = 't1';

/* ---------- navegación ---------- */
function show(view) {
  $$('.view').forEach(v => v.classList.toggle('active', v.id === view));
  $$('.tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.view === view));
  history.replaceState(null, '', '#' + view);
  window.scrollTo(0, 0);
  if (view === 'viabilidad') renderB();
  if (view === 'tablero') renderC();
}
$$('.tabs button').forEach(b => b.onclick = () => show(b.dataset.view));
$$('[data-goto]').forEach(b => b.onclick = () => show(b.dataset.goto));
$$('.subtabs button').forEach(b => b.onclick = () => {
  $$('.subtabs button').forEach(x => x.setAttribute('aria-selected', x === b));
  $$('.subview').forEach(s => s.classList.toggle('active', s.id === b.dataset.sub));
  renderC();
});
$('#tenant').onchange = e => { tenant = e.target.value; renderTabla(); renderC(); };
$('#rol').onchange = aplicarRol;
function aplicarRol() {
  const viewer = $('#rol').value === 'Client_Viewer';
  $('#file').disabled = viewer;
  $('#drop').style.opacity = viewer ? .5 : 1;
  $('#drop strong').textContent = viewer ? 'El rol Client_Viewer solo puede consultar' : 'Arrastra aquí una factura';
  $('#btnErp').disabled = viewer;
}

/* ---------- tooltip ---------- */
const tip = $('#tooltip');
function showTip(e, html) { tip.innerHTML = html; tip.hidden = false; moveTip(e); }
function moveTip(e) {
  const w = tip.offsetWidth, x = e.clientX + 14 + w > innerWidth ? e.clientX - w - 14 : e.clientX + 14;
  tip.style.left = x + 'px'; tip.style.top = (e.clientY + 14) + 'px';
}
const hideTip = () => tip.hidden = true;

/* ---------- gráfica de líneas/barras en SVG ---------- */
const cssVar = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
function niceTicks(min, max, n = 5) {
  if (min === max) max = min + 1;
  const raw = (max - min) / n, mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw);
  const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step, t = [];
  for (let v = lo; v <= hi + step / 2; v += step) t.push(+v.toFixed(6));
  return t;
}
/* series: [{name, color, values, type:'line'|'bar'|'dash', label?}] */
function chart(el, labels, series, { fmt = copM, height = 280, endLabels = false } = {}) {
  const W = Math.max(el.clientWidth, 320), H = height, m = { t: 14, r: endLabels ? 96 : 16, b: 28, l: 64 };
  const all = series.flatMap(s => s.values).filter(Number.isFinite);
  const hasBar = series.some(s => s.type === 'bar');
  const ticks = niceTicks(Math.min(0, ...all), Math.max(0, ...all));
  const y0 = ticks[0], y1 = ticks[ticks.length - 1];
  const iw = W - m.l - m.r, ih = H - m.t - m.b, n = labels.length;
  const bw = iw / n;
  const X = i => m.l + (hasBar ? bw * (i + .5) : (n === 1 ? iw / 2 : iw * i / (n - 1)));
  const Y = v => m.t + ih * (1 - (v - y0) / (y1 - y0));
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(series.map(x => x.name).join(', '))}">`;
  ticks.forEach(t => {
    s += `<line class="${t === 0 ? 'zero' : 'gridl'}" x1="${m.l}" x2="${W - m.r}" y1="${Y(t)}" y2="${Y(t)}"/>`;
    s += `<text class="axis" x="${m.l - 8}" y="${Y(t) + 4}" text-anchor="end">${fmt(t)}</text>`;
  });
  const every = Math.ceil(n / Math.floor(iw / 48));
  labels.forEach((l, i) => { if (i % every === 0) s += `<text class="axis" x="${X(i)}" y="${H - 8}" text-anchor="middle">${esc(l)}</text>`; });
  series.forEach(se => {
    if (se.type === 'bar') {
      const w = Math.min(36, bw - 4);
      se.values.forEach((v, i) => {
        const top = Y(Math.max(v, 0)), h = Math.abs(Y(v) - Y(0));
        s += `<path fill="${se.color}" d="${roundedBar(X(i) - w / 2, top, w, h, v >= 0)}"/>`;
      });
    } else {
      const d = se.values.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join('');
      s += `<path d="${d}" fill="none" stroke="${se.color}" stroke-width="2" ${se.type === 'dash' ? 'stroke-dasharray="6 4"' : ''} stroke-linejoin="round" stroke-linecap="round"/>`;
    }
    if (endLabels && se.type !== 'bar') {
      const v = se.values[n - 1];
      s += `<text class="lbl" x="${X(n - 1) + 8}" y="${Y(v) + 4}">${esc(se.label || se.name)}</text>`;
    }
  });
  s += `<line class="xhair" y1="${m.t}" y2="${m.t + ih}" x1="-10" x2="-10" visibility="hidden"/><g class="dots"></g>`;
  labels.forEach((_, i) => s += `<rect class="hit" data-i="${i}" x="${X(i) - bw / 2}" y="${m.t}" width="${bw}" height="${ih}"/>`);
  s += '</svg>';
  el.innerHTML = s;
  const svg = el.firstChild, xh = $('.xhair', svg), dots = $('.dots', svg);
  $$('.hit', svg).forEach(r => {
    r.onmouseenter = r.onmousemove = e => {
      const i = +r.dataset.i;
      xh.setAttribute('x1', X(i)); xh.setAttribute('x2', X(i)); xh.setAttribute('visibility', 'visible');
      dots.innerHTML = series.filter(se => se.type !== 'bar').map(se => `<circle cx="${X(i)}" cy="${Y(se.values[i])}" r="4.5" fill="${se.color}" stroke="${cssVar('--surface')}" stroke-width="2"/>`).join('');
      showTip(e, `<b>${esc(labels[i])}</b>` + series.map(se => `<div class="r"><span>${esc(se.name)}</span><strong>${fmt(se.values[i])}</strong></div>`).join(''));
    };
    r.onmouseleave = () => { xh.setAttribute('visibility', 'hidden'); dots.innerHTML = ''; hideTip(); };
  });
}
function roundedBar(x, y, w, h, up) {
  const r = Math.min(4, h, w / 2);
  if (h <= 0) return '';
  return up
    ? `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`
    : `M${x},${y}V${y + h - r}Q${x},${y + h} ${x + r},${y + h}H${x + w - r}Q${x + w},${y + h} ${x + w},${y + h - r}V${y}Z`;
}
const legend = (el, items) => el.innerHTML = items.map(([n, c, t = '']) => `<span><i class="${t}" style="background:${c}"></i>${esc(n)}</span>`).join('');
const kpi = (k, v, d = '', cls = '') => `<div class="kpi"><div class="k">${esc(k)}</div><div class="v">${v}</div><div class="d ${cls}">${d}</div></div>`;
const status = (cls, txt) => `<span class="status ${cls}"><span>${esc(txt)}</span></span>`;

/* =================== MÓDULO A · OCR =================== */
const drop = $('#drop'), fileIn = $('#file'), form = $('#revision');
['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
drop.addEventListener('drop', e => { if (!fileIn.disabled && e.dataTransfer.files[0]) procesar(e.dataTransfer.files[0]); });
drop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileIn.click(); } });
fileIn.onchange = () => fileIn.files[0] && procesar(fileIn.files[0]);
$('#usarMuestra').onclick = async () => {
  try {
    const txt = await (await fetch('muestras/factura-ejemplo.xml')).text();
    procesar(new File([txt], 'factura-ejemplo.xml', { type: 'text/xml' }));
  } catch { alertaInline('No se pudo cargar la muestra; descárgala y arrástrala.'); }
};
function pasos(n, now) { $$('#pipeline li').forEach(li => { const s = +li.dataset.step; li.className = s < n ? 'done' : (s === n && now ? 'now' : (s <= n ? 'done' : '')); }); }
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function procesar(file) {
  $('#erpOut').hidden = true; form.hidden = true;
  pasos(1, true); await sleep(450); pasos(2, true); await sleep(800);
  let datos, origen;
  if (/\.xml$/i.test(file.name) || file.type.includes('xml')) {
    try { datos = leerUBL(await file.text()); origen = 'XML DIAN leído'; }
    catch (err) { datos = simularOCR(file.name); origen = 'XML no reconocido · simulado'; }
  } else { datos = simularOCR(file.name); origen = 'OCR simulado'; }
  form.dataset.archivo = file.name;
  Object.entries(datos).forEach(([k, v]) => { if (form.elements[k]) form.elements[k].value = v; });
  $('#origen').textContent = origen;
  form.hidden = false; pasos(3, true); validarCuadre();
}
function leerUBL(xml) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('XML inválido');
  const byLocal = (root, name) => [...root.getElementsByTagName('*')].filter(e => e.localName === name);
  const first = (root, name) => byLocal(root, name)[0]?.textContent.trim() ?? '';
  let inv = doc.documentElement;
  // Contenedor AttachedDocument de la DIAN: la factura viaja como CDATA dentro de cbc:Description
  if (inv.localName === 'AttachedDocument') {
    const inner = byLocal(inv, 'Description').map(d => d.textContent).find(t => t.includes('<Invoice'));
    if (!inner) throw new Error('Sin factura embebida');
    return leerUBL(inner);
  }
  if (inv.localName !== 'Invoice') throw new Error('No es Invoice UBL');
  const sup = byLocal(inv, 'AccountingSupplierParty')[0], cus = byLocal(inv, 'AccountingCustomerParty')[0];
  const ret = { retefuente: 0, reteica: 0 };
  byLocal(inv, 'WithholdingTaxTotal').forEach(w => {
    const name = (first(w, 'Name') + ' ' + first(byLocal(w, 'TaxScheme')[0] || w, 'ID')).toLowerCase();
    const amt = parseFloat(first(w, 'TaxAmount')) || 0;
    if (name.includes('ica') || /\b07\b/.test(name)) ret.reteica += amt; else ret.retefuente += amt;
  });
  const mon = byLocal(inv, 'LegalMonetaryTotal')[0] || inv;
  const iva = byLocal(inv, 'TaxTotal').filter(t => t.parentElement === inv).reduce((a, t) => a + (parseFloat(first(t, 'TaxAmount')) || 0), 0);
  return {
    nitEmisor: first(sup, 'CompanyID'), emisor: first(sup, 'RegistrationName'),
    nitReceptor: first(cus, 'CompanyID'), fecha: first(inv, 'IssueDate'), numero: first(inv, 'ID'),
    subtotal: parseFloat(first(mon, 'TaxExclusiveAmount') || first(mon, 'LineExtensionAmount')) || 0,
    iva, retefuente: ret.retefuente, reteica: ret.reteica,
    total: parseFloat(first(mon, 'PayableAmount')) || 0
  };
}
function simularOCR(nombre) {
  const sub = 400000 + Math.round(Math.random() * 30) * 50000, iva = Math.round(sub * .19);
  return {
    nitEmisor: '800' + String(Math.floor(Math.random() * 1e6)).padStart(6, '0'), emisor: 'Proveedor de ejemplo S.A.S.',
    nitReceptor: TENANTS[tenant].nit, fecha: new Date().toISOString().slice(0, 10),
    numero: 'FE-' + (1000 + Math.floor(Math.random() * 9000)), subtotal: sub, iva,
    retefuente: Math.round(sub * .025), reteica: Math.round(sub * .00966), total: sub + iva
  };
}
function validarCuadre() {
  const f = form.elements, sub = +f.subtotal.value, iva = +f.iva.value, tot = +f.total.value;
  const dif = Math.abs(sub + iva - tot), ok = dif < 1;
  const rec = f.nitReceptor.value.replace(/\D/g, '') === TENANTS[tenant].nit;
  $('#cuadre').innerHTML = [
    ok ? status('st-good', 'Subtotal + IVA cuadra con el total') : status('st-crit', `Subtotal + IVA no cuadra con el total (diferencia ${cop(dif)})`),
    rec ? status('st-good', 'El NIT receptor corresponde a la empresa activa') : status('st-warn', 'El NIT receptor no corresponde a la empresa activa: revisa antes de contabilizar'),
    status('st-good', `Neto a pagar al proveedor tras retenciones: ${cop(tot - f.retefuente.value - f.reteica.value)}`)
  ].join('<br>');
}
form.addEventListener('input', validarCuadre);
$('#btnDescartar').onclick = () => { form.hidden = true; pasos(0); fileIn.value = ''; };
form.onsubmit = async e => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(form));
  const num = k => +f[k] || 0;
  const payload = {
    endpoint: 'POST /v1/purchases  (ERP en la nube, conector configurable)',
    tenant_id: tenant, usuario_rol: $('#rol').value,
    document: { type: 'FC', supplier: { identification: f.nitEmisor, name: f.emisor }, provider_invoice: { prefix_number: f.numero }, date: f.fecha },
    items: [{ account: '5195', description: 'Compra digitalizada desde el portal', price: num('subtotal'), taxes: [{ name: 'IVA 19%', value: num('iva') }] }],
    withholdings: [{ name: 'ReteFuente', value: num('retefuente') }, { name: 'ReteICA', value: num('reteica') }],
    total: num('total'), source_file: form.dataset.archivo || 'adjunto'
  };
  pasos(4, true); await sleep(600); pasos(5);
  $('#payload').textContent = JSON.stringify(payload, null, 2);
  $('#erpOut').hidden = false; form.hidden = true;
  facturas[tenant].unshift({ fecha: f.fecha, numero: f.numero, emisor: f.emisor, total: num('total'), estado: 'Contabilizada' });
  renderTabla(); fileIn.value = '';
};
function renderTabla() {
  const rows = facturas[tenant];
  $('#tblFacturas tbody').innerHTML = rows.length
    ? rows.map(r => `<tr><td>${esc(r.fecha)}</td><td>${esc(r.numero)}</td><td>${esc(r.emisor)}</td><td class="num">${cop(r.total)}</td><td>${status('st-good', r.estado)}</td></tr>`).join('')
    : `<tr><td colspan="5" class="hint">Aún no hay facturas procesadas para ${esc(TENANTS[tenant].nombre)}.</td></tr>`;
}
function alertaInline(msg) { $('.hint', $('#ocr')).insertAdjacentHTML('afterend', `<p class="hint">${esc(msg)}</p>`); }

/* =================== MÓDULO B · VIABILIDAD =================== */
function irr(flows) {
  const npv = r => flows.reduce((a, f, t) => a + f / (1 + r) ** t, 0);
  let lo = -0.99, hi = 1;
  if (npv(lo) * npv(hi) > 0) return NaN;
  for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; (npv(lo) * npv(mid) <= 0) ? hi = mid : lo = mid; }
  return (lo + hi) / 2;
}
function proyectar(p, factor = 1) {
  const flows = [-p.capex], cum = [-p.capex], util = [];
  for (let t = 1; t <= p.horizonte; t++) {
    const u = Math.min(p.tope, p.ventas * (1 + p.crec / 100) ** (t - 1)) * factor;
    const f = u * (p.precio - p.variable) - p.fijos;
    flows.push(f); util.push(f); cum.push(cum[t - 1] + f);
  }
  const r = irr(flows);
  const pb = cum.findIndex(c => c >= 0);
  return { flows, cum, util, tirA: Number.isFinite(r) ? (1 + r) ** 12 - 1 : NaN, payback: pb > 0 ? pb : null };
}
function renderB() {
  const p = Object.fromEntries([...$('#supuestos').elements].map(e => [e.name, +e.value || 0]));
  p.horizonte = Math.min(60, Math.max(12, p.horizonte));
  const mc = p.precio - p.variable;
  const peU = mc > 0 ? p.fijos / mc : Infinity;
  const base = proyectar(p), bajo = proyectar(p, .7), alto = proyectar(p, 1.2);
  const tirTxt = r => Number.isFinite(r) ? pct(r) : 'No se recupera';
  const pbTxt = m => m ? `${m} meses` : `> ${p.horizonte} meses`;
  const termo = !Number.isFinite(peU) ? ['st-crit', 'Precio por debajo del costo variable']
    : base.payback && base.payback <= 24 && base.tirA > .2 ? ['st-good', 'Viable con los supuestos actuales']
    : base.payback ? ['st-warn', 'Viable, pero con riesgo'] : ['st-crit', 'No viable en el horizonte'];
  $('#kpisB').innerHTML =
    kpi('Punto de equilibrio', Number.isFinite(peU) ? Math.ceil(peU).toLocaleString('es-CO') + ' u/mes' : '—', Number.isFinite(peU) ? copM(peU * p.precio) + ' en ventas al mes' : 'margen negativo') +
    kpi('TIR anual proyectada', tirTxt(base.tirA), `horizonte de ${p.horizonte} meses`) +
    kpi('Recuperación de la inversión', pbTxt(base.payback), 'periodo de payback') +
    kpi('Termómetro', '', status(termo[0], termo[1]));
  const lab = base.cum.map((_, i) => i === 0 ? 'Inicio' : 'Mes ' + i);
  const c1 = cssVar('--s1'), c2 = cssVar('--s2'), c3 = cssVar('--s3');
  legend($('#legB'), [['Escenario base', c1, 'line'], ['Demanda −30 %', c2, 'line'], ['Demanda +20 %', c3, 'line']]);
  chart($('#chartB'), lab, [
    { name: 'Base', color: c1, values: base.cum },
    { name: 'Demanda −30 %', label: '−30 %', color: c2, values: bajo.cum },
    { name: 'Demanda +20 %', label: '+20 %', color: c3, values: alto.cum }
  ], { endLabels: true });
  $('#tblSens tbody').innerHTML = [['Demanda −30 %', .7], ['Demanda −10 %', .9], ['Base', 1], ['Demanda +20 %', 1.2]].map(([n, f]) => {
    const r = proyectar(p, f), u12 = r.util[Math.min(11, r.util.length - 1)];
    return `<tr><td>${n}</td><td class="num">${cop(u12)}</td><td class="num">${tirTxt(r.tirA)}</td><td class="num">${pbTxt(r.payback)}</td></tr>`;
  }).join('');
}
$('#supuestos').addEventListener('input', renderB);
$('#btnPdf').onclick = () => { renderB(); window.print(); };

/* =================== MÓDULO C · TABLERO =================== */
function datosTenant() {
  const T = TENANTS[tenant];
  const ventas = T.estacional.map((f, i) => Math.round(T.base * f * (1 + i * .004)));
  const meta = T.estacional.map(f => Math.round(T.meta * f));
  return { T, ventas, meta };
}
function renderC() {
  if (!$('#tablero').classList.contains('active')) return;
  const { T, ventas, meta } = datosTenant();
  const c1 = cssVar('--s1');
  // Vista 1
  const ult = ventas.length - 1, cumpl = ventas[ult] / meta[ult];
  const ytd = ventas.reduce((a, b) => a + b, 0), ytdM = meta.reduce((a, b) => a + b, 0);
  $('#kpisC').innerHTML =
    kpi('Ventas de diciembre', copM(ventas[ult]), status(cumpl >= 1 ? 'st-good' : cumpl >= .9 ? 'st-warn' : 'st-crit', `${pct(cumpl, 0)} de la meta`)) +
    kpi('Ventas del año', copM(ytd), status(ytd >= ytdM ? 'st-good' : ytd / ytdM >= .9 ? 'st-warn' : 'st-crit', `${pct(ytd / ytdM, 0)} de la meta anual`)) +
    kpi('Margen bruto', pct(T.mb), 'ventas menos costo de ventas') +
    kpi('Margen operativo', pct(T.mo), status(T.mo >= .12 ? 'st-good' : 'st-warn', T.mo >= .12 ? 'saludable' : 'por debajo del 12 % objetivo'));
  legend($('#legV1'), [['Ventas', c1], ['Meta', cssVar('--ink2'), 'dash']]);
  chart($('#chartV1'), MESES, [
    { name: 'Ventas', type: 'bar', color: c1, values: ventas },
    { name: 'Meta', type: 'dash', color: cssVar('--ink2'), values: meta }
  ]);
  // Vista 2 · caja a 13 semanas
  const sem = [], ent = [], sal = [], saldo = [];
  let s = T.caja, seed = tenant === 't1' ? 7 : 3;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  for (let w = 1; w <= 13; w++) {
    const e = T.base / 4.33 * (0.85 + rnd() * 0.3);
    const o = T.base / 4.33 * (1 - T.mo) * (0.9 + rnd() * 0.25) + (w % 4 === 0 ? T.fijos * .35 : 0) + (w === 6 ? T.base * .18 : 0);
    s += e - o; sem.push('S' + w); ent.push(e); sal.push(o); saldo.push(s);
  }
  const colchon = T.fijos / 2;
  chart($('#chartV2'), sem, [
    { name: 'Saldo de caja', color: c1, values: saldo },
    { name: 'Colchón mínimo', type: 'dash', color: cssVar('--crit'), values: sem.map(() => colchon) }
  ]);
  $('#tblV2 tbody').innerHTML = sem.map((w, i) => `<tr><td>${w}</td><td class="num">${cop(ent[i])}</td><td class="num">${cop(sal[i])}</td><td class="num">${saldo[i] < colchon ? status('st-crit', cop(saldo[i])) : cop(saldo[i])}</td></tr>`).join('');
  // Vista 3 · impuestos
  const v = ventas[ult], compras = v * (1 - T.mb) * .8;
  const filas = [
    ['IVA generado en ventas', v, .19, v * .19, '—'],
    ['IVA descontable en compras', compras, .19, -compras * .19, '—'],
    ['IVA neto a pagar (bimestral)', null, null, (v - compras) * .19, '2027-01-12'],
    ['Retención en la fuente practicada', compras, .025, compras * .025, '2027-01-12'],
    ['ReteICA practicada (Bogotá)', compras, .00966, compras * .00966, '2027-01-19'],
    ['Provisión de renta del mes', v * T.mo, .35, v * T.mo * .35, 'Declaración anual']
  ];
  $('#tblV3 tbody').innerHTML = filas.map(([c, b, t, p, d]) => `<tr><td>${c}</td><td class="num">${b == null ? '' : cop(b)}</td><td class="num">${t == null ? '' : pct(t, 2)}</td><td class="num">${cop(p)}</td><td>${d}</td></tr>`).join('') +
    `<tr><th>Total a provisionar</th><td></td><td></td><th class="num">${cop(filas.filter((_, i) => i > 1).reduce((a, f) => a + f[3], 0))}</th><td></td></tr>`;
  // Vista 4 · simulador
  renderSim();
  renderEF();
}
function renderSim() {
  const { T, ventas } = datosTenant();
  const f = $('#sim').elements, dv = +f.ventas.value / 100, dp = +f.precio.value / 100, df = +f.fijos.value / 100, dias = +f.dias.value;
  f.oVentas.value = (dv > 0 ? '+' : '') + Math.round(dv * 100) + ' %'; f.oPrecio.value = (dp > 0 ? '+' : '') + Math.round(dp * 100) + ' %';
  f.oFijos.value = (df > 0 ? '+' : '') + Math.round(df * 100) + ' %'; f.oDias.value = dias + ' días';
  const v0 = ventas[ventas.length - 1], costoVar0 = v0 * (1 - T.mb), fijos0 = v0 * T.mb - v0 * T.mo;
  const v1 = v0 * (1 + dv) * (1 + dp), cv1 = costoVar0 * (1 + dv), fj1 = fijos0 * (1 + df);
  const u0 = v0 * T.mo, u1 = v1 - cv1 - fj1;
  const cartera = v1 * dias / 30, caja = T.caja + u1 - (cartera - v0);
  $('#kpisSim').innerHTML =
    kpi('Ventas del mes', copM(v1), `antes ${copM(v0)}`) +
    kpi('Utilidad operativa', copM(u1), Math.abs(u1 - u0) < 5e4 ? 'igual que hoy' : status(u1 > u0 ? 'st-good' : u1 > 0 ? 'st-warn' : 'st-crit', `${u1 > u0 ? '+' : ''}${copM(u1 - u0)} frente a hoy`)) +
    kpi('Margen operativo', v1 ? pct(u1 / v1) : '—', `antes ${pct(T.mo)}`) +
    kpi('Caja estimada a fin de mes', copM(caja), status(caja > T.fijos / 2 ? 'st-good' : 'st-crit', caja > T.fijos / 2 ? 'sobre el colchón mínimo' : 'bajo el colchón mínimo'));
  $('#simNota').textContent = `Cada día adicional de cobro inmoviliza cerca de ${copM(v1 / 30)} en cartera. Supuestos: el costo variable crece con el volumen y el precio no cambia el costo.`;
}
$('#sim').addEventListener('input', renderSim);


/* =================== MÓDULO C · ESTADOS FINANCIEROS =================== */
const MESES_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const jit = (m, k, a) => 1 + a * Math.sin(m * 2.3 + k * 1.7 + (tenant === 't1' ? 0 : 4));
function estadoResultados(m, anio) {
  const { T, ventas } = datosTenant();
  const crecAnual = tenant === 't1' ? 1.12 : 1.06;
  const y = anio === 2026 ? 0 : 1, v = ventas[m] / (y ? crecAnual : 1);
  const opex = v * (T.mb - T.mo), q = y ? 9 : 0;
  const costo = -v * (1 - T.mb) * jit(m, 1 + q, .03);
  const personal = -opex * .55 * jit(m, 2 + q, .04), admin = -opex * .25 * jit(m, 3 + q, .08), comer = -opex * .12 * jit(m, 4 + q, .12);
  const ub = v + costo, ebitda = ub + personal + admin + comer, dep = -opex * .08;
  const uo = ebitda + dep, fin = -T.fijos * (y ? .07 : .05) * jit(m, 5 + q, .1), otros = T.fijos * .01 * jit(m, 6 + q, .9);
  const uai = uo + fin + otros, renta = -Math.max(0, uai) * .35, un = uai + renta;
  return [
    ['Ingresos operacionales', v, 'total'], ['Costo de ventas', costo, 'sub'], ['Utilidad bruta', ub, 'total'],
    ['Gastos de personal', personal, 'sub'], ['Gastos administrativos', admin, 'sub'], ['Gastos de ventas', comer, 'sub'],
    ['EBITDA', ebitda, 'total'], ['Depreciaciones y amortizaciones', dep, 'sub'], ['Utilidad operacional', uo, 'total'],
    ['Gastos financieros', fin, 'sub'], ['Otros ingresos', otros, 'sub'], ['Utilidad antes de impuestos', uai, 'total'],
    ['Impuesto de renta (provisión)', renta, 'sub'], ['Utilidad neta', un, 'total']
  ];
}
function flujoEfectivo(m, anio) {
  const { T, ventas } = datosTenant();
  const er = estadoResultados(m, anio), un = er[13][1], dep = -er[7][1];
  const prev = m > 0 ? ventas[m - 1] : ventas[0] * .97, f = anio === 2026 ? 1 : 1 / (tenant === 't1' ? 1.12 : 1.06);
  const dv = (ventas[m] - prev) * f;
  const cartera = -dv * 1.0 * jit(m, 7, .3), invent = -dv * .35 * jit(m, 8, .4), prov = dv * .3 * jit(m, 9, .3) + T.fijos * .02;
  const imp = -er[12][1] * .9;
  const fco = un + dep + cartera + invent + prov + imp;
  const equipos = (m % 3 === 2 ? -T.fijos * .45 : -T.fijos * .05) * f;
  const fci = equipos;
  const prestamo = (m === 9 && anio === 2026) ? T.fijos * 1.2 : 0, pagoObl = -T.fijos * .12 * f, divid = m === 2 ? -un * 2 : 0;
  const fcf = prestamo + pagoObl + divid;
  const ini = T.caja * (anio === 2026 ? .8 + .02 * m : .6 + .015 * m), neto = fco + fci + fcf;
  return [
    ['Utilidad neta', un, 'sub'], ['(+) Depreciaciones y amortizaciones', dep, 'sub'], ['Variación de cartera (clientes)', cartera, 'sub'],
    ['Variación de inventarios', invent, 'sub'], ['Variación de proveedores', prov, 'sub'], ['Variación de impuestos por pagar', imp, 'sub'],
    ['Flujo de actividades de operación', fco, 'total'],
    ['Compra de propiedad, planta y equipo', equipos, 'sub'], ['Flujo de actividades de inversión', fci, 'total'],
    ['Préstamos recibidos', prestamo, 'sub'], ['Pago de obligaciones financieras', pagoObl, 'sub'], ['Dividendos pagados', divid, 'sub'],
    ['Flujo de actividades de financiación', fcf, 'total'],
    ['Variación neta del efectivo', neto, 'total'], ['Efectivo al inicio del periodo', ini, 'sub'], ['Efectivo al final del periodo', ini + neto, 'total']
  ];
}
function tablaEF(el, a, b, labA, labB) {
  const max = Math.max(...a.map(r => Math.abs(r[1])), ...b.map(r => Math.abs(r[1]))) || 1;
  const cell = v => `<td class="cell"><span class="db ${v >= 0 ? 'pos' : 'neg'}" style="left:4px;width:${(Math.abs(v) / max * 42).toFixed(1)}%"></span><span>${cop(v)}</span></td>`;
  el.innerHTML = `<thead><tr><th>Concepto</th><th class="num">${esc(labA)}</th><th class="num">${esc(labB)}</th><th class="num">Variación</th><th class="num" title="Cambio del valor absoluto; el color indica si es favorable">Var. %</th></tr></thead><tbody>` +
    a.map((r, i) => {
      const d = r[1] - b[i][1], base = Math.abs(b[i][1]), mismoSigno = Math.sign(r[1]) === Math.sign(b[i][1]) && base > 1;
      const vp = mismoSigno ? (Math.abs(r[1]) - base) / base : 0, cls = Math.abs(d) < 1 ? '' : d > 0 ? 'up' : 'down';
      const w = Math.min(60, Math.abs(vp) * 120);
      return `<tr class="${r[2]}"><td>${esc(r[0])}</td>${cell(r[1])}${cell(b[i][1])}<td class="num">${cop(d)}</td><td class="num"><span class="var ${cls}"><b style="width:${w.toFixed(0)}px"></b>${mismoSigno ? (vp > 0 ? '+' : '') + pct(vp) : (Math.abs(d) < 1 ? '—' : 'cambia de signo')}</span></td></tr>`;
    }).join('') + '</tbody>';
}
function renderEF() {
  const m = +$('#efPeriodo').value, comp = $('#efComp').value;
  const [mB, yB] = comp === 'mes' ? (m > 0 ? [m - 1, 2026] : [11, 2025]) : [m, 2025];
  const labA = `${MESES[m]} 2026`, labB = `${MESES[mB]} ${yB}`;
  const erA = estadoResultados(m, 2026), erB = estadoResultados(mB, yB), feA = flujoEfectivo(m, 2026), feB = flujoEfectivo(mB, yB);
  tablaEF($('#tblER'), erA, erB, labA, labB);
  tablaEF($('#tblFE'), feA, feB, labA, labB);
  // lectura automática
  const g = (rows, n) => rows.find(r => r[0] === n)[1];
  const v = g(erA, 'Ingresos operacionales'), vb = g(erB, 'Ingresos operacionales'), dv = (v - vb) / vb;
  const mn = g(erA, 'Utilidad neta') / v, mnb = g(erB, 'Utilidad neta') / vb;
  const gastos = erA.filter(r => r[2] === 'sub' && r[1] < 0).map(r => { const b = g(erB, r[0]); return [r[0], (r[1] - b) / Math.abs(b), r[1] - b]; }).sort((x, y) => x[2] - y[2]);
  const peor = gastos[0];
  const fco = g(feA, 'Flujo de actividades de operación'), un = g(erA, 'Utilidad neta');
  const ajustes = feA.slice(2, 6).sort((x, y) => x[1] - y[1]);
  const fci = g(feA, 'Flujo de actividades de inversión'), fcf = g(feA, 'Flujo de actividades de financiación');
  const comparado = comp === 'mes' ? 'el mes anterior' : `${MESES_L[m]} de 2025`;
  const items = [
    `Las ventas de ${MESES_L[m]} fueron ${copM(v)}, ${dv >= 0 ? 'un ' + pct(dv) + ' más' : 'un ' + pct(-dv) + ' menos'} que ${comparado}.`,
    `El margen neto ${mn >= mnb ? 'subió' : 'bajó'} de ${pct(mnb)} a ${pct(mn)}.` + (peor && peor[2] < 0 ? ` El gasto que más presionó el resultado fue «${peor[0].toLowerCase()}», que aumentó ${copM(-peor[2])} (${pct(Math.abs(peor[1]))}).` : ''),
    fco >= un
      ? `El flujo de operación (${copM(fco)}) superó la utilidad neta: el negocio está convirtiendo sus ganancias en caja.`
      : `El flujo de operación (${copM(fco)}) quedó por debajo de la utilidad neta (${copM(un)}). La principal causa es «${ajustes[0][0].toLowerCase()}» (${copM(ajustes[0][1])}): conviene revisarla en la junta.`,
    `Inversión: ${copM(fci)}. Financiación: ${copM(fcf)}.` + (fcf > 0 ? ' En el mes entró un préstamo; vale la pena confirmar en la junta en qué se usará.' : '')
  ];
  $('#efLectura').innerHTML = items.map(t => `<li>${esc(t)}</li>`).join('');
}
$('#efPeriodo').onchange = renderEF; $('#efComp').onchange = renderEF;

/* ---------- arranque ---------- */
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if ($('#viabilidad').classList.contains('active')) renderB(); renderC(); }, 150); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { renderB(); renderC(); });
renderTabla(); aplicarRol();
const inicial = location.hash.slice(1);
show(['propuesta', 'ocr', 'viabilidad', 'tablero'].includes(inicial) ? inicial : 'propuesta');
})();
