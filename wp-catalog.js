/* Страницы каталога: карточки приходят с сервера, здесь — значки и перевод названий при смене языка */
(() => {
  const ZP = window.ZP;
  document.querySelectorAll('.card-icons[data-icons]').forEach(el => {
    el.innerHTML = ZP.iconKeys(el.dataset.icons.split(',')).map(k => `<i data-ic="${k}">${ZP.iconSvg(k)}</i>`).join('');
  });
  const apply = () => {
    document.querySelectorAll('[data-tr]').forEach(el => { el.textContent = ZP.tr(el.dataset.tr); });
    document.querySelectorAll('[data-tr-alt]').forEach(el => { el.alt = ZP.tr(el.dataset.trAlt); });
    document.querySelectorAll('[data-ic]').forEach(el => { el.title = ZP.iconLabel(el.dataset.ic); });
  };
  apply();
  document.addEventListener('zp:lang', apply);
})();
