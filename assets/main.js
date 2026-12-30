// 모바일 메뉴
document.addEventListener('click', function (e) {
  var btn = e.target.closest('.menu-btn');
  if (btn) {
    var nav = document.getElementById('gnb');
    var open = nav.classList.toggle('open');
    btn.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  }
});

// 사례·칼럼 분야 필터 + 검색
document.querySelectorAll('.toolbar').forEach(function (bar) {
  var f = bar.querySelector('.filter'), q = bar.querySelector('.q');
  var list = document.querySelector(f.dataset.target);
  var empty = bar.parentNode.querySelector('.empty');
  var k = 'all';
  function apply() {
    var words = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean), shown = 0;
    list.querySelectorAll('[data-cat]').forEach(function (c) {
      var t = c.textContent.toLowerCase();
      var ok = (k === 'all' || c.dataset.cat.split(' ').indexOf(k) > -1) &&
               words.every(function (w) { return t.indexOf(w) > -1; });
      c.hidden = !ok; if (ok) shown++;
    });
    if (empty) empty.hidden = shown > 0;
  }
  f.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    f.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); });
    k = b.dataset.k; apply();
  });
  q.addEventListener('input', apply);
});

// 상담신청 폼 → Google Apps Script 웹앱
// 아래 주소를 배포한 Apps Script 웹앱 URL로 바꾸세요.
var FORM_ENDPOINT = 'https://script.google.com/macros/s/AKfycbxaoagS4pkJxpmfBo6OZoLDeF4rIpbGTmJ2icKtkDISWs852j1eWxEfBAb8zNCrdehcog/exec';
var form = document.getElementById('consult-form');
function aegisModal(title, html, onClose, busy) {
  var old = document.querySelector('.ag-modal'); if (old) old.remove();
  var m = document.createElement('div'); m.className = 'ag-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'ag-modal-t');
  m.innerHTML = '<div class="ag-box">' + (busy ? '<div class="ag-spin" aria-hidden="true"></div>' : '<button type="button" class="ag-x" aria-label="닫기">×</button>') + '<h3 id="ag-modal-t">' + title + '</h3><div class="ag-body">' + html + '</div></div>';
  document.body.appendChild(m);
  var prev = document.activeElement, ok = m.querySelector('.ag-x');
  function close() { m.remove(); document.removeEventListener('keydown', esc); if (onClose) onClose(); else if (prev && prev.focus) prev.focus(); }
  function esc(e) { if (e.key === 'Escape') close(); }
  if (busy) { m.setAttribute('aria-busy', 'true'); return; }
  ok.addEventListener('click', close); m.addEventListener('click', function (e) { if (e.target === m) close(); });
  document.addEventListener('keydown', esc); ok.focus();
}
if (form) {
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var msg = document.getElementById('form-msg');
    var miss = [], first = null;
    function need(ok, label, el) { if (!ok) { miss.push(label); if (!first) first = el; } }
    var nm = form.querySelector('#name'), ph = form.querySelector('#phone');
    need(nm.value.trim(), '성함', nm);
    need(ph.value.trim(), '연락처', ph);
    if (ph.value.trim() && !/^[0-9\-+\s()]{8,}$/.test(ph.value.trim())) { miss.push('연락처 (숫자로 정확히 입력)'); first = first || ph; }
    var types = form.querySelectorAll('input[name=type]');
    need([].some.call(types, function (b) { return b.checked; }), '상담 분야 (1개 이상 선택)', types[0]);
    var etc = form.querySelector('input[name=type][value=etc]'), etcT = form.querySelector('#type_etc');
    if (etc && etc.checked && etcT) need(etcT.value.trim(), '기타 분야 내용', etcT);
    var mth = form.querySelector('input[name=method]:checked');
    need(mth, '상담 방식', form.querySelector('input[name=method]'));
    var em = form.querySelector('#email');
    if (mth && mth.value === '이메일' && em) {
      need(em.value.trim(), '이메일 주소', em);
      if (em.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em.value.trim())) { miss.push('이메일 주소 (형식 확인)'); first = first || em; }
    }
    var ag = form.querySelector('input[name=agree_privacy]');
    need(ag && ag.checked, '개인정보 수집·이용 동의', ag);
    if (miss.length) {
      aegisModal('입력하지 않은 항목이 있습니다', '<p>아래 항목을 확인해 주세요.</p><ul>' + miss.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>',
        function () { if (first) { first.scrollIntoView({ block: 'center' }); try { first.focus({ preventScroll: true }); } catch (_) {} } });
      return;
    }
    var data = new FormData(form);
    var ty = [].map.call(form.querySelectorAll('input[name=type]:checked'), function (b) { var l = b.closest('label'); return l ? l.textContent.trim() : b.value; }).join(', ');
    data.delete('type');
    data.append('type', ty);
    data.append('page', location.href);
    var btn = form.querySelector('button[type=submit]');
    btn.disabled = true; if (msg) msg.textContent = '';
    aegisModal('제출 중입니다', '<p>잠시만 기다려 주세요.</p>', null, true);
    fetch(FORM_ENDPOINT, { method: 'POST', mode: 'no-cors', body: data })
      .then(function () {
        form.reset(); if (msg) msg.textContent = '';
        aegisModal('상담신청이 접수되었습니다', '<p>접수 순서대로 <strong>1~2영업일 이내</strong>(평일 10~18시)에 연락드리겠습니다.</p><p>급한 문의는 전화 주세요.</p><a class="ag-tel" href="tel:0260720526">02-6072-0526</a>');
      })
      .catch(function () {
        if (msg) msg.textContent = '';
        aegisModal('전송에 실패했습니다', '<p>잠시 후 다시 시도하시거나 전화로 문의해 주세요.</p><a class="ag-tel" href="tel:0260720526">02-6072-0526</a>');
      })
      .finally(function () { btn.disabled = false; });
  });
}

// 업무 분야 패널 점 내비게이션
var dots = document.querySelector('.dots');
if (dots) {
  var links = dots.querySelectorAll('a');
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      var id = e.target.id;
      var isArea = dots.querySelector('[data-for="' + id + '"]');
      dots.classList.toggle('hide', !isArea);
      links.forEach(function (a) { a.classList.toggle('on', a.dataset.for === id); });
    });
  }, { threshold: 0.55 });
  document.querySelectorAll('.panel').forEach(function (p) { io.observe(p); });
}

// 칼럼 오른쪽 목차: 현재 읽는 소제목 표시
var sideToc = document.querySelector('.side-toc');
if (sideToc) {
  var tocLinks = [].slice.call(sideToc.querySelectorAll('a'));
  var heads = tocLinks.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); }).filter(Boolean);
  function spy() {
    var cur = heads[0];
    heads.forEach(function (h) { if (h.getBoundingClientRect().top <= 140) cur = h; });
    tocLinks.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + cur.id); });
  }
  window.addEventListener('scroll', spy, { passive: true }); spy();
}

// 글쓴이 사진: 설명 문구 높이에 맞춰 4:5 비율로
function fitAuthor() {
  document.querySelectorAll('.author-photo').forEach(function (p) {
    if (window.innerWidth > 600) { p.style.height = ''; p.style.width = ''; return; }
    var h = p.parentNode.querySelector('.author-text').offsetHeight;
    p.style.height = h + 'px'; p.style.width = Math.round(h * 0.8) + 'px';
  });
}
window.addEventListener('load', fitAuthor); window.addEventListener('resize', fitAuthor); fitAuthor();

// 칼럼 공유하기: 기기 공유 창, 지원하지 않으면 링크 복사
(function () {
  var url = location.href.split('#')[0], title = document.title.split(' | ')[0];
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.sh-btn'); if (!b) return;
    var box = b.closest('.share'), msg = box.querySelector('.sh-msg');
    function say(m) { msg.textContent = m; clearTimeout(box._t); box._t = setTimeout(function () { msg.textContent = ''; }, 2500); }
    var mobile = window.matchMedia('(pointer:coarse)').matches || window.innerWidth <= 900;
    if (mobile && navigator.share) { navigator.share({ title: title, url: url }).catch(function () {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { say('링크를 복사했습니다. 원하는 곳에 붙여넣어 공유하세요.'); }, function () { prompt('아래 주소를 복사하세요', url); });
    else prompt('아래 주소를 복사하세요', url);
  });
})();

// 본문 복사·우클릭·드래그 방지 (.no-copy 영역)
(function () {
  function inBody(e) { return e.target.closest && e.target.closest('.no-copy'); }
  ['copy', 'cut', 'contextmenu', 'dragstart', 'selectstart'].forEach(function (t) {
    document.addEventListener(t, function (e) { if (inBody(e)) e.preventDefault(); });
  });
})();

// 서브내비 드롭다운: 항목 선택·바깥 클릭 시 닫기
(function () {
  document.addEventListener('click', function (e) {
    document.querySelectorAll('.sn-dd[open]').forEach(function (d) {
      if (!d.contains(e.target) || e.target.closest('.sn-dd a')) d.removeAttribute('open');
    });
  });
})();

// 성공사례·칼럼 목록: ?type=분야 로 들어오면 해당 필터 자동 선택
(function () {
  var t = new URLSearchParams(location.search).get('type');
  if (!t) return;
  var b = document.querySelector('.filter button[data-k="' + t + '"]');
  if (b) b.click();
})();

// 모바일: 업무 분야 수행 사례를 3개씩 보여 주고 순서대로 위로 롤링
(function () {
  if (!window.matchMedia('(max-width:600px)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var SHOW = 3, GAP = 8, DELAY = 1600;
  document.querySelectorAll('.pp-body .case-boxes').forEach(function (ul) {
    var cta = ul.querySelector('.case-cta');
    if (cta) { var w = document.createElement('ul'); w.className = 'case-cta-wrap'; w.appendChild(cta); ul.after(w); }
    var items = function () { return ul.querySelectorAll('li'); };
    if (items().length <= SHOW) return;
    var box = document.createElement('div'); box.className = 'case-roll';
    ul.parentNode.insertBefore(box, ul); box.appendChild(ul);
    function fit() { var h = 0, it = items(); for (var i = 0; i < SHOW; i++) h += it[i].offsetHeight + (i ? GAP : 0); box.style.height = h + 'px'; }
    fit(); window.addEventListener('resize', fit);
    var paused = false, timer;
    box.addEventListener('touchstart', function () { paused = true; }, { passive: true });
    box.addEventListener('touchend', function () { setTimeout(function () { paused = false; }, 1500); });
    function step() {
      if (paused || document.hidden) return;
      var first = items()[0], d = first.offsetHeight + GAP;
      ul.classList.remove('no-anim'); ul.style.transform = 'translateY(-' + d + 'px)';
      setTimeout(function () { ul.classList.add('no-anim'); ul.appendChild(first); ul.style.transform = ''; fit(); }, 440);
    }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { clearInterval(timer); if (e.isIntersecting) timer = setInterval(step, DELAY); });
    }, { threshold: 0.3 });
    io.observe(box);
  });
})();

// 업무 분야: 히어로 위에서는 투명 헤더, 스크롤하면 흰 헤더
(function () {
  if (!document.body.classList.contains('snap') && !document.body.classList.contains('hero-page')) return;
  var h = document.querySelector('.site-header'), hero = document.querySelector('.svc-hero'), btn = document.querySelector('.menu-btn');
  if (!h || !hero) return;
  function upd() { var solid = window.scrollY > hero.offsetHeight - 70 || (btn && btn.classList.contains('open')); h.classList.toggle('solid', !!solid); }
  window.addEventListener('scroll', upd, { passive: true }); if (btn) btn.addEventListener('click', function () { setTimeout(upd, 0); });
  upd();
})();

// 상담신청 선택지: :has 미지원 브라우저용 선택 표시
(function () {
  var opts = document.querySelectorAll('.opts input'); if (!opts.length) return;
  function sync() { opts.forEach(function (i) { i.closest('label').classList.toggle('on', i.checked); }); }
  document.addEventListener('change', function (e) { if (e.target.closest && e.target.closest('.opts')) sync(); });
  document.addEventListener('reset', function () { setTimeout(sync, 0); }); sync();
})();

// 상담신청: 방문상담 안내, 이메일 선택 시 이메일 입력, 분야 최소 1개 선택
(function () {
  var f = document.getElementById('consult-form'); if (!f) return;
  var note = f.querySelector('.visit-note'), ef = f.querySelector('.email-field'), email = f.querySelector('#email');
  function sync() {
    var m = (f.querySelector('input[name=method]:checked') || {}).value;
    if (note) note.hidden = m !== '방문';
    if (ef) { ef.hidden = m !== '이메일'; email.required = m === '이메일'; }
  }
  f.addEventListener('change', sync); f.addEventListener('reset', function () { setTimeout(sync, 0); }); sync();
  var boxes = f.querySelectorAll('input[name=type]');
  var first = boxes[0];
  function chk() { var ok = [].some.call(boxes, function (b) { return b.checked; }); first.setCustomValidity(ok ? '' : '분야를 하나 이상 선택해 주세요.'); }
  boxes.forEach(function (b) { b.addEventListener('change', chk); }); chk();
  f.addEventListener('reset', function () { setTimeout(chk, 0); });
  var q = new URLSearchParams(location.search).get('type');
  if (q) { var t = f.querySelector('input[name=type][value="' + q + '"]'); if (t) { t.checked = true; t.dispatchEvent(new Event('change', { bubbles: true })); } }
})();

// 상담신청: 분야 '기타' 선택 시 직접 입력란 표시
(function () {
  var f = document.getElementById('consult-form'); if (!f) return;
  var cb = f.querySelector('input[name=type][value=etc]'), box = f.querySelector('.etc-field'), ta = f.querySelector('#type_etc');
  if (!cb || !box) return;
  function sync() { box.hidden = !cb.checked; ta.required = cb.checked; if (cb.checked && document.activeElement === cb) ta.focus(); }
  cb.addEventListener('change', sync); f.addEventListener('reset', function () { setTimeout(sync, 0); }); sync();
})();

// 개인정보 동의 '보기' 펼치기
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('.ag-more'); if (!b) return;
  var d = document.getElementById(b.getAttribute('aria-controls')), open = d.hidden;
  d.hidden = !open; b.setAttribute('aria-expanded', open); b.textContent = open ? '닫기' : '보기';
});

// 푸터 사업자정보 펼치기
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('.f-biz-btn'); if (!b) return;
  var d = document.getElementById('f-biz'), open = d.hidden;
  d.hidden = !open; b.setAttribute('aria-expanded', open);
});
(function(){document.querySelectorAll('.fx-row').forEach(function(row){var b=row.querySelector('.fx-btn'),box=b&&document.getElementById(b.getAttribute('aria-controls'));if(!box)return;
function t(){var o=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',o);box.hidden=!o;row.classList.toggle('open',o);}
row.addEventListener('click',function(e){if(e.target.closest('.fx-btn')&&e.detail===0)return;t();});
b.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();t();}});});})();
(function(){var tabs=[].slice.call(document.querySelectorAll('.pt-tab'));if(!tabs.length)return;
function sel(t,focus){tabs.forEach(function(x){var on=x===t;x.setAttribute('aria-selected',on);x.tabIndex=on?0:-1;var p=document.getElementById(x.getAttribute('aria-controls'));if(p)p.hidden=!on;});if(focus)t.focus();}
tabs.forEach(function(t,i){t.addEventListener('click',function(){sel(t);});t.addEventListener('keydown',function(e){var k=e.key,n=null;if(k==='ArrowRight')n=tabs[(i+1)%tabs.length];else if(k==='ArrowLeft')n=tabs[(i-1+tabs.length)%tabs.length];else if(k==='Home')n=tabs[0];else if(k==='End')n=tabs[tabs.length-1];if(n){e.preventDefault();sel(n,true);}});});
var h=location.hash.slice(1);if(h){var t=document.getElementById('tab-'+h);if(t){sel(t);}}})();
(function(){var mq=window.matchMedia('(max-width:760px)');if(!mq.matches||!document.body.classList.contains('home-snap'))return;document.querySelectorAll('.case-slider').forEach(function(el){el.dataset.mobile='1';var vp=el.querySelector('.cs-viewport'),nav=el.querySelector('.cs-nav'),sec=el.closest('section'),head=sec&&sec.querySelector('.pc-head'),more=head&&head.querySelector('.pc-more');var items=el.querySelectorAll('.cp-item, .cs-slide:not(.cp-slide)');if(head&&nav){if(items.length>1)head.appendChild(nav);else nav.hidden=true;}if(more){var a=document.createElement('a');a.className='pc-all-m';a.href=more.getAttribute('href');a.textContent=more.textContent;el.after(a);}function step(d){var w=items[0]?items[0].getBoundingClientRect().width+14:vp.clientWidth;vp.scrollBy({left:d*w,behavior:'smooth'});}if(nav){nav.querySelector('.cs-prev').onclick=function(){step(-1)};nav.querySelector('.cs-next').onclick=function(){step(1)};}});})();
(function(){document.querySelectorAll('.case-slider').forEach(function(el){if(el.dataset.mobile)return;var tr=el.querySelector('.cs-track'),n=tr.children.length,i=0,t,ms=+el.dataset.interval||5000;if(n<2){var nv=el.querySelector('.cs-nav');if(nv)nv.hidden=true;return;}
function go(k){i=(k+n)%n;tr.style.transform='translateX('+(-100*i)+'%)';}
function play(){stop();if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)t=setInterval(function(){go(i+1)},ms);}
function stop(){clearInterval(t);}
el.querySelector('.cs-prev').onclick=function(){go(i-1);play();};el.querySelector('.cs-next').onclick=function(){go(i+1);play();};
el.addEventListener('mouseenter',stop);el.addEventListener('mouseleave',play);el.addEventListener('focusin',stop);el.addEventListener('focusout',play);
var sx=null;el.addEventListener('touchstart',function(e){sx=e.touches[0].clientX;stop();},{passive:true});el.addEventListener('touchend',function(e){if(sx!==null){var d=e.changedTouches[0].clientX-sx;if(Math.abs(d)>40)go(i+(d<0?1:-1));sx=null;}play();});
play();});})();

// 목록(스레드) 보기 전환
document.querySelectorAll('.lv').forEach(function (lv) {
  var sw = lv.parentNode.querySelector('.view-sw'); if (!sw) return;
  var key = 'aegis-view';
  function set(v) {
    lv.dataset.view = v;
    sw.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === v); });
    try { localStorage.setItem(key, v); } catch (e) {}
  }
  var mob = window.matchMedia('(max-width:760px)');
  lv.dataset.view = 'card'; // 보기 전환 버튼 숨김: 항상 카드 보기
  sw.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) set(b.dataset.v); });
  lv.querySelectorAll('.th-h').forEach(function (h) {
    h.addEventListener('click', function () {
      var g = h.parentNode, open = g.classList.toggle('closed');
      h.setAttribute('aria-expanded', open ? 'false' : 'true');
    });
  });
  function counts() {
    lv.querySelectorAll('.th-g').forEach(function (g) {
      var n = g.querySelectorAll('.th-row:not([hidden])').length;
      var el = g.querySelector('.th-n'); if (el.textContent != n) el.textContent = n;
      if (g.hidden !== (n === 0)) g.hidden = n === 0;
    });
  }
  new MutationObserver(function (ms) {
    if (ms.some(function (m) { return m.target.classList && m.target.classList.contains('th-row'); })) counts();
  }).observe(lv, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
});

/* 글자 크기 조절: 칼럼·성공사례 본문 (브라우저에 기억) */
(function(){
 var art=document.querySelector('article.col-main.prose'); if(!art) return;
 var row=art.querySelector('.page-head .meta-row'); if(!row) return;
 var steps=[0.85,1,1.12,1.25,1.4], KEY='aegis-fs2', i=1;
 try{ var v=parseInt(localStorage.getItem(KEY),10); if(v>=0&&v<steps.length) i=v; }catch(e){}
 var box=document.createElement('div'); box.className='fs-ctrl'; box.setAttribute('role','group'); box.setAttribute('aria-label','글자 크기');
 box.innerHTML='<button type="button" class="fs-dn" aria-label="글자 작게">가−</button><button type="button" class="fs-up" aria-label="글자 크게">가+</button>';
 var share=row.querySelector('.share'), wrap=document.createElement('div'); wrap.className='meta-tools';
 if(share){ row.insertBefore(wrap,share); wrap.appendChild(box); wrap.appendChild(share); } else { row.appendChild(box); }
 var dn=box.querySelector('.fs-dn'), up=box.querySelector('.fs-up');
 function apply(){
  art.setAttribute('data-fs',i); art.style.setProperty('--fs-zoom',steps[i]);
  dn.disabled=i===0; up.disabled=i===steps.length-1;
  try{ localStorage.setItem(KEY,i); }catch(e){}
 }
 dn.addEventListener('click',function(){ if(i>0){ i--; apply(); } });
 up.addEventListener('click',function(){ if(i<steps.length-1){ i++; apply(); } });
 apply();
})();

// 상속세 페이지: 단계별 기한 계산·체크
(function () {
  var box = document.getElementById('ss-time'); if (!box) return;
  var KEY = 'aegis-ss';
  var st = {}; try { st = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function addM(d, n) { var r = new Date(d.getFullYear(), d.getMonth() + n, 1); var last = new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate(); r.setDate(Math.min(d.getDate(), last)); return r; }
  function endOf(y, m) { return new Date(y, m + 1, 0); }
  function fmt(d) { return d.getFullYear() + '. ' + (d.getMonth() + 1) + '. ' + d.getDate() + '.까지'; }
  var dateIn = document.getElementById('ss-date'), fr = document.getElementById('ss-foreign');
  var pick = document.getElementById('ss-pick'), cal = box.querySelector('.ss-cal');
  function mask(v) { var d = v.replace(/\D/g, '').slice(0, 8); return d.length > 6 ? d.slice(0, 4) + '-' + d.slice(4, 6) + '-' + d.slice(6) : d.length > 4 ? d.slice(0, 4) + '-' + d.slice(4) : d; }
  function valid(v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v); if (!m) return false; var d = new Date(+m[1], +m[2] - 1, +m[3]); return d.getMonth() === +m[2] - 1 && d.getDate() === +m[3]; }
  dateIn.addEventListener('input', function () { dateIn.value = mask(dateIn.value); dateIn.classList.remove('bad'); if (dateIn.value.length === 10 && valid(dateIn.value)) fill(); });
  dateIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); fill(); } });
  if (cal && pick) {
    cal.addEventListener('click', function () { if (valid(dateIn.value)) pick.value = dateIn.value; try { pick.showPicker(); } catch (e) { pick.focus(); pick.click(); } });
    pick.addEventListener('change', function () { if (pick.value) { dateIn.value = pick.value; fill(); } });
  }
  function fill() {
    var v = dateIn.value, mo = fr.checked ? 9 : 6;
    if (v && !valid(v)) { dateIn.classList.add('bad'); return; }
    box.querySelectorAll('.ss-mo').forEach(function (e) { e.textContent = mo; });
    var due = box.querySelectorAll('.ss-due');
    if (!v) { due.forEach(function (e) { e.textContent = ''; }); return; }
    var p = v.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]);
    var file = endOf(d.getFullYear(), d.getMonth() + mo);
    var nx = new Date(file.getFullYear(), file.getMonth(), file.getDate() + 1);
    var split = addM(nx, 9); split.setDate(split.getDate() - 1);
    var dec = addM(file, 9);
    var map = { d0: d.getFullYear() + '. ' + (d.getMonth() + 1) + '. ' + d.getDate() + '.', m1: fmt(addM(d, 1)), m3: fmt(addM(d, 3)), m6: fmt(addM(d, 6)), file: fmt(file), split: fmt(split), dec: fmt(dec) };
    box.querySelectorAll('.ss-steps>li').forEach(function (li) { li.querySelector('.ss-due').textContent = map[li.dataset.k] || ''; });
    box.querySelectorAll('.tk').forEach(function (t) { t.querySelector('.tk-d').textContent = (map[t.dataset.k] || '').replace('까지', ''); });
    st.date = v; st.foreign = fr.checked; save();
  }
  var track = box.querySelector('.ss-track'), lis = box.querySelectorAll('.ss-steps>li');
  function show(k) {
    lis.forEach(function (li) { li.classList.toggle('on', li.dataset.k === k); });
    track.querySelectorAll('.tk').forEach(function (t) { var on = t.dataset.k === k; t.classList.toggle('on', on); t.setAttribute('aria-selected', on); });
  }
  if (track) {
    box.classList.add('ss-tl');
    lis.forEach(function (li) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'tk' + (li.classList.contains('ss-key') ? ' tk-key' : ''); b.dataset.k = li.dataset.k; b.setAttribute('role', 'tab');
      b.innerHTML = '<span class="tk-dot"></span><span class="tk-t"></span><span class="tk-s"></span><span class="tk-d"></span>';
      b.querySelector('.tk-t').textContent = li.dataset.t; b.querySelector('.tk-s').textContent = li.dataset.s;
      b.addEventListener('click', function () { show(li.dataset.k); });
      track.appendChild(b);
    });
    show('d0');
  }
  lis.forEach(function (li) {
    var c = li.querySelector('.ss-done input'), k = li.dataset.k;
    if (!c) return;
    st.done = st.done || {};
    function mark() { li.classList.toggle('done', c.checked); var t = track && track.querySelector('.tk[data-k="' + k + '"]'); if (t) t.classList.toggle('done', c.checked); }
    if (st.done[k]) c.checked = true;
    mark();
    c.addEventListener('change', function () { mark(); st.done[k] = c.checked; save(); });
  });
  if (st.date) { dateIn.value = st.date; fr.checked = !!st.foreign; fill(); }
  document.getElementById('ss-fill').addEventListener('click', fill);
  fr.addEventListener('change', fill);
})();

// 본문 이미지 확대 보기 (.col-fig 등 본문 그림)
(function () {
  var imgs = document.querySelectorAll('.prose figure:not(.col-cover) img');
  if (!imgs.length) return;
  var box = document.createElement('div');
  box.className = 'lb';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', '이미지 크게 보기');
  box.hidden = true;
  box.innerHTML = '<button type="button" class="lb-x" aria-label="닫기">×</button><div class="lb-sc"><img alt=""></div><p class="lb-tip">이미지를 누르면 원본 크기로 볼 수 있습니다</p>';
  document.body.appendChild(box);
  var big = box.querySelector('img'), sc = box.querySelector('.lb-sc'), last = null, pushed = false;
  function open(img) {
    last = img;
    big.src = img.currentSrc || img.src;
    big.alt = img.alt || '';
    box.classList.remove('lb-full');
    box.hidden = false;
    document.documentElement.classList.add('lb-on');
    box.querySelector('.lb-x').focus();
    try { history.pushState({ lb: 1 }, ''); pushed = true; } catch (e) { pushed = false; }
  }
  function close(fromPop) {
    if (box.hidden) return;
    box.hidden = true;
    document.documentElement.classList.remove('lb-on');
    if (pushed && !fromPop) { pushed = false; try { history.back(); } catch (e) {} }
    pushed = false;
    if (last) last.focus();
  }
  imgs.forEach(function (img) {
    img.classList.add('lb-zoomable');
    img.setAttribute('tabindex', '0');
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', (img.alt ? img.alt + ' - ' : '') + '크게 보기');
    img.addEventListener('click', function () { open(img); });
    img.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(img); } });
  });
  big.addEventListener('click', function (e) {
    e.stopPropagation();
    var full = box.classList.toggle('lb-full');
    if (full) { sc.scrollLeft = (sc.scrollWidth - sc.clientWidth) / 2; }
  });
  box.addEventListener('click', function (e) { if (e.target === box || e.target === sc) close(); });
  box.querySelector('.lb-x').addEventListener('click', function () { close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  window.addEventListener('popstate', function () { close(true); });
})();

// 홈 첫 화면 스크롤 유도 화살표
(function () {
  var b = document.querySelector('.hh-scroll');
  if (!b) return;
  var hero = b.closest('section');
  b.addEventListener('click', function () {
    var next = hero && hero.nextElementSibling;
    if (next) next.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  function upd() { b.classList.toggle('is-hidden', window.scrollY > 40); }
  window.addEventListener('scroll', upd, { passive: true });
  upd();
})();
