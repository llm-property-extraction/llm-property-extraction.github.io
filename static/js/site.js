(function () {
  "use strict";

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // the repairs in three sections, Image, Blender, SVG (two cards to a row); the buttons jump to each
  var mt = document.getElementById("medium-tabs"), host = document.getElementById("edit-host");
  if (mt && host) {
    var groups = {}, ORDER = ["Image", "Blender", "SVG"];
    var cards = [];
    Array.prototype.slice.call(host.querySelectorAll(".edit-grid.images .card")).forEach(function (c) { cards.push([c, "Image"]); });
    Array.prototype.slice.call(host.querySelectorAll(".edit-panes .card")).forEach(function (c) {
      var tag = c.querySelector(".name.medium .tag");
      cards.push([c, tag ? tag.textContent : "Blender"]);
    });
    host.innerHTML = "";
    ORDER.forEach(function (m) {
      var g = el("div", "repair-group");
      g.id = "repair-" + m.toLowerCase();
      g.appendChild(el("h4", "group-title", m));
      g.appendChild(el("div", "repair-grid"));
      groups[m] = g;
    });
    cards.forEach(function (x) { x[0].dataset.medium = x[1]; groups[x[1]].lastChild.appendChild(x[0]); });
    ORDER.forEach(function (m) {
      if (!groups[m].lastChild.children.length) return;
      host.appendChild(groups[m]);
      var b = el("button", "", m);
      b.type = "button";
      b.addEventListener("click", function () { groups[m].scrollIntoView({ behavior: "smooth", block: "start" }); });
      mt.appendChild(b);
    });
  }

  var links = Array.prototype.slice.call(document.querySelectorAll(".topnav a"));
  var targets = links.map(function (a) { return document.querySelector(a.getAttribute("href")); });
  function spy() {
    var y = window.scrollY + window.innerHeight * 0.3, on = -1;
    targets.forEach(function (t, i) { if (t && t.offsetTop <= y) on = i; });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) on = links.length - 1;
    links.forEach(function (a, i) { a.classList.toggle("active", i === on); });
  }
  window.addEventListener("scroll", spy, { passive: true });
  spy();

})();
