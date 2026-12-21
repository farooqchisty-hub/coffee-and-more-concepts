/* Visit: the sign lights once the stream has had time to reach it. */
(function () {
  const s = document.querySelector('.vsign'); if (!s) return;
  setTimeout(() => s.classList.add('on'), (window.OP && window.OP.RM) ? 0 : 1300);
})();
