// Recall mode on the Commands page of every lesson.
(function () {
  // Recall mode closes every command and hides what it does until you open it.
  document.querySelectorAll('.page').forEach(function (page) {
    var commands = page.querySelectorAll('.command');
    if (!commands.length) return;
    var button = document.createElement('button');
    button.type = 'button'; button.className = 'btn recall'; button.textContent = 'Recall mode';
    button.setAttribute('aria-pressed', 'false');
    button.title = 'Hide the explanations and try to remember what each command does';
    page.querySelector('.page-tools').append(button);
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.recall')) return;
    var on = document.body.classList.toggle('recalling');
    document.querySelectorAll('.recall').forEach(function (b) { b.setAttribute('aria-pressed', on); });
    document.querySelectorAll('.command').forEach(function (d) { d.open = !on; });
  });
})();
