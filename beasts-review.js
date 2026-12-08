'use strict';
// Design-only catalogue. Combat and absorption scenes are supplied by the stage renderer.
(() => {
  const beasts = [
    { name: '현무', realm: '생사경', power: '방어·반격', skill: '현무반천', description: '공격을 받아낸 뒤 모은 힘을 되돌린다.', color: '#78c5b0' },
    { name: '기린', realm: '생사경', power: '회복·정화', skill: '기린정명', description: '정수의 빛으로 상처와 탁기를 씻는다.', color: '#d8ba79' },
    { name: '청룡', realm: '자연경', power: '뇌격·어검', skill: '청룡뇌검', description: '번개를 두른 검으로 적을 꿰뚫는다.', color: '#78b8e0' },
    { name: '봉황', realm: '자연경', power: '화염·재생', skill: '봉황겁화', description: '불길로 적을 삼키고 생기를 되찾는다.', color: '#ec8b65' }
  ];
  window.beastReviewData = beasts;

  function mount() {
    if (!window.designReady) { window.setTimeout(mount, 80); return; }
    const nav = document.querySelector('nav');
    const aside = document.querySelector('aside');
    if (!nav || !aside || document.getElementById('beasts')) return;

    const navButton = document.createElement('button');
    navButton.dataset.tab = 'beasts';
    navButton.textContent = '신수 도감';
    navButton.onclick = () => window.tab('beasts');
    nav.append(navButton);

    const panel = document.createElement('section');
    panel.id = 'beasts';
    panel.className = 'tab-panel';
    panel.hidden = true;
    panel.innerHTML = `<div class="panel-head"><h2>신수 도감</h2></div>
      <p class="beast-path">토벌 → 정수 흡수 → 무공 계승</p>
      <p class="beast-note">연출 미리보기 · 실제 성장에 반영되지 않음</p>
      <div class="beast-cards">${beasts.map((beast, index) => `<article class="beast-card" style="--beast-color:${beast.color}">
        <div class="beast-art" role="img" aria-label="${beast.name} 원화" data-beast-art="${index}"></div>
        <div class="beast-info"><small>${beast.realm} · ${beast.power}</small><h3>${beast.name}</h3><strong>${beast.skill}</strong><p>${beast.description}</p>
        <div class="beast-actions"><button data-beast-scene="hunt" data-beast-index="${index}">토벌 연출</button><button data-beast-scene="absorb" data-beast-index="${index}">흡수 연출</button><button data-beast-scene="ability" data-beast-index="${index}">능력 연출</button></div></div>
      </article>`).join('')}</div><p id="beastStatus" role="status" aria-live="polite"></p>`;
    aside.append(panel);

    const assetPath = 'assets/beasts-v1.webp';
    const assetUrl = (window.DESIGN_ASSETS || {})[assetPath] || assetPath;
    const atlas = new Image();
    atlas.onload = () => panel.querySelectorAll('[data-beast-art]').forEach((art, index) => {
      art.style.backgroundImage = `url("${assetUrl}")`;
      art.style.backgroundPosition = `${index * 100 / 3}% center`;
      art.classList.add('loaded');
    });
    atlas.onerror = () => panel.querySelectorAll('[data-beast-art]').forEach((art, index) => { art.textContent = beasts[index].name; });
    atlas.src = assetUrl;

    panel.querySelectorAll('[data-beast-scene]').forEach(button => {
      button.onclick = () => {
        const status = document.getElementById('beastStatus');
        if (typeof window.playBeastScene !== 'function') {
          status.textContent = '신수 연출 준비 중';
          return;
        }
        const index = Number(button.dataset.beastIndex);
        window.playBeastScene(button.dataset.beastScene, index);
        status.textContent = beasts[index].name + ' · ' + button.textContent;
        panel.querySelectorAll('.beast-card').forEach((card, cardIndex) => card.classList.toggle('selected', cardIndex === index));
      };
    });
    window.beastReviewReady = true;
  }
  mount();
})();
