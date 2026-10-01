// 圣山契约行会:复制键、约法语言与判决书视图两组分段切换、顶栏阴影、目录高亮
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 首页题字:字形下载好再开始淡入,一出现就是最终的字
  var hero = document.querySelector('.hero-in');
  if (hero) {
    var go = function () { root.classList.add('fx'); };
    if (document.fonts && document.fonts.load) {
      Promise.all([].map.call(hero.querySelectorAll('.eyebrow,.gname'), function (n) {
        var s = getComputedStyle(n);
        return document.fonts.load(s.fontStyle + ' ' + s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily, n.textContent);
      })).then(go, go);
    } else go();
  }

  // 复制:成功时图标换成对勾,上方浮出「已复制」;剪贴板不可用时退回选中复制
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.cpb'); if (!b) return;
    var v = b.getAttribute('data-v');
    function done() { b.classList.add('ok'); clearTimeout(b._t); b._t = setTimeout(function () { b.classList.remove('ok'); }, 1600); }
    function fallback() {
      var t = document.createElement('textarea'); t.value = v; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      try { if (document.execCommand('copy')) done(); } catch (_) {}
      document.body.removeChild(t);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v).then(done, fallback); else fallback();
  });

  // 分段切换的滑块:移到选中项下面
  function place(seg, animate) {
    var th = seg.querySelector('.seg-th'), on = seg.querySelector('[aria-checked="true"]');
    if (!th || !on) return;
    if (!animate) seg.classList.remove('ready');
    th.style.width = on.offsetWidth + 'px';
    th.style.transform = 'translateX(' + on.offsetLeft + 'px)';
    if (!animate) { void th.offsetWidth; seg.classList.add('ready'); }
    var l = on.offsetLeft, r = l + on.offsetWidth;
    if (l < seg.scrollLeft || r > seg.scrollLeft + seg.clientWidth) seg.scrollTo({ left: l - 24, behavior: animate && !reduce ? 'smooth' : 'auto' });
  }
  function mark(seg, attr, val) {
    seg.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-checked', b.getAttribute(attr) === val ? 'true' : 'false'); });
  }
  // 换内容:淡出、换、淡入
  function swap(box, fn) {
    if (!box || reduce) { fn(); return; }
    box.classList.add('swap-out');
    setTimeout(function () { fn(); requestAnimationFrame(function () { box.classList.remove('swap-out'); }); }, 150);
  }

  function init() {
    var top = document.querySelector('.top');
    function onScroll() { if (top) top.classList.toggle('scrolled', window.scrollY > 8); }
    onScroll(); window.addEventListener('scroll', onScroll, { passive: true });

    // 约法:六种语言
    var cov = document.querySelector('.cov');
    var cseg = cov && cov.querySelector('.cov-h .seg');
    if (cseg) {
      mark(cseg, 'data-set-cl', root.dataset.cl);
      place(cseg, false);
      cseg.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-set-cl]'); if (!b) return;
        var l = b.getAttribute('data-set-cl'); if (l === root.dataset.cl) return;
        // 记下读到哪一条,换语言后停在同一条
        var keep = null, y = (parseFloat(getComputedStyle(root).scrollPaddingTop) || 90);
        var vis = cov.querySelector('.ctx[data-l="' + root.dataset.cl + '"]');
        if (vis && window.scrollY > 200) {
          var els = vis.querySelectorAll('[id]');
          for (var i = 0; i < els.length; i++) { if (els[i].getBoundingClientRect().top >= y - 4) { keep = els[i].id; break; } }
        }
        mark(cseg, 'data-set-cl', l); place(cseg, true);
        swap(cov, function () {
          root.dataset.cl = l;
          try { localStorage.setItem('akz.cl', l); } catch (_) {}
          try { var u = new URL(location.href); u.searchParams.set('l', l); history.replaceState(null, '', u); } catch (_) {}
          if (keep) {
            var t = cov.querySelector('.ctx[data-l="' + l + '"] [id="' + keep + '"]');
            if (t) window.scrollTo(0, t.getBoundingClientRect().top + window.scrollY - y);
          }
          spy();
        });
      });
    }

    // 目录:读到哪一节,哪一节点亮
    var spyItems = [];
    function spy() {
      if (!cov) return;
      var toc = cov.querySelector('.toc[data-l="' + root.dataset.cl + '"]'); if (!toc) return;
      var links = toc.querySelectorAll('a'), y = 120, cur = null;
      links.forEach(function (a) {
        var t = cov.querySelector('.ctx[data-l="' + root.dataset.cl + '"] [id="' + a.getAttribute('href').slice(1) + '"]');
        if (t && t.getBoundingClientRect().top < y) cur = a;
      });
      cov.querySelectorAll('.toc a.on').forEach(function (a) { if (a !== cur) a.classList.remove('on'); });
      if (cur) cur.classList.add('on');
    }
    if (cov) { spy(); window.addEventListener('scroll', function () { requestAnimationFrame(spy); }, { passive: true }); }
    // 目录里的链接只在本语言的正文里找
    if (cov) cov.addEventListener('click', function (e) {
      var a = e.target.closest('.toc a, .cn'); if (!a) return;
      var id = a.getAttribute('href').slice(1);
      var t = cov.querySelector('.ctx[data-l="' + root.dataset.cl + '"] [id="' + id + '"]'); if (!t) return;
      e.preventDefault();
      t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      try { history.replaceState(null, '', location.pathname + location.search + '#' + id); } catch (_) {}
    });
    // 带 # 打开时,跳到本语言里的那一条
    if (cov && location.hash.length > 1) {
      var t0 = cov.querySelector('.ctx[data-l="' + root.dataset.cl + '"] [id="' + location.hash.slice(1) + '"]');
      if (t0) setTimeout(function () { t0.scrollIntoView({ block: 'start' }); }, 0);
    }

    // 判决书:全部 / 按判官
    var rseg = document.querySelector('.seg [data-set-rv]');
    rseg = rseg && rseg.closest('.seg');
    if (rseg) {
      var box = document.querySelector('.rvs');
      mark(rseg, 'data-set-rv', root.dataset.rv);
      place(rseg, false);
      rseg.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-set-rv]'); if (!b) return;
        var v = b.getAttribute('data-set-rv'); if (v === root.dataset.rv) return;
        mark(rseg, 'data-set-rv', v); place(rseg, true);
        swap(box, function () {
          root.dataset.rv = v;
          try { history.replaceState(null, '', location.pathname + location.search + (v === 'judge' ? '#by-judge' : '')); } catch (_) {}
        });
      });
      if (/^#j-/.test(location.hash)) { var tj = document.getElementById(location.hash.slice(1)); if (tj) setTimeout(function () { tj.scrollIntoView({ block: 'start' }); }, 0); }
    }

    // 行会页与判决书页:左边目录随读到的那一节点亮
    var docs = document.querySelectorAll('.docpage .cov-grid');
    function dspy() {
      docs.forEach(function (g) {
        if (!g.offsetParent || g.getAttribute('data-spy') === 'on') return;
        var cur = null;
        g.querySelectorAll('.toc li a').forEach(function (a) {
          var t = document.getElementById(a.getAttribute('href').slice(1));
          if (t && t.getBoundingClientRect().top < 140) cur = a;
        });
        g.querySelectorAll('.toc a.on').forEach(function (a) { if (a !== cur) a.classList.remove('on'); });
        if (cur) cur.classList.add('on');
      });
    }
    if (docs.length) {
      dspy();
      window.addEventListener('scroll', function () { requestAnimationFrame(dspy); }, { passive: true });
      document.addEventListener('click', function (e) { if (e.target.closest('[data-set-rv]')) setTimeout(dspy, 400); });
    }

    // 行会页:哪一节跨过视窗正中线,哪一节淡入、目录里那一项点亮;离开时淡出(照 kaptonia.github.io 原理页)
    var gsecs = document.querySelectorAll('.gsec');
    if (gsecs.length) {
      var gtoc = document.querySelector('[data-spy="on"] .toc');
      function lightToc() {
        if (!gtoc) return;
        var on = document.querySelector('.gsec.on');
        gtoc.querySelectorAll('li a').forEach(function (a) { a.classList.toggle('on', !!on && a.getAttribute('href') === '#' + on.id); });
      }
      if ('IntersectionObserver' in window && !reduce) {
        var sio = new IntersectionObserver(function (es) {
          es.forEach(function (e) { e.target.classList.toggle('on', e.isIntersecting); });
          lightToc();
        }, { rootMargin: '-50% 0px -50% 0px' });
        gsecs.forEach(function (x) { sio.observe(x); });
      } else { gsecs.forEach(function (x) { x.classList.add('on'); }); }
    }

    // 首页:按钮一组、经文一组,各自进入视野时淡入一次
    var groups = document.querySelectorAll('.rg');
    if (groups.length) {
      if ('IntersectionObserver' in window && !reduce) {
        // 每组按自己的下沿线触发:按钮一露头就淡入,经文要滑到视野上部三分之二才淡入,两段分得开
        groups.forEach(function (g) {
          var io = new IntersectionObserver(function (es) {
            es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.disconnect(); } });
          }, { rootMargin: '0px 0px ' + (g.getAttribute('data-rm') || '-12%') + ' 0px', threshold: 0 });
          io.observe(g);
        });
      } else groups.forEach(function (g) { g.classList.add('in'); });
    }

    // 字体到齐、窗口改变时,滑块重新对位
    function replace() { document.querySelectorAll('.seg').forEach(function (s) { place(s, false); }); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(replace);
    window.addEventListener('resize', replace);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
