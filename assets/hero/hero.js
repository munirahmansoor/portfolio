// Animated hero: tap to play the hand, the portrait following the pointer, and a Pause motion button.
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

    // The portrait looks towards the mouse, the same way as the portrait in the network view
    // (network.js): it faces left or right, and turns up or down (up to 40°).
    // It listens on the home page too, since the hero is an iframe. Touch screens leave it as drawn.
    var head = hero.querySelector('.me__head');
    if (head && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      var lookAt = null;
      var look = function (x, y) { // x, y in this frame's coordinates
        if (!lookAt) requestAnimationFrame(function () {
          var r = head.getBoundingClientRect();
          var dx = lookAt[0] - (r.left + r.width / 2), dy = lookAt[1] - (r.top + r.height / 2);
          lookAt = null;
          if (hero.classList.contains('is-paused') || Math.hypot(dx, dy) < 20) return; // still when the mouse is on the face
          var right = dx > 0, turn = Math.max(-40, Math.min(40, Math.atan2(dy, Math.abs(dx)) * 180 / Math.PI));
          // The drawing faces right, so it is mirrored to face left.
          head.style.transform = 'rotate(' + (right ? turn : -turn).toFixed(1) + 'deg) scaleX(' + (right ? 1 : -1) + ')';
        });
        lookAt = [x, y];
      };
      addEventListener('mousemove', function (e) { look(e.clientX, e.clientY); }, { passive: true });
      try {
        var box = window.frameElement;
        if (box) parent.document.addEventListener('mousemove', function (e) {
          var f = box.getBoundingClientRect();
          look(e.clientX - f.left, e.clientY - f.top);
        }, { passive: true });
      } catch (e) {}
    }

    // "Hello!" types itself out letter by letter, rests, deletes and starts again.
    // With reduced motion the word just shows.
    var typed = hero.querySelector('.hello__typed');
    if (typed && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      var word = typed.getAttribute('data-type'), n = 0, deleting = false;
      var tick = function () {
        if (hero.classList.contains('is-paused')) return setTimeout(tick, 300);
        n += deleting ? -1 : 1;
        typed.textContent = word.slice(0, n);
        var resting = !deleting && n === word.length;
        typed.classList.toggle('is-typing', !resting && n > 0);
        if (resting) deleting = true;
        else if (deleting && n === 0) deleting = false;
        // type ~6 letters a second, hold the word 2s, delete faster, short pause when empty
        setTimeout(tick, resting ? 2000 : deleting ? (n === 0 ? 600 : 70) : (n === 0 ? 600 : 150));
      };
      typed.textContent = '';
      setTimeout(tick, 500);
    }

    // Pause motion: freezes the hello typing and the hand.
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
