(function () {
  var r = document.documentElement;
  r.classList.add('js');
  try {
    var p = JSON.parse(localStorage.getItem('at:prefs') || '{}');
    r.dataset.theme = p.theme === 'light' ? 'light' : 'dark';
    if ([112, 125, 150].indexOf(p.text) > -1) r.dataset.text = String(p.text);
    if (p.contrast === true) r.dataset.contrast = 'more';
    if (p.motion === true) r.dataset.motion = 'reduce';
    if (p.links === true) r.dataset.links = 'underline';
    if (p.spacing === true) r.dataset.spacing = 'wide';
    if (p.font === true) r.dataset.font = 'simple';
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.content = r.dataset.theme === 'light' ? '#F7FCEC' : '#0B1533';
  } catch (e) {}
})();
