/**
 * 365 存款挑戰（分享版）— 互動存錢小寵物模組 v2（真實邁步雙幀走路＋彈性呼吸待機）
 * 特色：
 * 1. 支援 A 招財橘貓 / B 溫泉水豚 / C 像素電子雞小豬 一鍵切換（含專屬主題配色與粒子）
 * 2. 真實雙幀走路循環（walk1 <-> walk2 交替邁步＋自動轉向＋腳底動態陰影）
 * 3. 原地待機時有自然彈性呼吸（Squash & Stretch），偶爾自主冒出音符🎵／打盹💤或眨眼微笑
 * 4. 點擊寵物或互動按鈕立刻停步面向你跳躍＋噴粒子＋播音效；每次完成存款獎勵親密度 +5
 */
(function () {
  const STORAGE_PET_KEY = 'savings365_share_pet_type';
  const STORAGE_HEARTS_KEY = 'savings365_share_pet_hearts';

  const PET_CONFIGS = {
    a: {
      id: 'a',
      name: '招財橘貓',
      petBtn: '🐾 摸摸',
      playBtn: '🎲 玩耍',
      feedBtn: '🪙 餵金幣',
      themeClass: 'pet-theme-cat',
      defaultSpeech: '摸摸我！今天存錢嗎？',
      sprites: {
        idle: './pets/cat_idle.png',
        happy: './pets/cat_happy.png',
        play: './pets/cat_play.png',
        walk1: './pets/cat_walk1.png',
        walk2: './pets/cat_walk2.png'
      },
      petParticles: ['💕', '❤️', '✨'],
      playParticles: ['🧶', '✨', '⭐'],
      petSpeeches: ['呼嚕～好舒服 💕', '再摸就幫你招財！', '主人好棒，愛你 ❤️', '蹭蹭～今天存錢嗎？', '我是你的招財橘貓！'],
      playSpeeches: ['🧶 撲到毛線球啦！', '✨ 翻肚皮滾來滾去～', '🎲 去抽今日幸運金！', '🐾 抓到閃亮星星！', '🪙 玩累了～餵金幣！']
    },
    b: {
      id: 'b',
      name: '水豚君',
      petBtn: '🍊 戳橘子',
      playBtn: '🎲 玩耍',
      feedBtn: '🪙 投幣',
      themeClass: 'pet-theme-capy',
      defaultSpeech: '慢慢存也很棒喔～',
      sprites: {
        idle: './pets/capy_idle.png',
        happy: './pets/capy_happy.png',
        play: './pets/capy_play.png',
        walk1: './pets/capy_walk1.png',
        walk2: './pets/capy_walk2.png'
      },
      petParticles: ['🍊', '💕', '✨'],
      playParticles: ['🍊', '🪙', '⭐'],
      petSpeeches: ['橘子穩穩的～好放鬆 🍊', '慢慢存，不著急喔 💕', '摸摸頭最療癒了～', '今天也要開開心心 ✨', '泡湯存錢最享受啦！'],
      playSpeeches: ['🍊 拋接橘子成功！', '✨ 頂著金幣轉一圈～', '🪙 滾來滾去撿金幣！', '🎲 今天運氣超好喔！', '🦫 玩得好開心～投幣吧']
    },
    c: {
      id: 'c',
      name: '像素小豬',
      petBtn: '👋 摸頭',
      playBtn: '🎲 玩耍',
      feedBtn: '🪙 餵食',
      themeClass: 'pet-theme-pig',
      defaultSpeech: '呼嚕～給我吃金幣！',
      sprites: {
        idle: './pets/pig_idle.png',
        happy: './pets/pig_happy.png',
        play: './pets/pig_play.png',
        walk1: './pets/pig_walk1.png',
        walk2: './pets/pig_walk2.png'
      },
      petParticles: ['💖', '❤️', '✨'],
      playParticles: ['🪙', '⭐', '💎'],
      petSpeeches: ['哼哼～摸頭最開心 💖', '像素愛心送給你 ❤️', '存越多我越圓潤喔！', '主人今天也要加油 ✨', '電子雞小豬報到！'],
      playSpeeches: ['🪙 跳起來接住金幣！', '⭐ 獲得雙倍好心情！', '🎲 搖一搖抽幸運數字！', '🐷 蹦蹦跳跳超開心～', '💎 肚子餓了快餵食！']
    }
  };

  let currentPetId = localStorage.getItem(STORAGE_PET_KEY) || 'a';
  if (!PET_CONFIGS[currentPetId]) currentPetId = 'a';
  let hearts = parseInt(localStorage.getItem(STORAGE_HEARTS_KEY) || '0', 10) || 0;

  // 行為狀態機：'idle'（原地呼吸休息）、'walking'（真實邁步走動）、'react'（點擊互動跳躍）
  let mode = 'idle';
  let posPct = 50;      // 16% ~ 84%
  let targetPct = 50;
  let facingLeft = false;
  let walkFrameIdx = 0; // 0 -> walk1, 1 -> walk2
  let lastFrameSwap = 0;
  let nextDecisionAt = Date.now() + 1800;
  let reactUntil = 0;
  let lastTickTime = performance.now();

  function preloadSprites() {
    Object.values(PET_CONFIGS).forEach((cfg) => {
      Object.values(cfg.sprites).forEach((src) => {
        const img = new Image();
        img.src = src;
      });
    });
  }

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
      .pet-theme-capy {
        background: linear-gradient(135deg, #fff8ee, #ffecd2);
        border: 1.5px solid #f0b86e;
        color: #4a3525;
        box-shadow: 0 8px 22px rgba(240,184,110,0.28);
      }
      .pet-theme-capy .pet-stage {
        background: radial-gradient(ellipse at bottom, rgba(246,166,35,0.18), rgba(255,255,255,0.55) 75%);
      }
      .pet-theme-capy .pet-switcher { background: rgba(180,120,60,0.12); }
      .pet-theme-capy .pet-switch-btn { color: #6b4c35; }
      .pet-theme-capy .pet-switch-btn.active { background: #f59e0b; color: #ffffff; }
      .pet-theme-capy .pet-action-btn { border: 1px solid #eab36e; background: #ffffff; color: #5c3d24; }
      .pet-theme-capy .pet-action-btn.primary-feed {
        border-color: #d97706;
        background: linear-gradient(90deg, #f59e0b, #fb923c);
        color: #ffffff;
        box-shadow: 0 4px 10px rgba(245,158,11,0.35);
      }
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
      .pet-theme-pig .pet-switcher { background: rgba(168,85,247,0.14); }
      .pet-theme-pig .pet-switch-btn { color: #6b21a8; }
      .pet-theme-pig .pet-switch-btn.active { background: #ec4899; color: #ffffff; }
      .pet-theme-pig .pet-action-btn { border: 1.5px solid #c084fc; background: #ffffff; color: #581c87; }
      .pet-theme-pig .pet-action-btn.primary-feed {
        border-color: #db2777;
        background: linear-gradient(90deg, #ec4899, #a855f7);
        color: #ffffff;
        box-shadow: 0 4px 10px rgba(236,72,153,0.35);
      }
      .pet-theme-pig .pet-cat-img { image-rendering: pixelated; }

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
        height: 126px;
        width: 100%;
        border-radius: 16px;
        overflow: hidden;
      }
      .pet-walker {
        position: absolute;
        bottom: 8px;
        left: 50%;
        transform: translateX(-50%);
        cursor: pointer;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
        display: flex;
        flex-direction: column;
        align-items: center;
      }
      .pet-shadow {
        width: 64px;
        height: 10px;
        border-radius: 50%;
        background: rgba(0, 0, 0, 0.22);
        filter: blur(2px);
        margin-top: -8px;
        transition: transform 0.18s ease, opacity 0.18s ease;
      }
      .pet-cat-img {
        width: 106px;
        height: 106px;
        object-fit: contain;
        display: block;
        transform-origin: bottom center;
      }
      /* 原地呼吸動畫（Squash & Stretch，像真的在呼吸） */
      .pet-walker.is-idle .pet-cat-img {
        animation: petBreathe 2.4s ease-in-out infinite;
      }
      .pet-walker.is-idle.face-left .pet-cat-img {
        animation: petBreatheLeft 2.4s ease-in-out infinite;
      }
      /* 邁步走路微彈跳節奏 */
      .pet-walker.is-walking .pet-cat-img {
        animation: petStepHop 0.44s ease-in-out infinite;
      }
      .pet-walker.is-walking.face-left .pet-cat-img {
        animation: petStepHopLeft 0.44s ease-in-out infinite;
      }
      .pet-walker.is-walking .pet-shadow {
        animation: petShadowStep 0.44s ease-in-out infinite;
      }
      /* 點擊互動 Q 彈跳躍 */
      .pet-walker.bounce .pet-cat-img {
        animation: petReactBounce 0.52s cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      .pet-walker.spin-play .pet-cat-img {
        animation: petReactPlay 0.6s ease;
      }
      @keyframes petBreathe {
        0%, 100% { transform: scale(1, 1); }
        50% { transform: scale(1.04, 0.96); }
      }
      @keyframes petBreatheLeft {
        0%, 100% { transform: scaleX(-1) scale(1, 1); }
        50% { transform: scaleX(-1) scale(1.04, 0.96); }
      }
      @keyframes petStepHop {
        0%, 100% { transform: translateY(0px) scale(1.03, 0.97); }
        50% { transform: translateY(-7px) scale(0.97, 1.03); }
      }
      @keyframes petStepHopLeft {
        0%, 100% { transform: scaleX(-1) translateY(0px) scale(1.03, 0.97); }
        50% { transform: scaleX(-1) translateY(-7px) scale(0.97, 1.03); }
      }
      @keyframes petShadowStep {
        0%, 100% { transform: scaleX(1.05); opacity: 0.25; }
        50% { transform: scaleX(0.78); opacity: 0.14; }
      }
      @keyframes petReactBounce {
        0% { transform: scale(1, 1); }
        28% { transform: scale(1.16, 0.84); }
        62% { transform: scale(0.92, 1.1) translateY(-14px); }
        100% { transform: scale(1, 1); }
      }
      @keyframes petReactPlay {
        0% { transform: translateY(0) rotate(0deg); }
        35% { transform: translateY(-18px) rotate(-9deg) scale(1.08); }
        70% { transform: translateY(-6px) rotate(9deg) scale(1.04); }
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
      .pet-action-btn:active { transform: scale(0.94); }
      .pet-particle {
        position: absolute;
        font-size: 19px;
        pointer-events: none;
        animation: sharePetParticleUp 0.95s ease-out forwards;
      }
      @keyframes sharePetParticleUp {
        0% { opacity: 1; transform: translate(0, 0) scale(0.8); }
        100% { opacity: 0; transform: translate(var(--dx), -58px) scale(1.25); }
      }
    `;
    document.head.appendChild(style);
  }

  function spawnParticles(emojis) {
    const stageEl = document.getElementById('sharePetStage');
    if (!stageEl) return;
    emojis.forEach((em, idx) => {
      const span = document.createElement('span');
      span.className = 'pet-particle';
      span.textContent = em;
      span.style.left = `calc(${posPct}% + ${(idx - 1) * 16}px)`;
      span.style.bottom = '72px';
      span.style.setProperty('--dx', ((Math.random() - 0.5) * 44) + 'px');
      stageEl.appendChild(span);
      setTimeout(() => span.remove(), 980);
    });
  }

  function setSprite(spriteKey) {
    const img = document.getElementById('sharePetImg');
    const cfg = PET_CONFIGS[currentPetId];
    if (!img || !cfg) return;
    const nextSrc = cfg.sprites[spriteKey] || cfg.sprites.idle;
    if (img.getAttribute('data-sprite') !== nextSrc) {
      img.setAttribute('data-sprite', nextSrc);
      img.src = nextSrc;
      img.alt = cfg.name;
    }
  }

  function applyThemeAndLabels(speechOverride) {
    const cfg = PET_CONFIGS[currentPetId];
    const card = document.getElementById('sharePetCard');
    const bubble = document.getElementById('sharePetBubble');
    const heartsEl = document.getElementById('sharePetHearts');
    const btnPet = document.getElementById('shareBtnPet');
    const btnPlay = document.getElementById('shareBtnPlay');
    const btnFeed = document.getElementById('shareBtnFeed');
    if (!card) return;

    card.className = `pet-companion-card ${cfg.themeClass}`;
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
    mode = 'idle';
    nextDecisionAt = Date.now() + 1800;
    savePetState();
    applyThemeAndLabels();
    setSprite('idle');
    const walker = document.getElementById('sharePetWalker');
    if (walker) {
      walker.className = 'pet-walker is-idle bounce';
    }
  }

  function interact(type) {
    const cfg = PET_CONFIGS[currentPetId];
    const walker = document.getElementById('sharePetWalker');
    if (!walker) return;

    if (type === 'feed') {
      if (typeof switchTab === 'function') switchTab('deposit');
      return;
    }

    const isPlay = type === 'play';
    const delta = isPlay ? 2 : 1;
    const speeches = isPlay ? cfg.playSpeeches : cfg.petSpeeches;
    const speech = speeches[Math.floor(Math.random() * speeches.length)];

    mode = 'react';
    reactUntil = Date.now() + 2000;
    nextDecisionAt = reactUntil + 1000;
    facingLeft = false;
    hearts += delta;
    savePetState();
    applyThemeAndLabels(speech);
    setSprite(isPlay ? 'play' : 'happy');

    walker.className = 'pet-walker';
    void walker.offsetWidth;
    walker.classList.add(isPlay ? 'spin-play' : 'bounce');

    spawnParticles(isPlay ? cfg.playParticles : cfg.petParticles);

    if (typeof playTone === 'function' && typeof initAudio === 'function') {
      try {
        initAudio();
        playTone(isPlay ? 1046 : 880, 'sine', 0.09);
        setTimeout(() => playTone(isPlay ? 1318 : 1174, 'sine', 0.14), 90);
      } catch (e) {}
    }
  }

  // 主動畫迴圈：平滑邁步移動＋雙幀走路切換＋自主原地呼吸／小表情
  function animationLoop(now) {
    const dt = Math.min(0.05, (now - lastTickTime) / 1000);
    lastTickTime = now;
    const nowMs = Date.now();
    const walker = document.getElementById('sharePetWalker');

    if (walker) {
      if (mode === 'react') {
        if (nowMs >= reactUntil) {
          mode = 'idle';
          setSprite('idle');
          walker.className = 'pet-walker is-idle';
        }
      } else if (mode === 'walking') {
        // 每 220ms 切換一次走路幀（walk1 <-> walk2）
        if (nowMs - lastFrameSwap >= 220) {
          lastFrameSwap = nowMs;
          walkFrameIdx = 1 - walkFrameIdx;
          setSprite(walkFrameIdx === 0 ? 'walk1' : 'walk2');
        }

        const speed = 13; // 每秒移動 13% 舞台寬度（自然小碎步速度）
        const diff = targetPct - posPct;
        if (Math.abs(diff) <= 0.8) {
          posPct = targetPct;
          mode = 'idle';
          nextDecisionAt = nowMs + 2200 + Math.random() * 2400;
          setSprite('idle');
          walker.className = facingLeft ? 'pet-walker is-idle face-left' : 'pet-walker is-idle';
        } else {
          const dir = diff > 0 ? 1 : -1;
          posPct += dir * speed * dt;
          facingLeft = dir < 0;
          walker.style.left = `${posPct.toFixed(2)}%`;
          walker.className = facingLeft ? 'pet-walker is-walking face-left' : 'pet-walker is-walking';
        }
      } else {
        // mode === 'idle'：時間到就決定「散步去新位置」或「原地賣萌冒個小音符/微笑」
        if (nowMs >= nextDecisionAt) {
          if (Math.random() < 0.72) {
            // 挑一個距離至少 18% 的新位置走過去
            let candidate = 18 + Math.random() * 64;
            if (Math.abs(candidate - posPct) < 18) {
              candidate = posPct > 50 ? 20 + Math.random() * 18 : 62 + Math.random() * 18;
            }
            targetPct = candidate;
            facingLeft = targetPct < posPct;
            mode = 'walking';
            lastFrameSwap = 0;
            walkFrameIdx = 0;
            setSprite('walk1');
            walker.className = facingLeft ? 'pet-walker is-walking face-left' : 'pet-walker is-walking';
          } else {
            // 原地自主小賣萌：開心笑一下並冒出音符或打盹符號
            const idleEmotes = ['🎵', '✨', '💤'];
            const pick = idleEmotes[Math.floor(Math.random() * idleEmotes.length)];
            spawnParticles([pick]);
            if (pick !== '💤') {
              setSprite('happy');
              setTimeout(() => {
                if (mode === 'idle') setSprite('idle');
              }, 900);
            }
            nextDecisionAt = nowMs + 2400 + Math.random() * 2000;
          }
        }
      }
    }

    requestAnimationFrame(animationLoop);
  }

  function mountPetCard() {
    const homePage = document.getElementById('page-home');
    if (!homePage || document.getElementById('sharePetCard')) return;
    preloadSprites();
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
        <div class="pet-walker is-idle" id="sharePetWalker">
          <img id="sharePetImg" class="pet-cat-img" alt="存錢小寵物" />
          <div class="pet-shadow"></div>
        </div>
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

    applyThemeAndLabels();
    setSprite('idle');
    lastTickTime = performance.now();
    requestAnimationFrame(animationLoop);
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
        mode = 'react';
        reactUntil = Date.now() + 2500;
        savePetState();
        applyThemeAndLabels('🎉 吃到金幣啦！親密度 +5 ❤️');
        setSprite('happy');
        spawnParticles(['🪙', '🎉', '❤️']);
      }
    };
  }

  document.addEventListener('DOMContentLoaded', mountPetCard);
})();
