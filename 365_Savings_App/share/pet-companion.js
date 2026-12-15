/**
 * 365 存款挑戰（分享版）— 互動存錢小寵物模組（支援 A 橘貓 / B 水豚 / C 像素小豬自由切換）
 * 特色：
 * 1. 三種風格主題即時切換（暗夜紫金橘貓 / 奶油治癒水豚 / 粉紫復古電子雞小豬）
 * 2. 寵物會在舞台上自己左右悠閒散步與自動轉身，點擊或按互動按鈕會跳躍＋噴粒子＋播音效
 * 3. 自動記憶選擇的寵物與親密度，每次完成存款獎勵親密度 +5
 */
(function () {
  const STORAGE_PET_KEY = 'savings365_share_pet_type';
  const STORAGE_HEARTS_KEY = 'savings365_share_pet_hearts';

  const PET_CONFIGS = {
    a: {
      id: 'a',
      tabLabel: '🐱 橘貓',
      name: '招財橘貓',
      petBtn: '🐾 摸摸',
      playBtn: '🎲 玩耍',
      feedBtn: '🪙 餵金幣',
      themeClass: 'pet-theme-cat',
      defaultSpeech: '摸摸我！今天存錢嗎？',
      sprites: {
        idle: './pets/cat_idle.png',
        happy: './pets/cat_happy.png',
        play: './pets/cat_play.png'
      },
      petParticles: ['💕', '❤️', '✨'],
      playParticles: ['🧶', '✨', '⭐'],
      petSpeeches: [
        '呼嚕～好舒服 💕',
        '再摸就幫你招財！',
        '主人好棒，愛你 ❤️',
        '蹭蹭～今天存錢嗎？',
        '我是你的招財橘貓！'
      ],
      playSpeeches: [
        '🧶 撲到毛線球啦！',
        '✨ 翻肚皮滾來滾去～',
        '🎲 去抽今日幸運金！',
        '🐾 抓到閃亮星星！',
        '🪙 玩累了～餵金幣！'
      ]
    },
    b: {
      id: 'b',
      tabLabel: '🦫 水豚',
      name: '水豚君',
      petBtn: '🍊 戳橘子',
      playBtn: '🎲 玩耍',
      feedBtn: '🪙 投幣',
      themeClass: 'pet-theme-capy',
      defaultSpeech: '慢慢存也很棒喔～',
      sprites: {
        idle: './pets/capy_idle.png',
        happy: './pets/capy_happy.png',
        play: './pets/capy_play.png'
      },
      petParticles: ['🍊', '💕', '✨'],
      playParticles: ['🍊', '🪙', '⭐'],
      petSpeeches: [
        '橘子穩穩的～好放鬆 🍊',
        '慢慢存，不著急喔 💕',
        '摸摸頭最療癒了～',
        '今天也要開開心心 ✨',
        '泡湯存錢最享受啦！'
      ],
      playSpeeches: [
        '🍊 拋接橘子成功！',
        '✨ 頂著金幣轉一圈～',
        '🪙 滾來滾去撿金幣！',
        '🎲 今天運氣超好喔！',
        '🦫 玩得好開心～投幣吧'
      ]
    },
    c: {
      id: 'c',
      tabLabel: '🐷 小豬',
      name: '像素小豬',
      petBtn: '👋 摸頭',
      playBtn: '🎲 玩耍',
      feedBtn: '🪙 餵食',
      themeClass: 'pet-theme-pig',
      defaultSpeech: '呼嚕～給我吃金幣！',
      sprites: {
        idle: './pets/pig_idle.png',
        happy: './pets/pig_happy.png',
        play: './pets/pig_play.png'
      },
      petParticles: ['💖', '❤️', '✨'],
      playParticles: ['🪙', '⭐', '💎'],
      petSpeeches: [
        '哼哼～摸頭最開心 💖',
        '像素愛心送給你 ❤️',
        '存越多我越圓潤喔！',
        '主人今天也要加油 ✨',
        '電子雞小豬報到！'
      ],
      playSpeeches: [
        '🪙 跳起來接住金幣！',
        '⭐ 獲得雙倍好心情！',
        '🎲 搖一搖抽幸運數字！',
        '🐷 蹦蹦跳跳超開心～',
        '💎 肚子餓了快餵食！'
      ]
    }
  };

  let currentPetId = localStorage.getItem(STORAGE_PET_KEY) || 'a';
  if (!PET_CONFIGS[currentPetId]) currentPetId = 'a';
  let hearts = parseInt(localStorage.getItem(STORAGE_HEARTS_KEY) || '0', 10) || 0;
  let currentMood = 'idle';
  let walkPausedUntil = 0;
  let walkPosPct = 50;
  let walkDir = 1;

  function savePetState() {
    localStorage.setItem(STORAGE_PET_KEY, currentPetId);
    localStorage.setItem(STORAGE_HEARTS_KEY, String(hearts));
  }

  function injectStyles() {
    if (document.getElementById('share-pet-companion-style')) return;
    const style = document.createElement('style');
    style.id = 'share-pet-companion-style';
    style.textContent = `
      .pet-companion-card {
        border-radius: 22px;
        padding: 14px;
        margin-bottom: 14px;
        position: relative;
        overflow: hidden;
        transition: background 0.3s ease, border-color 0.3s ease;
      }
      /* A: 暗夜紫金招財橘貓 */
      .pet-theme-cat {
        background: linear-gradient(135deg, rgba(21,19,50,0.96), rgba(34,29,74,0.94));
        border: 1.5px solid rgba(124,106,255,0.65);
        color: #f1f5f9;
        box-shadow: 0 8px 22px rgba(124,106,255,0.22);
      }
      .pet-theme-cat .pet-stage {
        background: radial-gradient(ellipse at bottom, rgba(124,106,255,0.2), rgba(11,11,26,0.28) 75%);
      }
      .pet-theme-cat .pet-action-btn {
        border: 1px solid rgba(124,106,255,0.65);
        background: rgba(46,42,92,0.92);
        color: #f8fafc;
      }
      .pet-theme-cat .pet-action-btn.primary-feed {
        border-color: rgba(196,181,253,0.9);
        background: linear-gradient(90deg, #7c5cff, #9b6bff);
        color: #ffffff;
        box-shadow: 0 4px 12px rgba(124,92,255,0.45);
      }
      /* B: 奶油暖金治癒水豚 */
      .pet-theme-capy {
        background: linear-gradient(135deg, #fff8ee, #ffecd2);
        border: 1.5px solid #f0b86e;
        color: #4a3525;
        box-shadow: 0 8px 22px rgba(240,184,110,0.28);
      }
      .pet-theme-capy .pet-stage {
        background: radial-gradient(ellipse at bottom, rgba(246,166,35,0.18), rgba(255,255,255,0.55) 75%);
      }
      .pet-theme-capy .pet-switcher {
        background: rgba(180,120,60,0.12);
      }
      .pet-theme-capy .pet-switch-btn {
        color: #6b4c35;
      }
      .pet-theme-capy .pet-switch-btn.active {
        background: #f59e0b;
        color: #ffffff;
      }
      .pet-theme-capy .pet-action-btn {
        border: 1px solid #eab36e;
        background: #ffffff;
        color: #5c3d24;
      }
      .pet-theme-capy .pet-action-btn.primary-feed {
        border-color: #d97706;
        background: linear-gradient(90deg, #f59e0b, #fb923c);
        color: #ffffff;
        box-shadow: 0 4px 10px rgba(245,158,11,0.35);
      }
      /* C: 粉紫復古像素電子雞小豬 */
      .pet-theme-pig {
        background: linear-gradient(135deg, #ffe4f3, #e9d5ff);
        border: 2px solid #f472b6;
        color: #4a1d4a;
        box-shadow: 0 8px 22px rgba(244,114,182,0.28);
      }
      .pet-theme-pig .pet-stage {
        background: repeating-linear-gradient(0deg, rgba(255,255,255,0.68), rgba(255,255,255,0.68) 4px, rgba(243,232,255,0.75) 4px, rgba(243,232,255,0.75) 8px);
        border: 2px solid #c084fc;
      }
      .pet-theme-pig .pet-switcher {
        background: rgba(168,85,247,0.14);
      }
      .pet-theme-pig .pet-switch-btn {
        color: #6b21a8;
      }
      .pet-theme-pig .pet-switch-btn.active {
        background: #ec4899;
        color: #ffffff;
      }
      .pet-theme-pig .pet-action-btn {
        border: 1.5px solid #c084fc;
        background: #ffffff;
        color: #581c87;
      }
      .pet-theme-pig .pet-action-btn.primary-feed {
        border-color: #db2777;
        background: linear-gradient(90deg, #ec4899, #a855f7);
        color: #ffffff;
        box-shadow: 0 4px 10px rgba(236,72,153,0.35);
      }
      .pet-theme-pig .pet-cat-img {
        image-rendering: pixelated;
      }

      /* 共用元件樣式 */
      .pet-top-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 8px;
      }
      .pet-switcher {
        display: inline-flex;
        gap: 4px;
        padding: 3px;
        border-radius: 14px;
        background: rgba(255,255,255,0.1);
      }
      .pet-switch-btn {
        border: none;
        background: transparent;
        color: #cbd5e1;
        font-size: 0.76rem;
        font-weight: 700;
        padding: 4px 9px;
        border-radius: 11px;
        cursor: pointer;
        transition: all 0.2s ease;
      }
      .pet-switch-btn.active {
        background: #7c6aff;
        color: #ffffff;
        box-shadow: 0 2px 8px rgba(0,0,0,0.2);
      }
      .pet-hearts-pill {
        color: #f43f5e;
        font-weight: 800;
        font-size: 0.84rem;
        white-space: nowrap;
      }
      .pet-bubble {
        background: #ffffff;
        border-radius: 14px;
        padding: 6px 12px;
        font-size: 0.82rem;
        font-weight: 700;
        color: #1e1b4b;
        margin-bottom: 8px;
        text-align: center;
        box-shadow: 0 3px 10px rgba(0,0,0,0.12);
      }
      .pet-stage {
        position: relative;
        height: 122px;
        width: 100%;
        border-radius: 16px;
        overflow: hidden;
      }
      .pet-walker {
        position: absolute;
        bottom: 4px;
        left: 50%;
        transform: translateX(-50%);
        transition: left 1.1s linear;
        cursor: pointer;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
      }
      .pet-cat-img {
        width: 110px;
        height: 110px;
        object-fit: contain;
        display: block;
        filter: drop-shadow(0 5px 10px rgba(0,0,0,0.18));
      }
      .pet-walker.walking .pet-cat-img {
        animation: sharePetWalkBob 0.55s ease-in-out infinite;
      }
      .pet-walker.face-left .pet-cat-img {
        transform: scaleX(-1);
      }
      .pet-walker.face-left.walking .pet-cat-img {
        animation: sharePetWalkBobLeft 0.55s ease-in-out infinite;
      }
      .pet-walker.bounce .pet-cat-img {
        animation: sharePetBounce 0.48s cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      .pet-walker.spin-play .pet-cat-img {
        animation: sharePetPlayJump 0.58s ease;
      }
      @keyframes sharePetWalkBob {
        0%, 100% { transform: translateY(0px) rotate(-2deg); }
        50% { transform: translateY(-6px) rotate(2deg); }
      }
      @keyframes sharePetWalkBobLeft {
        0%, 100% { transform: scaleX(-1) translateY(0px) rotate(-2deg); }
        50% { transform: scaleX(-1) translateY(-6px) rotate(2deg); }
      }
      @keyframes sharePetBounce {
        0% { transform: scale(1, 1); }
        30% { transform: scale(1.14, 0.86); }
        65% { transform: scale(0.94, 1.08) translateY(-10px); }
        100% { transform: scale(1, 1); }
      }
      @keyframes sharePetPlayJump {
        0% { transform: translateY(0) rotate(0deg); }
        35% { transform: translateY(-16px) rotate(-10deg) scale(1.08); }
        70% { transform: translateY(-7px) rotate(10deg) scale(1.04); }
        100% { transform: translateY(0) rotate(0deg); }
      }
      .pet-actions-row {
        display: flex;
        gap: 8px;
        margin-top: 10px;
      }
      .pet-action-btn {
        flex: 1;
        border-radius: 16px;
        padding: 8px 6px;
        font-size: 0.82rem;
        font-weight: 700;
        cursor: pointer;
        transition: transform 0.12s ease;
      }
      .pet-action-btn:active {
        transform: scale(0.94);
      }
      .pet-particle {
        position: absolute;
        font-size: 20px;
        pointer-events: none;
        animation: sharePetParticleUp 0.9s ease-out forwards;
      }
      @keyframes sharePetParticleUp {
        0% { opacity: 1; transform: translate(0, 0) scale(0.8); }
        100% { opacity: 0; transform: translate(var(--dx), -60px) scale(1.3); }
      }
    `;
    document.head.appendChild(style);
  }

  function spawnParticles(stageEl, emojis) {
    emojis.forEach((em, idx) => {
      const span = document.createElement('span');
      span.className = 'pet-particle';
      span.textContent = em;
      span.style.left = `calc(${walkPosPct}% + ${(idx - 1) * 18}px)`;
      span.style.bottom = '64px';
      span.style.setProperty('--dx', ((Math.random() - 0.5) * 48) + 'px');
      stageEl.appendChild(span);
      setTimeout(() => span.remove(), 950);
    });
  }

  function applyPetThemeAndUI(speechOverride) {
    const cfg = PET_CONFIGS[currentPetId];
    const card = document.getElementById('sharePetCard');
    const walker = document.getElementById('sharePetWalker');
    const bubble = document.getElementById('sharePetBubble');
    const heartsEl = document.getElementById('sharePetHearts');
    const btnPet = document.getElementById('shareBtnPet');
    const btnPlay = document.getElementById('shareBtnPlay');
    const btnFeed = document.getElementById('shareBtnFeed');
    if (!card || !walker) return;

    card.className = `pet-companion-card ${cfg.themeClass}`;
    walker.innerHTML = `<img src="${cfg.sprites[currentMood] || cfg.sprites.idle}" alt="${cfg.name}" class="pet-cat-img" />`;
    if (bubble) bubble.textContent = speechOverride || cfg.defaultSpeech;
    if (heartsEl) heartsEl.textContent = `❤️ ${hearts}`;
    if (btnPet) btnPet.textContent = cfg.petBtn;
    if (btnPlay) btnPlay.textContent = cfg.playBtn;
    if (btnFeed) btnFeed.textContent = cfg.feedBtn;

    document.querySelectorAll('.pet-switch-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.pet === currentPetId);
    });
  }

  function selectPet(petId) {
    if (!PET_CONFIGS[petId]) return;
    currentPetId = petId;
    currentMood = 'idle';
    savePetState();
    applyPetThemeAndUI();
    const walker = document.getElementById('sharePetWalker');
    if (walker) {
      walker.classList.remove('bounce', 'spin-play');
      void walker.offsetWidth;
      walker.classList.add('bounce');
    }
  }

  function interact(type) {
    const cfg = PET_CONFIGS[currentPetId];
    const stage = document.getElementById('sharePetStage');
    const walker = document.getElementById('sharePetWalker');
    if (!stage || !walker) return;

    if (type === 'feed') {
      if (typeof switchTab === 'function') switchTab('deposit');
      return;
    }

    const isPlay = type === 'play';
    const delta = isPlay ? 2 : 1;
    currentMood = isPlay ? 'play' : 'happy';
    const speeches = isPlay ? cfg.playSpeeches : cfg.petSpeeches;
    const speech = speeches[Math.floor(Math.random() * speeches.length)];

    walkPausedUntil = Date.now() + 2200;
    hearts += delta;
    savePetState();
    applyPetThemeAndUI(speech);

    walker.classList.remove('walking', 'face-left', 'bounce', 'spin-play');
    void walker.offsetWidth;
    walker.classList.add(isPlay ? 'spin-play' : 'bounce');

    spawnParticles(stage, isPlay ? cfg.playParticles : cfg.petParticles);

    if (typeof playTone === 'function' && typeof initAudio === 'function') {
      try {
        initAudio();
        playTone(isPlay ? 1046 : 880, 'sine', 0.09);
        setTimeout(() => playTone(isPlay ? 1318 : 1174, 'sine', 0.14), 90);
      } catch (e) {}
    }
  }

  function startWalkingLoop() {
    setInterval(() => {
      const walker = document.getElementById('sharePetWalker');
      if (!walker) return;
      if (Date.now() < walkPausedUntil) return;

      if (Math.random() < 0.22) {
        walker.classList.remove('walking');
        return;
      }

      const step = 12 + Math.floor(Math.random() * 14);
      let nextPos = walkPosPct + walkDir * step;
      if (nextPos >= 82) {
        nextPos = 82;
        walkDir = -1;
      } else if (nextPos <= 18) {
        nextPos = 18;
        walkDir = 1;
      }
      walkPosPct = nextPos;

      walker.classList.add('walking');
      walker.classList.toggle('face-left', walkDir < 0);
      walker.style.left = `${walkPosPct}%`;
    }, 1300);
  }

  function mountPetCard() {
    const homePage = document.getElementById('page-home');
    if (!homePage || document.getElementById('sharePetCard')) return;
    injectStyles();

    const card = document.createElement('div');
    card.id = 'sharePetCard';
    card.className = 'pet-companion-card pet-theme-cat';
    card.innerHTML = `
      <div class="pet-top-bar">
        <div class="pet-switcher" role="tablist" aria-label="選擇小寵物">
          <button class="pet-switch-btn" data-pet="a">🐱 橘貓</button>
          <button class="pet-switch-btn" data-pet="b">🦫 水豚</button>
          <button class="pet-switch-btn" data-pet="c">🐷 小豬</button>
        </div>
        <span class="pet-hearts-pill" id="sharePetHearts">❤️ 0</span>
      </div>
      <div class="pet-bubble" id="sharePetBubble">摸摸我！今天存錢嗎？</div>
      <div class="pet-stage" id="sharePetStage">
        <div class="pet-walker walking" id="sharePetWalker"></div>
      </div>
      <div class="pet-actions-row">
        <button class="pet-action-btn" id="shareBtnPet">🐾 摸摸</button>
        <button class="pet-action-btn" id="shareBtnPlay">🎲 玩耍</button>
        <button class="pet-action-btn primary-feed" id="shareBtnFeed">🪙 餵金幣</button>
      </div>
    `;
    homePage.insertBefore(card, homePage.firstChild);

    card.querySelectorAll('.pet-switch-btn').forEach((btn) => {
      btn.addEventListener('click', () => selectPet(btn.dataset.pet));
    });
    document.getElementById('sharePetWalker').addEventListener('click', () => interact('pet'));
    document.getElementById('shareBtnPet').addEventListener('click', () => interact('pet'));
    document.getElementById('shareBtnPlay').addEventListener('click', () => interact('play'));
    document.getElementById('shareBtnFeed').addEventListener('click', () => interact('feed'));

    applyPetThemeAndUI();
    startWalkingLoop();
  }

  // 包裝原本的 confirmDeposit：每次完成一筆存款自動獎勵親密度 +5 並慶祝
  if (typeof window.confirmDeposit === 'function') {
    const origConfirmDeposit = window.confirmDeposit;
    window.confirmDeposit = function () {
      const beforeLen = (typeof state !== 'undefined' && Array.isArray(state.deposits)) ? state.deposits.length : 0;
      origConfirmDeposit.apply(this, arguments);
      const afterLen = (typeof state !== 'undefined' && Array.isArray(state.deposits)) ? state.deposits.length : 0;
      if (afterLen > beforeLen) {
        hearts += 5;
        currentMood = 'happy';
        savePetState();
        applyPetThemeAndUI('🎉 吃到金幣啦！親密度 +5 ❤️');
      }
    };
  }

  document.addEventListener('DOMContentLoaded', mountPetCard);
})();
