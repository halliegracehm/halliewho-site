// Joins Hallie's email list through the app, which adds labels and sends the welcome email.
// If that can't be reached, it falls back to the plain Mailchimp form so no signup is lost.
window.hwSignup = function (info, mc, resultText) {
  function plain() {
    try {
      var name = "mc-" + Date.now(), frame = document.createElement("iframe");
      frame.name = name; frame.title = "signup"; frame.style.display = "none"; document.body.appendChild(frame);
      var form = document.createElement("form");
      form.action = mc.action; form.method = "POST"; form.target = name; form.style.display = "none";
      var fields = { EMAIL: info.email }; fields[mc.botField] = "";
      if (mc.resultField) fields[mc.resultField] = resultText;
      for (var k in fields) { var i = document.createElement("input"); i.type = "hidden"; i.name = k; i.value = fields[k]; form.appendChild(i); }
      document.body.appendChild(form); form.submit();
      setTimeout(function () { form.remove(); }, 1000);
    } catch (e) { /* the page still works even if signup fails */ }
  }
  try {
    fetch(mc.signupUrl, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(info), keepalive: true })
      .then(function (r) { if (!r.ok) plain(); }, plain);
  } catch (e) { plain(); }
};
