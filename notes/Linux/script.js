// The typing demo on the Overview page.
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var typer = document.getElementById('typer');
  if (typer && !reduce) {
    var script = [
      ['whoami', 'learner'],
      ['ls -la /etc | head -3', 'total 1204\ndrwxr-xr-x. 134 root root 8192 Dec 15 09:12 .\ndr-xr-xr-x.  18 root root  236 Nov 20 18:01 ..'],
      ['sudo systemctl enable --now sshd', 'Created symlink … → sshd.service.'],
      ['grep -c bash /etc/passwd', '3'],
      ['tar -czvf backup.tar.gz ~/notes', 'notes/\nnotes/linux.md']
    ];
    var si = 0;
    var cmdHTML = function(t){ return t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/(^|\s)(-{1,2}[\w=.\/-]+)/g, '$1<span class="f">$2</span>').replace(/^(sudo )?(\w+)/, function(m,a,b){ return (a ? '<span class="su">sudo</span> ' : '') + '<span class="b">' + b + '</span>'; }); };
    var out = '';
    var typeLine = function(){
      var s = script[si % script.length], i = 0;
      var base = out + '<span class="su">$</span> ';
      (function step(){
        typer.innerHTML = base + cmdHTML(s[0].slice(0, i));
        if (i++ < s[0].length) return setTimeout(step, 45 + Math.random()*40);
        out = base + cmdHTML(s[0]) + '\n' + s[1].replace(/&/g,'&amp;').replace(/</g,'&lt;') + '\n';
        var lines = out.split('\n'); if (lines.length > 11) out = lines.slice(lines.length - 11).join('\n');
        typer.innerHTML = out; si++; setTimeout(typeLine, 1300);
      })();
    };
    out = ''; typeLine();
  }
})();
