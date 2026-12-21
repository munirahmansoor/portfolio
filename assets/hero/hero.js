// Animated hero: tap to play the hand, and a Pause motion button.
// Everything else is CSS, so the hero still works if this file doesn't load.
(function () {
  document.querySelectorAll('.hero').forEach(function (hero) {
    var hand = hero.querySelector('.hand');
    var pause = hero.querySelector('.hero__pause');

    // Tap or Enter/Space toggles the hand, so touch and keyboard users get it too.
    if (hand) {
      hand.addEventListener('click', function () {
        var on = hand.getAttribute('aria-pressed') !== 'true';
        hand.setAttribute('aria-pressed', String(on));
        hand.classList.toggle('is-on', on);
      });
    }

    // Pause motion: freezes the hello cycle and the hand.
    if (pause) {
      pause.addEventListener('click', function () {
        var paused = pause.getAttribute('aria-pressed') !== 'true';
        pause.setAttribute('aria-pressed', String(paused));
        pause.textContent = paused ? 'Play motion' : 'Pause motion';
        hero.classList.toggle('is-paused', paused);
      });
    }
  });
})();
