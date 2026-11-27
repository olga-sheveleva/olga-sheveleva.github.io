/* Калькулятор образа (27.11.2026). Итог считается сразу; «Записаться с этим набором» открывает бота
   записи @olgasshell_bot с уже отмеченными услугами: start=set_<число> (zapis.pack в боте, 28.11.2026):
   биты 0–8 — услуги в порядке бота (obraz 1, svadba 2, repet 4, guests 8, mkup 16, hair 32, group 64,
   sopr 256), 9–12 — число гостей, 13–16 — часы сопровождения, 17–18 — полный образ: 1 студия, 2 выезд. */
(function(){
  var root = document.getElementById('calc');
  if (!root) return;
  var BOT = 'https://t.me/olgasshell_bot?start=';
  var BIT = {obraz: 1, svadba: 2, repet: 4, guests: 8, mkup: 16, hair: 32, group: 64, sopr: 256};
  var MAX = {guests: 15, look: 5, group: 5, sopr: 12};
  var MIN = {guests: 0, look: 1, group: 0, sopr: 0};
  var cnt = {guests: 0, look: 1, group: 0, sopr: 0};
  var SOPR_MIN = 3, SOPR_RUB = 1000;      // сопровождение — от 3 часов, 1 000 ₽ в час (решение Сергея 27.11.2026)
  var pane = 'wed';
  var PREPAY = 3000;
  function $(s){ return root.querySelector(s); }
  function rub(n){ return n.toLocaleString('ru-RU').replace(/\s/g,' ') + ' ₽'; }
  function on(k){ var el = root.querySelector('input[data-k="'+k+'"]'); return !!(el && el.checked); }
  function people(n){ var m = n%10, h = n%100; return n + ' ' + (m>=2&&m<=4&&(h<12||h>14) ? 'человека' : 'человек'); }

  function lines(){
    var L = [];
    if (pane === 'wed') {
      if (on('bride')) L.push(['Свадебный образ невесты', 15000]);
      if (on('rep')) L.push(['Репетиция образа', 10000]);
      if (cnt.guests) L.push(['Гости, ' + people(cnt.guests), [5000*cnt.guests, 10000*cnt.guests]]);
      if (cnt.sopr) L.push(['Сопровождение, ' + cnt.sopr + ' ч', SOPR_RUB*cnt.sopr]);
      if (on('earlyW')) L.push(['Ранние сборы', 2000]);
    } else if (pane === 'ev') {
      L.push(['Полный образ' + (cnt.look > 1 ? ', ' + people(cnt.look) : ''), 10000*cnt.look]);
      if (on('trip')) L.push(['Выезд по Москве', 3000]);
      if (on('earlyE')) L.push(['Ранние сборы', 2000]);
    } else {
      if (on('mk')) L.push(['«Сам себе визажист»', 15000]);
      if (on('hr')) L.push(['Обучение по волосам', 15000]);
      if (cnt.group) L.push(['Группа, ' + people(cnt.group), 10000*cnt.group]);
    }
    return L;
  }

  function mask(){
    var m = 0;
    if (pane === 'wed') {
      if (on('bride')) m |= BIT.svadba;
      if (on('rep')) m |= BIT.repet;
      if (cnt.guests) m |= BIT.guests | (cnt.guests << 9);
      if (cnt.sopr) m |= BIT.sopr | (cnt.sopr << 13);
    } else if (pane === 'ev') {
      m |= BIT.obraz | ((on('trip') ? 2 : 1) << 17);
    } else {
      if (on('mk')) m |= BIT.mkup;
      if (on('hr')) m |= BIT.hair;
      if (cnt.group) m |= BIT.group;
    }
    return m;
  }

  var shown = [0,0];
  function roll(el, from, to, fmt){
    var t0 = performance.now(), d = 450;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = fmt(to); return; }
    (function f(t){ var k = Math.min(1,(t-t0)/d), e = 1-Math.pow(1-k,3);
      el.textContent = fmt([from[0]+(to[0]-from[0])*e, from[1]+(to[1]-from[1])*e]);
      if (k<1) requestAnimationFrame(f); })(t0);
  }
  function r100(v){ return Math.round(v/100)*100; }
  function fmtTotal(v){ var a = r100(v[0]), b = r100(v[1]); return a===b ? rub(a) : rub(a).replace(' ₽','') + ' – ' + rub(b); }
  function fmtRange(v){ var a = r100(v[0]), b = r100(v[1]); return a===b ? rub(a) : 'от ' + rub(a).replace(' ₽','') + ' до ' + rub(b); }

  function render(){
    var L = lines(), lo = 0, hi = 0, ul = $('#kcLines');
    ul.innerHTML = '';
    if (!L.length) ul.innerHTML = '<li class="kc-empty" style="border:0">Пока ничего не выбрано</li>';
    L.forEach(function(x){
      var p = x[1], li = document.createElement('li');
      if (Array.isArray(p)) { lo += p[0]; hi += p[1]; } else { lo += p; hi += p; }
      li.innerHTML = '<span></span><span></span>';
      li.firstChild.textContent = x[0];
      li.lastChild.textContent = Array.isArray(p) ? rub(p[0]).replace(' ₽','') + '–' + rub(p[1]) : rub(p);
      ul.appendChild(li);
    });
    var to = [lo, hi];
    roll($('#kcTotal'), shown, to, fmtTotal);
    roll(document.getElementById('kcBarTotal'), shown, to, fmtTotal);
    shown = to;
    var pre = $('#kcPre');
    if (!lo) { pre.innerHTML = 'Отметьте услуги — здесь появится, сколько платить сейчас и сколько в день услуги.'; }
    else {
      var rest = [lo-PREPAY, hi-PREPAY];
      pre.innerHTML = '<b>Сейчас — 3 000 ₽</b>, бронирование даты: оно закрепит дату за вами.<br><b>В день услуги — ' + fmtRange(rest) + '</b>.' + (hi>lo ? '<br>Точную цену для гостей назову, когда узнаю, что нужно каждой.' : '');
    }
    var m = mask(), go = $('#kcGo');
    go.href = BOT + (m ? 'set_' + m : 'olga');
    root.querySelectorAll('.kc-step').forEach(function(s){
      var k = s.querySelector('output').dataset.out;
      s.querySelector('output').textContent = k === 'sopr' ? (cnt[k] ? cnt[k] + ' ч' : '0') : cnt[k];
      s.querySelector('[data-dec]').disabled = cnt[k] <= MIN[k];
      s.querySelector('[data-inc]').disabled = cnt[k] >= MAX[k];
    });
    root.querySelectorAll('.kc-opt').forEach(function(o){ o.classList.toggle('on', o.querySelector('input').checked); });
  }

  root.querySelectorAll('.kc-tab').forEach(function(b){
    b.addEventListener('click', function(){
      pane = b.dataset.pane;
      root.querySelectorAll('.kc-tab').forEach(function(x){ x.setAttribute('aria-selected', x===b); });
      root.querySelectorAll('.kc-pane').forEach(function(p){ p.hidden = p.id !== 'kc-' + pane; });
      render();
    });
  });
  root.querySelectorAll('.kc-opt input').forEach(function(i){ i.addEventListener('change', render); });
  root.querySelectorAll('[data-inc],[data-dec]').forEach(function(b){
    b.addEventListener('click', function(){
      var k = b.dataset.inc || b.dataset.dec;
      var v = cnt[k] + (b.dataset.inc ? 1 : -1);
      if (k === 'sopr') v = b.dataset.inc ? Math.max(v, SOPR_MIN) : (v < SOPR_MIN ? 0 : v);   // 0 → 3 → 4 … и обратно 3 → 0
      cnt[k] = Math.max(MIN[k], Math.min(MAX[k], v));
      render();
    });
  });

  var bar = document.getElementById('kcBar');
  if (bar && 'IntersectionObserver' in window) {
    var vis = {opts: false, sum: false};
    var upd = function(){ bar.classList.toggle('off', !vis.opts || vis.sum); };
    new IntersectionObserver(function(es){ es.forEach(function(e){ vis.sum = e.isIntersecting; }); upd(); }, {threshold: .15}).observe($('#kcSum'));
    new IntersectionObserver(function(es){ es.forEach(function(e){ vis.opts = e.isIntersecting; }); upd(); }).observe($('#kcOpts'));
  }
  render();
})();
