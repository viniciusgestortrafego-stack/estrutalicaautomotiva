'use strict';
const WHATSAPP = 'https://wa.me/5511941015207?text=';
const modal = document.querySelector('#lead-modal');
const modalForm = document.querySelector('#popup-form');
window.dataLayer = window.dataLayer || [];
function track(event, data) { window.dataLayer.push(Object.assign({ event }, data)); }
// Receptor único de leads do grupo (Google Apps Script); grava na aba ESTRUTALICA AUTOMOTIVA.
const LEAD_ENDPOINT = 'https://script.google.com/macros/s/AKfycbxAoy4dqn2MpZLo4XkhukZwYf2-eS-BAtvqsi4C2YQEbd872dRHULfAUbyQXZ_CAz7S/exec';
const sentLeads = new Map();
// UTMs e IDs de clique da visita. Guarda os da primeira visita com UTM por 90 dias, para o lead
// manter a origem mesmo se voltar depois ou navegar sem os parâmetros na URL.
const TRACKING_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'ad_id', 'gclid', 'gbraid', 'wbraid', 'fbclid'];
const TRACKING_STORE = 'estrutalica_utms';
function readTracking() {
  const params = new URLSearchParams(window.location.search);
  const fromUrl = {};
  TRACKING_KEYS.forEach(key => { const value = params.get(key); if (value) fromUrl[key] = value.slice(0, 300); });
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(TRACKING_STORE) || 'null'); } catch (error) {}
  if (saved && Date.now() - saved.savedAt > 90 * 24 * 60 * 60 * 1000) saved = null;
  if (Object.keys(fromUrl).length) {
    saved = { ...fromUrl, landing_page: window.location.href.slice(0, 500), referrer: document.referrer.slice(0, 300), savedAt: Date.now() };
    try { localStorage.setItem(TRACKING_STORE, JSON.stringify(saved)); } catch (error) {}
  }
  const data = {};
  TRACKING_KEYS.concat(['landing_page', 'referrer']).forEach(key => { data[key] = (saved && saved[key]) || ''; });
  if (!data.landing_page) data.landing_page = window.location.href.slice(0, 500);
  if (!data.referrer) data.referrer = document.referrer.slice(0, 300);
  return data;
}
const tracking = readTracking();
// Envio sem esperar resposta: o WhatsApp abre na hora. O mesmo cadastro reenviado usa o mesmo ID e não duplica a linha.
function sendLead(values, local) {
  const lead = { nome: values.get('nome').trim(), empresa: values.get('empresa').trim(), telefone: values.get('telefone').trim(), email: values.get('email').trim(), solucao: values.get('solucao'), origem: local };
  const signature = JSON.stringify(lead);
  const isNew = !sentLeads.has(signature);
  if (isNew) sentLeads.set(signature, crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(16).slice(2));
  try {
    fetch(LEAD_ENDPOINT, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...lead, ...tracking, brand: 'estrutalica-automotiva', requestId: sentLeads.get(signature) }) }).catch(() => {});
  } catch (error) {}
  return { id: sentLeads.get(signature), isNew };
}

function buildSummary(values) {
  // Na mensagem do WhatsApp vai só o serviço escolhido; os dados de contato seguem apenas para a planilha de leads.
  const solucao = values.get('solucao');
  if (solucao === 'Agendar uma visita') return 'Olá, vi os anúncios e gostaria de agendar uma visita à Estrutálica.';
  return `Olá, vi os anúncios e quero um projeto 3D gratuito e orçamento de: ${solucao}.`;
}

function setupForm(form) {
  const trigger = form.querySelector('.form-submit');
  const result = form.querySelector('.form-result');
  const summary = form.querySelector('.lead-summary');
  const status = form.querySelector('.form-status');
  const links = form.querySelectorAll('.form-submit, .form-continue');
  function prepare(event) {
    if (!form.reportValidity()) { event.preventDefault(); return; }
    const values = new FormData(form);
    summary.value = buildSummary(values);
    links.forEach(link => { link.href = WHATSAPP + encodeURIComponent(summary.value); });
    result.hidden = false;
    status.textContent = 'Sua solicitação já segue na mensagem do WhatsApp. É só enviar a conversa para concluir seu contato. Se ela não abriu, use o link abaixo.';
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(summary.value).catch(() => {});
    const local = form.dataset.local;
    const lead = sendLead(values, local);
    // Evento de conversão para o GTM: dispara uma vez por cadastro (cliques repetidos com os mesmos dados não contam de novo).
    if (lead.isNew) track('disparo_lead', { lead_id: lead.id, lead_origem: local, lead_solucao: values.get('solucao'), lead_tipo: values.get('solucao') === 'Agendar uma visita' ? 'visita' : 'orcamento', marca: 'estrutalica-automotiva', utm_source: tracking.utm_source, utm_medium: tracking.utm_medium, utm_campaign: tracking.utm_campaign, utm_content: tracking.utm_content, utm_term: tracking.utm_term, ad_id: tracking.ad_id });
    track('whatsapp_click', { cta_texto: trigger.textContent.trim(), cta_local: local, cta_destino: values.get('solucao') === 'Agendar uma visita' ? 'visita' : 'orcamento' });
    track('lead_formulario', { solucao: values.get('solucao'), cta_local: local });
  }
  trigger.addEventListener('click', prepare);
  form.addEventListener('submit', event => { event.preventDefault(); trigger.click(); });
  form.querySelector('.form-continue').addEventListener('click', () => track('whatsapp_click', { cta_texto: 'Continuar no WhatsApp', cta_local: form.dataset.local + '_continuar', cta_destino: 'orcamento' }));
}
document.querySelectorAll('.lead-form').forEach(setupForm);

function ctaLocation(link) {
  if (link.closest('header')) return 'cabecalho';
  const section = link.closest('section');
  return section ? section.className.replace('section', '').trim() : 'outro';
}
// Os botões da página abrem o formulário em popup; sem suporte a <dialog>, seguem direto para o WhatsApp.
document.addEventListener('click', event => {
  const link = event.target.closest('a[data-cta]');
  if (!link || link.closest('.lead-form') || typeof modal.showModal !== 'function') return;
  event.preventDefault();
  const visit = link.href.includes('agendar');
  modalForm.elements.solucao.value = visit ? 'Agendar uma visita' : (link.dataset.solucao || '');
  modalForm.querySelector('.form-result').hidden = true;
  modal.showModal();
  track('popup_aberto', { cta_texto: link.textContent.trim(), cta_local: ctaLocation(link), cta_destino: visit ? 'visita' : 'orcamento' });
});
modal.querySelector('.modal-close').addEventListener('click', () => modal.close());
modal.addEventListener('click', event => { if (event.target === modal) modal.close(); });
document.querySelectorAll('[data-track="rota"]').forEach(link => link.addEventListener('click', () => track('rota_click', { cta_local: 'contato', unidade: link.dataset.unidade || 'guarulhos' })));
document.querySelectorAll('.instagram').forEach(link => link.addEventListener('click', () => track('instagram_click', { cta_local: 'contato' })));
document.querySelectorAll('.footer-whatsapp').forEach(link => link.addEventListener('click', () => track('whatsapp_click', { cta_texto: link.textContent.trim(), cta_local: 'contato', cta_destino: 'orcamento' })));
// Carrossel coverflow dos produtos (porte para JavaScript puro do CoverflowCarousel: mesma física e mesmos parâmetros).
function initCoverflow(root) {
  const frame = root.querySelector('.cf-frame');
  const stage = root.querySelector('.cf-stage');
  const cards = Array.from(stage.children);
  const captions = Array.from(root.querySelectorAll('.cf-caption'));
  const dots = Array.from(root.querySelectorAll('.cf-dot'));
  const count = cards.length;
  if (!count) return;
  const rotate = 44, depth = 0.6, falloff = 0.56, fade = 0.1, gap = 0.05;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pos = 0, target = 0, width = 0, raf = null, drag = null, selected = 0;

  const indexAt = value => ((Math.round(value) % count) + count) % count;

  function paint() {
    if (!width) return;
    const pitch = width * (1 + gap);
    cards.forEach((card, index) => {
      // Dá a volta pelo caminho mais curto: o carrossel é um anel, sem clonar cartões.
      let offset = index - pos;
      offset = ((offset % count) + count) % count;
      if (offset > count / 2) offset -= count;
      const distance = Math.abs(offset);
      const ramp = Math.pow(distance, falloff);
      const tilt = Math.min(rotate * ramp, 82) * Math.sign(offset);
      card.style.transform = `translateX(calc(-50% + ${offset * pitch}px)) translateZ(${-depth * width * ramp}px) rotateY(${-tilt}deg)`;
      const edge = Math.min(1, Math.max(0, count / 2 - distance));
      card.style.opacity = String(Math.max(0, 1 - fade * distance) * edge);
      card.style.zIndex = String(100 - Math.round(distance));
    });
  }

  function select(index) {
    if (index === selected) return;
    selected = index;
    captions.forEach((caption, i) => { caption.hidden = i !== index; });
    dots.forEach((dot, i) => { if (i === index) dot.setAttribute('aria-current', 'true'); else dot.removeAttribute('aria-current'); });
  }

  function settle(to) {
    if (raf !== null) cancelAnimationFrame(raf);
    target = to;
    select(indexAt(to));
    if (reduceMotion) { pos = to; paint(); raf = null; return; }
    const step = () => {
      const remaining = target - pos;
      if (Math.abs(remaining) < 0.0004) { pos = target; paint(); raf = null; return; }
      pos += remaining * 0.16;
      paint();
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  const goTo = index => settle(index + Math.round((target - index) / count) * count);
  const nudge = by => settle(Math.round(target) + by);

  let downIndex = null, moved = 0;
  frame.addEventListener('pointerdown', event => {
    if (raf !== null) { cancelAnimationFrame(raf); raf = null; }
    const card = event.target.closest('.cf-card');
    downIndex = card ? cards.indexOf(card) : null;
    moved = 0;
    frame.setPointerCapture(event.pointerId);
    target = pos;
    drag = { id: event.pointerId, x: event.clientX, pos, v: 0, t: performance.now() };
  });
  frame.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const pitch = width * (1 + gap);
    if (!pitch) return;
    moved = Math.max(moved, Math.abs(event.clientX - drag.x));
    const now = performance.now();
    const previous = pos;
    pos = drag.pos - (event.clientX - drag.x) / pitch;
    drag.v = ((pos - previous) / Math.max(now - drag.t, 1)) * 1000;
    drag.t = now;
    select(indexAt(pos));
    paint();
  });
  const endDrag = event => {
    if (!drag || drag.id !== event.pointerId) return;
    const flick = drag.v;
    drag = null;
    // Toque simples (sem arrastar) em um cartão leva esse cartão ao centro.
    if (moved < 6 && downIndex !== null) { goTo(downIndex); return; }
    settle(Math.round(pos + Math.max(-2, Math.min(2, flick * 0.18))));
  };
  frame.addEventListener('pointerup', endDrag);
  frame.addEventListener('pointercancel', endDrag);
  frame.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') { event.preventDefault(); nudge(-1); }
    else if (event.key === 'ArrowRight') { event.preventDefault(); nudge(1); }
  });
  root.querySelector('.cf-prev').addEventListener('click', () => nudge(-1));
  root.querySelector('.cf-next').addEventListener('click', () => nudge(1));
  dots.forEach((dot, index) => dot.addEventListener('click', () => goTo(index)));

  const measure = () => { width = cards[0].offsetWidth; paint(); };
  root.classList.add('cf-ready');
  measure();
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(frame); else window.addEventListener('resize', measure);
}
document.querySelectorAll('.cf').forEach(initCoverflow);
document.querySelector('#year').textContent = new Date().getFullYear();
