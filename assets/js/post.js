// 글 쪽에만 쓴다: 소제목이 셋 이상이면 차례를 만들고, 코드 칸에 언어 이름과 복사 단추를 단다.
(() => {
  const page = document.querySelector('.page');
  const prose = page.querySelector('.prose');
  const heads = [...prose.querySelectorAll('h2')];
  if (heads.length > 2) {
    const toc = document.createElement('details');
    toc.className = 'toc';
    toc.innerHTML = '<summary>이 글의 차례</summary><ol></ol>';
    const links = heads.map((h, i) => {
      h.id ||= `part-${i + 1}`;
      const a = document.createElement('a');
      a.href = `#${encodeURIComponent(h.id)}`;
      a.textContent = h.textContent;
      const li = document.createElement('li');
      li.append(a);
      toc.lastChild.append(li);
      return a;
    });
    prose.before(toc);
    page.classList.add('has-toc');
    const wide = matchMedia('(min-width: 73rem)');
    const fit = () => { toc.open = wide.matches; };
    fit();
    wide.addEventListener('change', fit);
    const spy = new IntersectionObserver((seen) => {
      for (const e of seen) {
        if (e.isIntersecting) links.forEach((a, i) => (heads[i] === e.target ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
      }
    }, { rootMargin: '0px 0px -70% 0px' });
    heads.forEach((h) => spy.observe(h));
  }

  for (const pre of prose.querySelectorAll('pre')) {
    const box = pre.closest('.highlighter-rouge') || pre;
    const lang = (box.className.match(/language-(\w+)/) || [])[1] || '';
    const bar = document.createElement('div');
    bar.className = 'code-bar';
    bar.innerHTML = '<span></span><button type="button">복사</button>';
    bar.firstChild.textContent = { console: '터미널', bash: '터미널', python: '파이썬', js: '자바스크립트', plaintext: '실행 결과' }[lang] || lang;
    const btn = bar.lastChild;
    btn.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(pre.innerText); btn.textContent = '복사했어요'; }
      catch { btn.textContent = '복사가 막혔어요'; }
      setTimeout(() => { btn.textContent = '복사'; }, 1600);
    });
    if (box === pre) pre.before(bar); else box.prepend(bar);
  }
})();
