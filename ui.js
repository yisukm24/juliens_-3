(function () {
  const hud = document.getElementById('hud');
  const btnPause = document.getElementById('btn-pause');
  const iconPause = document.getElementById('icon-pause');
  const btnShot = document.getElementById('btn-shot');
  const btnHide = document.getElementById('btn-hide');
  const canvas = document.getElementById('gl');

  const PAUSE_SVG = '<line x1="9" y1="6" x2="9" y2="18"></line><line x1="15" y1="6" x2="15" y2="18"></line>';
  const PLAY_SVG = '<polygon points="8 6 19 12 8 18 8 6"></polygon>';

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