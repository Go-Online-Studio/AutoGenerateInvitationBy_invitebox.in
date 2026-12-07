/* ══════════════════════════════════════════════════════════════
   0. CSS THEME TOKEN HELPER & MINIMAL FIRST-SECTION LOADER (MAX 3s)
══════════════════════════════════════════════════════════════ */
function getCssVar(name, fallback) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

(function initPageLoader() {
  const loader = document.getElementById('page-loader');
  if (!loader) return;

  let finished = false;
  function dismiss() {
    if (finished) return;
    finished = true;
    loader.classList.add('is-done');
    setTimeout(() => loader.remove(), 420);
  }

  // Hard 3-second maximum cap
  const maxTimer = setTimeout(dismiss, 3000);

  

  Promise.all(
    heroAssets.map((src) => new Promise((resolve) => {
      const img = new Image();
      img.onload = resolve;
      img.onerror = resolve;
      img.src = src;
      if (img.complete) resolve();
    }))
  ).then(() => {
    clearTimeout(maxTimer);
    dismiss();
  });
})();

/* ══════════════════════════════════════════════════════════════
   1. SAFE VIEWPORT HEIGHT (--actual-vh) & SCROLL RESTORATION
══════════════════════════════════════════════════════════════ */
if ('scrollRestoration' in history) {
  history.scrollRestoration = 'manual';
}
window.scrollTo(0, 0);

function setActualVh() {
  const vh = window.innerHeight * 0.01;
  document.documentElement.style.setProperty('--actual-vh', `${vh}px`);
}
setActualVh();
window.addEventListener('resize', setActualVh);

/* ══════════════════════════════════════════════════════════════
   2. INTRO ANIMATION, MUSIC FAB & SCROLL INDICATOR UNLOCK
══════════════════════════════════════════════════════════════ */
const introOverlay = document.getElementById('intro-overlay');
const musicFab = document.getElementById('music-fab');
const bgAudio = document.getElementById('bg-audio');
const iconSoundOn = document.getElementById('icon-sound-on');
const iconSoundOff = document.getElementById('icon-sound-off');
const scrollCue = document.getElementById('scroll-cue');

let introPlayed = false;
let isMusicPlaying = false;

/* Pluggable Opening Styles Registry:
   Switch active style via <div id="intro-overlay" data-opening="door|envelope|ribbon">
   or ?opening=door|envelope|ribbon in URL, or add new entries below. */
const OPENING_STYLES = {
  door: {
    unlockDelay: 1300,
    open(overlay) {
      overlay.classList.add('opened');
    },
    reset(overlay) {
      overlay.classList.remove('opened');
    }
  },
  envelope: {
    unlockDelay: 1650,
    open(overlay) {
      const wrapper = overlay.querySelector('.envelope-wrapper');
      if (wrapper) wrapper.classList.add('envelope-open');
      setTimeout(() => {
        overlay.classList.add('opened');
      }, 950);
    },
    reset(overlay) {
      const wrapper = overlay.querySelector('.envelope-wrapper');
      if (wrapper) wrapper.classList.remove('envelope-open');
      overlay.classList.remove('opened');
    }
  },
  ribbon: {
    unlockDelay: 1550,
    open(overlay) {
      const stage = overlay.querySelector('.ribbon-stage');
      if (stage) stage.classList.add('untied');
      setTimeout(() => {
        overlay.classList.add('opened');
      }, 900);
    },
    reset(overlay) {
      const stage = overlay.querySelector('.ribbon-stage');
      if (stage) stage.classList.remove('untied');
      overlay.classList.remove('opened');
    }
  }
};

function getOpeningStyleId() {
  const param = new URLSearchParams(window.location.search).get('opening');
  if (param && OPENING_STYLES[param]) return param;
  const attr = introOverlay?.dataset.opening;
  return attr && OPENING_STYLES[attr] ? attr : 'door';
}

function setOpeningStyle(styleId) {
  if (!introOverlay || !OPENING_STYLES[styleId]) return;
  introOverlay.dataset.opening = styleId;
  introOverlay.querySelectorAll('.opening-style').forEach((el) => {
    el.classList.toggle('is-active', el.dataset.openingId === styleId);
  });
}

setOpeningStyle(getOpeningStyleId());
window.setOpeningStyle = setOpeningStyle;

function updateAudioIcons(playing) {
  iconSoundOn.style.display = playing ? 'block' : 'none';
  iconSoundOff.style.display = playing ? 'none' : 'block';
}

function playBackgroundMusic() {
  if (!bgAudio) return;
  bgAudio.play().then(() => {
    isMusicPlaying = true;
    updateAudioIcons(true);
  }).catch(() => {
    isMusicPlaying = false;
    updateAudioIcons(false);
  });
}

function handleIntroTap() {
  if (introPlayed) return;
  introPlayed = true;

  const activeId = getOpeningStyleId();
  const styleHandler = OPENING_STYLES[activeId] || OPENING_STYLES.door;

  // Trigger selected opening animation
  styleHandler.open(introOverlay);

  // Start background music immediately on user tap gesture
  playBackgroundMusic();

  // After intro animation finishes, enable scroll & show FAB + scroll cue
  setTimeout(() => {
    document.body.classList.add('unlocked');
    musicFab.classList.add('visible');
    scrollCue.classList.add('visible');
    initScratchCard();
  }, styleHandler.unlockDelay);
}

introOverlay.addEventListener('click', handleIntroTap);
introOverlay.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') handleIntroTap();
});

musicFab.addEventListener('click', (e) => {
  e.stopPropagation();
  if (isMusicPlaying) {
    bgAudio.pause();
    isMusicPlaying = false;
    updateAudioIcons(false);
  } else {
    playBackgroundMusic();
  }
});

scrollCue.addEventListener('click', () => {
  document.getElementById('sec-families').scrollIntoView({ behavior: 'smooth' });
});

window.addEventListener('scroll', () => {
  if (window.scrollY > 40) {
    scrollCue.classList.add('hidden');
  } else if (introPlayed) {
    scrollCue.classList.remove('hidden');
  }
}, { passive: true });

