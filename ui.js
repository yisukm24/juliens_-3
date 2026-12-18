// Variables globales de audio accesibles desde main.js
window.audioReactive = { bass: 0, treble: 0 };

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
  let audioCtx = null;
  let analyser = null;
  let dataArray = null;

  bgm.volume = 0.78;
  bgm.playbackRate = 0.90;     
  bgm.preservesPitch = true;  
  bgm.webkitPreservesPitch = false;


  function setupAnalyser() {
    if (audioCtx) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContext();
      const source = audioCtx.createMediaElementSource(bgm);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.86; // Suavizado sedoso ideal para Mitski
      source.connect(analyser);
      analyser.connect(audioCtx.destination);
      dataArray = new Uint8Array(analyser.frequencyBinCount);
    } catch (e) {
      analyser = null;
    }
  }

  // Actualiza suavemente los niveles de graves (piano/bajo) y agudos (voz/cuerdas)
  function updateAudioLevels() {
    if (analyser && !bgm.paused && dataArray) {
      analyser.getByteFrequencyData(dataArray);
      let bassSum = 0;
      for (let i = 1; i <= 10; i++) bassSum += dataArray[i];
      let trebleSum = 0;
      for (let i = 18; i <= 55; i++) trebleSum += dataArray[i];

      const rawBass = (bassSum / 10) / 255;
      const rawTreble = (trebleSum / 38) / 255;

      window.audioReactive.bass += (rawBass - window.audioReactive.bass) * 0.12;
      window.audioReactive.treble += (rawTreble - window.audioReactive.treble) * 0.14;
    } else {
      window.audioReactive.bass *= 0.92;
      window.audioReactive.treble *= 0.92;
    }
    requestAnimationFrame(updateAudioLevels);
  }
  updateAudioLevels();

  function playAudio() {
    setupAnalyser();
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    if (bgm.readyState === 0) bgm.load();
    const promise = bgm.play();
    if (promise !== undefined) {
      promise.then(() => {
        musicStarted = true;
        userMuted = false;
        iconMusic.innerHTML = VOL_ON_SVG;
        window.removeEventListener('pointerdown', autoStart);
        window.removeEventListener('touchstart', autoStart);
        window.removeEventListener('click', autoStart);
      }).catch(() => {});
    }
  }

  function autoStart() {
    if (!musicStarted && !userMuted) playAudio();
  }

  window.addEventListener('pointerdown', autoStart);
  window.addEventListener('touchstart', autoStart);
  window.addEventListener('click', autoStart);

  btnMusic.addEventListener('click', e => {
    e.stopPropagation();
    if (bgm.paused) {
      playAudio();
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
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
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