// Load the shared navbar and footer into whichever placeholder the page has.
// Absolute paths ("/components/...") work from every page, including /project/*/.
function loadComponent(url, ids) {
  var el = ids.map(function (id) { return document.getElementById(id); }).filter(Boolean)[0];
  if (!el) return;
  fetch(url)
    .then(function (response) { return response.text(); })
    .then(function (html) { el.innerHTML = html; });
}

loadComponent('/components/navbar.html', ['navbar', 'project-navbar']);
loadComponent('/components/footer.html', ['footer', 'project-footer']);
