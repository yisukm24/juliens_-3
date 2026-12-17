(function () {
  const hud = document.getElementById('hud');
  const btnMusic = document.getElementById('btn-music');
  const iconMusic = document.getElementById('icon-music');
  const btnPause = document.getElementById('btn-pause');
  const iconPause = document.getElementById('icon-pause');
  const btnShot = document.getElementById('btn-shot');
  const btnHide = document.getElementById('btn-hide');
  const canvas = document.getElementById('gl');
  const bgm = document.getElementById('bgm');

  const PAUSE_SVG = '<line x1="9" y1="6" x2="9" y2="18"></line><line x1="15" y1="6" x2="15" y2="18"></line>';
  const PLAY_SVG = '<polygon points="8 6 19 12 8 18 8 6"></polygon>';
  const VOL_ON_SVG = '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>';
  const VOL_OFF_SVG = '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line>';

  let musicStarted = false;
  let userMuted = false;

  function fadeInAudio() {
    bgm.volume = 0.05;
    const targetVol = 0.7;
    const step = setInterval(() => {
      if (bgm.paused || userMuted) {
        clearInterval(step);
        return;
      }
      if (bgm.volume < targetVol - 0.05) {
        bgm.volume += 0.05;
      } else {
        bgm.volume = targetVol;
        clearInterval(step);
      }
    }, 100);
  }

  function tryPlayMusic() {
    if (musicStarted || userMuted) return;
    bgm.play().then(() => {
      musicStarted = true;
      iconMusic.innerHTML = VOL_ON_SVG;
      fadeInAudio();
      window.removeEventListener('pointerdown', tryPlayMusic);
      window.removeEventListener('touchstart', tryPlayMusic);
      window.removeEventListener('click', tryPlayMusic);
    }).catch(() => {});
  }

  window.addEventListener('pointerdown', tryPlayMusic);
  window.addEventListener('touchstart', tryPlayMusic);
  window.addEventListener('click', tryPlayMusic);

  btnMusic.addEventListener('click', e => {
    e.stopPropagation();
    if (bgm.paused) {
      userMuted = false;
      bgm.play().then(() => {
        musicStarted = true;
        iconMusic.innerHTML = VOL_ON_SVG;
        fadeInAudio();
      }).catch(err => console.error('Error al reproducir audio:', err));
    } else {
      userMuted = true;
      bgm.pause();
      iconMusic.innerHTML = VOL_OFF_SVG;
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !bgm.paused) {
      bgm.pause();
    } else if (!document.hidden && musicStarted && !userMuted) {
      bgm.play().catch(() => {});
    }
  });

  btnPause.addEventListener('click', e => {
    e.stopPropagation();
    paused = !paused;
    iconPause.innerHTML = paused ? PLAY_SVG : PAUSE_SVG;
  });

  btnShot.addEventListener('click', e => {
    e.stopPropagation();
    const link = document.createElement('a');
    link.download = 'tulipanes.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  });

  btnHide.addEventListener('click', e => {
    e.stopPropagation();
    hud.classList.toggle('clean');
  });
})();