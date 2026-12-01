/*!
 * Buildopsy sticky result panel
 * Keeps a calculator's result column in view while the input column scrolls,
 * and never lets it leave the calculator card.
 *
 * Markup
 *   <div data-sticky-scope>              optional: bounds how far the panel travels
 *     <div class="inputs">…</div>
 *     <aside data-sticky>…</aside>       required attribute on the result panel
 *   </div>
 *
 * Attributes on [data-sticky]
 *   data-sticky-offset="84"     gap below the sticky site header, px
 *                                (default: measured header height + 16)
 *   data-sticky-min-width="900" minimum viewport width to enable (default 900)
 *
 * Implementation notes
 *   - Uses native position: sticky. No scroll listeners, no rAF loops, no jank.
 *   - The panel only moves inside its scope, so it can never overlap content
 *     above or below the calculator card.
 *   - A panel taller than the viewport stays static, so nothing gets pinned
 *     where it cannot be reached.
 *   - Disabled automatically below the minimum width (stacked mobile layout).
 *   - The scope's overflow must allow sticky: use overflow: clip, not hidden.
 */
(function () {
  'use strict';

  var STYLE_ID = 'bs-sticky-panel-styles';

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent =
      '.bs-sticky-panel{align-self:start}' +
      '.bs-sticky-on{position:sticky;align-self:start;z-index:1}';
    document.head.appendChild(style);
  }

  function stickyOffset(panel) {
    var fixed = panel.getAttribute('data-sticky-offset');
    if (fixed) {
      var n = parseInt(fixed, 10);
      if (!isNaN(n)) return n;
    }
    var header = document.querySelector('.topbar');
    return header ? Math.round(header.getBoundingClientRect().height) + 16 : 84;
  }

  /* position: sticky is ignored inside an ancestor with overflow hidden.
     overflow: clip clips the same way but keeps sticky working. */
  function unclipAncestors(panel) {
    if (!(window.CSS && CSS.supports && CSS.supports('overflow', 'clip'))) return;
    var el = panel.parentElement;
    while (el && el !== document.body) {
      var cs = window.getComputedStyle(el);
      if (cs.overflow === 'hidden' || cs.overflowY === 'hidden') {
        el.style.overflow = 'clip';
      }
      el = el.parentElement;
    }
  }

  function setup(panel) {
    var scope = panel.closest('[data-sticky-scope]') || panel.parentElement;
    if (!scope) return;

    var minWidth = parseInt(panel.getAttribute('data-sticky-min-width') || '900', 10);
    var media = window.matchMedia('(min-width: ' + minWidth + 'px)');

    panel.classList.add('bs-sticky-panel');

    function fits() {
      var offset = stickyOffset(panel);
      var height = panel.getBoundingClientRect().height;
      return height + offset + 24 <= window.innerHeight;
    }

    function apply() {
      var on = media.matches && fits();
      panel.classList.toggle('bs-sticky-on', on);
      if (on) {
        unclipAncestors(panel);
        panel.style.top = stickyOffset(panel) + 'px';
      } else {
        panel.style.top = '';
      }
    }

    apply();

    window.addEventListener('resize', apply);
    if (media.addEventListener) media.addEventListener('change', apply);
    else if (media.addListener) media.addListener(apply);

    if (window.ResizeObserver) {
      var observer = new ResizeObserver(apply);
      observer.observe(panel);
    }

    // Layout shifts after images or fonts settle.
    window.addEventListener('load', apply);
  }

  function init() {
    var panels = document.querySelectorAll('[data-sticky]');
    if (!panels.length) return;
    injectStyles();
    for (var i = 0; i < panels.length; i++) setup(panels[i]);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.BuildopsySticky = { refresh: init };
})();
