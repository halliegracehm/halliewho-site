(function () {
  var data = JSON.parse(document.getElementById("quiz-data").textContent);
  var mc = data.mailchimp;
  var root = document.getElementById("quiz");
  var cur = 0, answers = [], email = "";

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    return n;
  }

  function progress(pct) {
    var bar = el("div", { class: "progress", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(Math.round(pct)) });
    var fill = el("span");
    bar.appendChild(fill);
    requestAnimationFrame(function () { fill.style.width = pct + "%"; });
    return bar;
  }

  function renderQuestion() {
    var q = data.qs[cur];
    root.innerHTML = "";
    root.appendChild(progress((cur / data.qs.length) * 100));
    root.appendChild(el("p", { class: "qcount" }, "Question " + (cur + 1) + " of " + data.qs.length));
    var h = el("h2", { class: "qtext", tabindex: "-1" }, q.t);
    root.appendChild(h);
    var ul = el("ul", { class: "opts" });
    q.os.forEach(function (o, i) {
      var li = el("li");
      var b = el("button", { type: "button", class: "opt", "aria-pressed": answers[cur] === i ? "true" : "false" }, o.t);
      b.addEventListener("click", function () {
        answers[cur] = i;
        b.setAttribute("aria-pressed", "true");
        setTimeout(function () {
          cur++;
          if (cur < data.qs.length) renderQuestion(); else renderGate();
        }, 180);
      });
      li.appendChild(b);
      ul.appendChild(li);
    });
    root.appendChild(ul);
    var nav = el("div", { class: "qnav" });
    var back = el("button", { type: "button", class: "linkbtn" }, "Back");
    back.disabled = cur === 0;
    back.addEventListener("click", function () { cur--; renderQuestion(); });
    nav.appendChild(back);
    root.appendChild(nav);
    if (cur > 0) h.focus();
  }

  function score() {
    var counts = {};
    answers.forEach(function (ai, qi) {
      var k = data.qs[qi].os[ai].k;
      counts[k] = (counts[k] || 0) + 1;
    });
    return Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })[0];
  }

  function sendToMailchimp(addr, resultTitle) {
    try {
      var frameName = "mc-frame-" + Date.now();
      var iframe = el("iframe", { name: frameName, title: "signup", style: "display:none" });
      document.body.appendChild(iframe);
      var form = el("form", { action: mc.action, method: "POST", target: frameName, style: "display:none" });
      var fields = { EMAIL: addr };
      fields[mc.botField] = "";
      if (mc.resultField) fields[mc.resultField] = resultTitle;
      for (var name in fields) {
        var input = el("input", { type: "hidden", name: name });
        input.value = fields[name];
        form.appendChild(input);
      }
      document.body.appendChild(form);
      form.submit();
      setTimeout(function () { form.remove(); }, 1000);
    } catch (e) { /* the result still shows even if signup fails */ }
  }

  function renderGate() {
    root.innerHTML = "";
    root.appendChild(progress(100));
    var wrap = el("div", { class: "gate" });
    var h = el("h2", { tabindex: "-1" }, "Your result is ready.");
    wrap.appendChild(h);
    wrap.appendChild(el("p", { class: "lede" }, "Want my notes too? I send honest thoughts, journal prompts, and new podcast episodes now and then. Unsubscribe anytime."));
    var form = el("form", { novalidate: "" });
    var field = el("div", { class: "field" });
    var label = el("label", { for: "email", class: "small", style: "position:absolute;left:-9999px" }, "Email address");
    var input = el("input", { id: "email", type: "email", autocomplete: "email", placeholder: "you@email.com", required: "" });
    var btn = el("button", { type: "submit", class: "btn" }, "Sign me up + show my result");
    field.appendChild(label); field.appendChild(input); field.appendChild(btn);
    var err = el("p", { class: "err", role: "alert" });
    form.appendChild(field); form.appendChild(err);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = input.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { err.textContent = "Enter an email like name@example.com."; input.focus(); return; }
      email = v;
      var key = score();
      sendToMailchimp(v, data.types[key].title);
      renderResult(key);
    });
    wrap.appendChild(form);
    var skip = el("button", { type: "button", class: "linkbtn skip" }, "No thanks, just show my result");
    skip.addEventListener("click", function () { renderResult(score()); });
    wrap.appendChild(skip);
    var back = el("button", { type: "button", class: "linkbtn small", style: "display:block;margin-top:14px" }, "Back to the last question");
    back.addEventListener("click", function () { cur = data.qs.length - 1; renderQuestion(); });
    wrap.appendChild(back);
    root.appendChild(wrap);
    h.focus();
  }

  function renderResult(key) {
    var r = data.types[key];
    root.innerHTML = "";
    var k = el("p", { class: "kicker" }, r.badge);
    var name = el("h2", { class: "result-name", tabindex: "-1" }, r.title);
    root.appendChild(k); root.appendChild(name);
    root.appendChild(el("p", { class: "body-serif" }, r.body));
    [[r.l1, r.t1], [r.l2, r.t2]].forEach(function (pair) {
      if (!pair[0]) return;
      var d = el("div", { class: "depth" });
      d.appendChild(el("h3", null, pair[0]));
      d.appendChild(el("p", null, pair[1]));
      root.appendChild(d);
    });
    var offer = el("div", { class: "offer" });
    offer.appendChild(el("h3", null, "Keep going with a journal made for you"));
    offer.appendChild(el("p", null, "Pages for You is a 30-day journal written around what you're carrying right now, so you can keep working with this pattern one page at a time. " + data.journalPrice + "."));
    var acts = el("div", { class: "actions" });
    acts.appendChild(el("a", { class: "btn", href: data.journalUrl + "?ref=" + r.slug }, "Get my journal"));
    acts.appendChild(el("a", { class: "btn ghost", href: r.url }, "Read the full pattern"));
    offer.appendChild(acts);
    root.appendChild(offer);
    if (r.picks && r.picks.length) {
      var pk = el("div", { class: "depth" });
      pk.appendChild(el("h3", null, "Or start small"));
      pk.appendChild(el("p", null, "Printables from my Etsy shop, picked for " + r.title + ". Instant download."));
      var grid = el("div", { class: "picks" });
      r.picks.forEach(function (x) {
        var a = el("a", { class: "pick", href: x.url });
        if (x.img) a.appendChild(el("img", { class: "pick-img", src: x.img, alt: x.name, loading: "lazy" }));
        a.appendChild(el("span", { class: "pick-name" }, x.name));
        a.appendChild(el("span", { class: "pick-why" }, x.why));
        var foot = el("span", { class: "pick-foot" });
        foot.appendChild(el("span", { class: "pick-price" }, x.price));
        foot.appendChild(el("span", { class: "pick-go" }, "See it on Etsy"));
        a.appendChild(foot);
        grid.appendChild(a);
      });
      pk.appendChild(grid);
      root.appendChild(pk);
    }
    if (data.share) root.appendChild(shareBlock(r));
    var again = el("div", { class: "actions" });
    var retake = el("button", { type: "button", class: "linkbtn" }, "Retake this quiz");
    retake.addEventListener("click", function () { cur = 0; answers = []; renderQuestion(); });
    again.appendChild(retake);
    again.appendChild(el("a", { href: data.hubUrl }, "Take another quiz"));
    root.appendChild(again);
    name.focus();
    window.scrollTo({ top: root.offsetTop - 20 });
  }

  // Share your result: sends friends to the quiz itself.
  function shareBlock(r) {
    var url = data.share.url;
    var text = "I got " + r.title + " on Hallie Who's \"" + data.share.quiz + "\" quiz. What's yours?";
    var box = el("div", { class: "share" });
    box.appendChild(el("h3", null, "Share your result"));
    box.appendChild(el("p", null, "Send it to someone you'd love to compare with."));
    var row = el("div", { class: "actions" });
    var msg = el("p", { class: "small", role: "status" });
    if (navigator.share) {
      var b = el("button", { type: "button", class: "btn" }, "Share");
      b.addEventListener("click", function () { navigator.share({ title: r.title, text: text, url: url }).catch(function () {}); });
      row.appendChild(b);
    }
    var copy = el("button", { type: "button", class: "btn ghost" }, "Copy link");
    copy.addEventListener("click", function () {
      var t = text + " " + url;
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { msg.textContent = "Copied. Paste it anywhere."; }, function () { msg.textContent = t; });
    });
    row.appendChild(copy);
    row.appendChild(el("a", { class: "btn ghost", target: "_blank", rel: "noopener", href: "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(url) }, "Facebook"));
    if (r.pin) row.appendChild(el("a", { class: "btn ghost", target: "_blank", rel: "noopener", href: "https://www.pinterest.com/pin/create/button/?url=" + encodeURIComponent(url) + "&media=" + encodeURIComponent(r.pin) + "&description=" + encodeURIComponent(text) }, "Pinterest"));
    box.appendChild(row); box.appendChild(msg);
    return box;
  }

  var start = document.getElementById("start-quiz");
  if (start) start.addEventListener("click", function () { start.parentNode.remove(); renderQuestion(); });
  else renderQuestion();
})();
