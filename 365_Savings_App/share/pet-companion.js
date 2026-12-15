/**
 * 365 存款挑戰（分享版）— 互動存錢小寵物模組（精緻左右並排卡片＋方案 1 果凍呼吸歪頭）
 * 特色：
 * 1. 精緻緊湊左右並排構圖（不佔滿整個螢幕，一打開即可同時看見小寵物與 365 進度環）
 * 2. 支援 A 招財橘貓 / B 溫泉水豚 / C 像素電子雞小豬 一鍵切換（含專屬主題配色與粒子）
 * 3. 原地果凍呼吸＋歪頭賣萌＋偶爾自主微笑冒音符；點擊寵物或按鈕 Q 彈跳躍噴粒子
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
      feedBtn: '🪙 餵金幣存錢',
      themeClass: 'pet-theme-cat',
      defaultSpeech: '摸摸我！今天存錢嗎？',
      sprites: {
        idle: './pets/cat_idle.png',
        happy: './pets/cat_happy.png',
        play: './pets/cat_play.png'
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
      feedBtn: '🪙 投幣存錢',
      themeClass: 'pet-theme-capy',
      defaultSpeech: '慢慢存也很棒喔～',
      sprites: {
        idle: './pets/capy_idle.png',
        happy: './pets/capy_happy.png',
        play: './pets/capy_play.png'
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
      feedBtn: '🪙 餵食存錢',
      themeClass: 'pet-theme-pig',
      defaultSpeech: '呼嚕～給我吃金幣！',
      sprites: {
        idle: './pets/pig_idle.png',
        happy: './pets/pig_happy.png',
        play: './pets/pig_play.png'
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
  let busyUntil = 0;

  function getPetLevelTitle(h) {
    if (h >= 100) return 'Lv.5 招財富豪王 👑';
    if (h >= 50) return 'Lv.4 存錢大富翁 💎';
    if (h >= 25) return 'Lv.3 招財小達人 ✨';
    if (h >= 10) return 'Lv.2 貼心小幫手 🌟';
    return 'Lv.1 存錢見習生 🌱';
  }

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
        padding: 12px 14px 14px;
        margin-bottom: 14px;
        position: relative;
        overflow: hidden;
        transition: background 0.3s ease, border-color 0.3s ease;
      }
      /* A: 暗夜紫金招財橘貓 */
      .pet-theme-cat {
        background: linear-gradient(135deg, rgba(21,19,50,0.97), rgba(34,29,74,0.95));
        border: 1.5px solid rgba(124,106,255,0.65);
        color: #f1f5f9;
        box-shadow: 0 8px 22px rgba(124,106,255,0.22);
      }
      .pet-theme-cat .pet-sub-title { color: #cbd5e1; }
      .pet-theme-cat .pet-action-btn {
        border: 1px solid rgba(124,106,255,0.6);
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
      .pet-theme-capy .pet-sub-title { color: #8c6239; }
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
      /* C: 粉紫復古像素電子雞小豬 */
      .pet-theme-pig {
        background: linear-gradient(135deg, #ffe4f3, #e9d5ff);
        border: 2px solid #f472b6;
        color: #4a1d4a;
        box-shadow: 0 8px 22px rgba(244,114,182,0.28);
      }
      .pet-theme-pig .pet-sub-title { color: #7e22ce; }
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

      /* 頂部精巧切換列 */
      .pet-top-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding-bottom: 10px;
        margin-bottom: 10px;
        border-bottom: 1px solid rgba(148, 163, 184, 0.2);
      }
      .pet-switcher {
        display: inline-flex;
        gap: 3px;
        padding: 3px;
        border-radius: 14px;
        background: rgba(255,255,255,0.1);
      }
      .pet-switch-btn {
        border: none;
        background: transparent;
        color: #cbd5e1;
        font-size: 0.75rem;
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
        font-size: 0.85rem;
        white-space: nowrap;
      }

      /* 主體左右並排構圖（1:1 設計圖黃金比例） */
      .pet-main-row {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .pet-left-col {
        position: relative;
        width: 126px;
        flex-shrink: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
      }
      .pet-bubble {
        position: relative;
        background: #ffffff;
        border-radius: 12px;
        padding: 5px 8px;
        font-size: 0.72rem;
        line-height: 1.3;
        font-weight: 700;
        color: #1e1b4b;
        text-align: center;
        width: 100%;
        box-shadow: 0 3px 10px rgba(0,0,0,0.14);
        margin-bottom: 6px;
      }
      .pet-bubble::after {
        content: '';
        position: absolute;
        bottom: -5px;
        left: 50%;
        transform: translateX(-50%);
        border-width: 5px 5px 0 5px;
        border-style: solid;
        border-color: #ffffff transparent transparent transparent;
      }
      .pet-walker {
        cursor: pointer;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
        display: flex;
        flex-direction: column;
        align-items: center;
      }
      .pet-cat-img {
        width: 108px;
        height: 108px;
        object-fit: contain;
        display: block;
        transform-origin: bottom center;
        filter: drop-shadow(0 6px 12px rgba(0,0,0,0.18));
      }
      .pet-shadow {
        width: 64px;
        height: 9px;
        border-radius: 50%;
        background: rgba(0, 0, 0, 0.22);
        filter: blur(2px);
        margin-top: -7px;
      }

      /* 右側資訊與按鈕區 */
      .pet-right-col {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .pet-name-line {
        font-size: 1.05rem;
        font-weight: 800;
        line-height: 1.2;
      }
      .pet-sub-title {
        font-size: 0.78rem;
        font-weight: 600;
        margin-top: 2px;
      }
      .pet-btn-pair {
        display: flex;
        gap: 7px;
      }
      .pet-action-btn {
        flex: 1;
        border-radius: 15px;
        padding: 8px 6px;
        font-size: 0.8rem;
        font-weight: 700;
        cursor: pointer;
        transition: transform 0.12s ease;
        white-space: nowrap;
      }
      .pet-action-btn.primary-feed {
        width: 100%;
        padding: 9px 10px;
        font-size: 0.84rem;
      }
      .pet-action-btn:active { transform: scale(0.95); }

      /* 方案 1：果凍呼吸＋歪頭賣萌 */
      .pet-walker.anim-jelly .pet-cat-img {
        animation: shareJellyIdle 3.2s ease-in-out infinite;
      }
      @keyframes shareJellyIdle {
        0%, 100% { transform: scale(1, 1) rotate(0deg); }
        25% { transform: scale(1.045, 0.955) rotate(-3deg); }
        50% { transform: scale(0.975, 1.035) rotate(0deg) translateY(-4px); }
        75% { transform: scale(1.045, 0.955) rotate(3deg); }
      }
      .pet-walker.bounce .pet-cat-img {
        animation: shareTapBounce 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      .pet-walker.spin-play .pet-cat-img {
        animation: sharePlayJump 0.62s ease;
      }
      @keyframes shareTapBounce {
        0% { transform: scale(1, 1); }
        28% { transform: scale(1.16, 0.84); }
        62% { transform: scale(0.92, 1.1) translateY(-12px); }
        100% { transform: scale(1, 1); }
      }
      @keyframes sharePlayJump {
        0% { transform: translateY(0) rotate(0deg); }
        35% { transform: translateY(-16px) rotate(-10deg) scale(1.08); }
        70% { transform: translateY(-6px) rotate(10deg) scale(1.04); }
        100% { transform: translateY(0) rotate(0deg); }
      }
      .pet-particle {
        position: absolute;
        font-size: 18px;
        pointer-events: none;
        animation: sharePetParticleUp 0.9s ease-out forwards;
      }
      @keyframes sharePetParticleUp {
        0% { opacity: 1; transform: translate(0, 0) scale(0.8); }
        100% { opacity: 0; transform: translate(var(--dx), -52px) scale(1.25); }
      }
    `;
    document.head.appendChild(style);
  }

  function spawnParticles(emojis) {
    const leftCol = document.getElementById('sharePetStage');
    if (!leftCol) return;
    emojis.forEach((em, idx) => {
      const span = document.createElement('span');
      span.className = 'pet-particle';
      span.textContent = em;
      span.style.left = (34 + idx * 22) + 'px';
      span.style.top = '54px';
      span.style.setProperty('--dx', ((Math.random() - 0.5) * 44) + 'px');
      leftCol.appendChild(span);
      setTimeout(() => span.remove(), 920);
    });
  }

  function setSprite(spriteKey) {
    const img = document.getElementById('sharePetImg');
    const cfg = PET_CONFIGS[currentPetId];
    if (!img || !cfg) return;
    img.src = cfg.sprites[spriteKey] || cfg.sprites.idle;
    img.alt = cfg.name;
  }

  function applyThemeAndLabels(speechOverride) {
    const cfg = PET_CONFIGS[currentPetId];
    const card = document.getElementById('sharePetCard');
    const bubble = document.getElementById('sharePetBubble');
    const heartsEl = document.getElementById('sharePetHearts');
    const nameEl = document.getElementById('sharePetName');
    const levelEl = document.getElementById('sharePetLevel');
    const btnPet = document.getElementById('shareBtnPet');
    const btnPlay = document.getElementById('shareBtnPlay');
    const btnFeed = document.getElementById('shareBtnFeed');
    if (!card) return;

    card.className = `pet-companion-card ${cfg.themeClass}`;
    if (bubble) bubble.textContent = speechOverride || cfg.defaultSpeech;
    if (heartsEl) heartsEl.textContent = `❤️ ${hearts}`;
    if (nameEl) nameEl.textContent = cfg.name;
    if (levelEl) levelEl.textContent = getPetLevelTitle(hearts);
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
    savePetState();
    applyThemeAndLabels();
    setSprite('idle');
    const walker = document.getElementById('sharePetWalker');
    if (walker) {
      walker.className = 'pet-walker bounce';
      setTimeout(() => { walker.className = 'pet-walker anim-jelly'; }, 520);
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

    busyUntil = Date.now() + 1800;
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

    setTimeout(() => {
      if (Date.now() >= busyUntil - 50) {
        setSprite('idle');
        walker.className = 'pet-walker anim-jelly';
      }
    }, 1800);
  }

  function startIdleEmoteLoop() {
    setInterval(() => {
      if (Date.now() < busyUntil) return;
      const emotes = ['🎵', '✨', '💕'];
      const pick = emotes[Math.floor(Math.random() * emotes.length)];
      setSprite('happy');
      spawnParticles([pick]);
      setTimeout(() => {
        if (Date.now() >= busyUntil) setSprite('idle');
      }, 950);
    }, 4600);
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
      <div class="pet-main-row">
        <div class="pet-left-col" id="sharePetStage">
          <div class="pet-bubble" id="sharePetBubble">摸摸我！今天存錢嗎？</div>
          <div class="pet-walker anim-jelly" id="sharePetWalker">
            <img id="sharePetImg" class="pet-cat-img" alt="存錢小寵物" />
            <div class="pet-shadow"></div>
          </div>
        </div>
        <div class="pet-right-col">
          <div>
            <div class="pet-name-line" id="sharePetName">招財橘貓</div>
            <div class="pet-sub-title" id="sharePetLevel">Lv.1 存錢見習生 🌱</div>
          </div>
          <div class="pet-btn-pair">
            <button class="pet-action-btn" id="shareBtnPet">🐾 摸摸</button>
            <button class="pet-action-btn" id="shareBtnPlay">🎲 玩耍</button>
          </div>
          <button class="pet-action-btn primary-feed" id="shareBtnFeed">🪙 餵金幣存錢</button>
        </div>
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
    startIdleEmoteLoop();
  }

  if (typeof window.confirmDeposit === 'function') {
    const origConfirmDeposit = window.confirmDeposit;
    window.confirmDeposit = function () {
      const beforeLen = (typeof state !== 'undefined' && Array.isArray(state.deposits)) ? state.deposits.length : 0;
      origConfirmDeposit.apply(this, arguments);
      const afterLen = (typeof state !== 'undefined' && Array.isArray(state.deposits)) ? state.deposits.length : 0;
      if (afterLen > beforeLen) {
        hearts += 5;
        busyUntil = Date.now() + 2400;
        savePetState();
        applyThemeAndLabels('🎉 吃到金幣啦！+5 ❤️');
        setSprite('happy');
        spawnParticles(['🪙', '🎉', '❤️']);
      }
    };
  }

  document.addEventListener('DOMContentLoaded', mountPetCard);
})();
