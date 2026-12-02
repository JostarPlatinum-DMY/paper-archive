(() => {
  const translate = text => window.portfolioTranslate?.(text) ?? text;
  window.initMovieAlbum = front => {
    const film = front.querySelector('.case-film'), video = film.querySelector('video');
    const play = film.querySelector('.movie-play'), cinema = film.querySelector('.movie-cinema-toggle');
    const stage = film.querySelector('.movie-stage'), error = film.querySelector('.case-film-error');
    const music = document.querySelector('.record-player audio');
    stage.style.setProperty('--movie-poster', `url("${video.getAttribute('poster')}")`);
    video.controls = false;
    let theater, marker, returnFocus;
    function failed(reason) {
      if (reason?.name === 'AbortError') return;
      error.hidden = false; video.controls = true; play.hidden = true;
    }
    play.addEventListener('click', () => {
      error.hidden = true; music.pause(); video.controls = true;
      play.disabled = true;
      video.play().catch(failed).finally(() => { play.disabled = false; });
    });
    video.addEventListener('playing', () => { play.hidden = true; video.controls = true; error.hidden = true; music.pause(); });
    video.addEventListener('play', () => music.pause());
    video.addEventListener('error', () => failed());
    function moveFilm(parent, before = null) {
      // moveBefore preserves the media session; older browsers retain position via the same element.
      const time = video.currentTime, playing = !video.paused;
      if (parent.moveBefore && parent.isConnected && film.isConnected) parent.moveBefore(film, before);
      else {
        parent.insertBefore(film, before);
        if (Number.isFinite(time) && video.readyState) video.currentTime = time;
        if (playing) video.play().catch(failed);
      }
    }
    function close() {
      if (!theater) return;
      const old = theater; theater = undefined;
      moveFilm(marker.parentNode, marker); marker.remove();
      old.close(); old.remove();
      cinema.hidden = false; returnFocus?.focus({ preventScroll: true });
      if (window.closeMovieCinema === close) window.closeMovieCinema = undefined;
    }
    cinema.addEventListener('click', () => {
      if (theater) return;
      returnFocus = cinema; marker = document.createComment('movie position'); film.before(marker);
      theater = document.createElement('dialog'); theater.className = 'movie-theater';
      theater.setAttribute('aria-label', translate('影院模式'));
      const exit = document.createElement('button'); exit.type = 'button'; exit.className = 'movie-theater-exit';
      exit.textContent = translate('返回影像册'); theater.append(exit);
      document.querySelector('#reader').append(theater); theater.showModal(); moveFilm(theater);
      cinema.hidden = true; window.closeMovieCinema = close;
      exit.addEventListener('click', close);
      theater.addEventListener('cancel', event => { event.preventDefault(); event.stopPropagation(); close(); });
      theater.addEventListener('click', event => { if (event.target === theater) close(); });
      exit.focus();
    });
  };
})();
