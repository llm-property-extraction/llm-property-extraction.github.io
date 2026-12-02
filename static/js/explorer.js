(function () {
  "use strict";
  var D = window.DATA;
  var cur = 0;
  var open = false;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function ptext(tag, cls, text) {
    var e = el(tag, cls), at = 0;
    (D.spans[text] || []).forEach(function (sp) {
      e.appendChild(document.createTextNode(text.slice(at, sp[0])));
      e.appendChild(el("span", sp[2] === "s" ? "ps" : "pa", text.slice(sp[0], sp[1])));
      at = sp[1];
    });
    e.appendChild(document.createTextNode(text.slice(at)));
    return e;
  }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  function tabs(host, names, pick, idx) {
    host.innerHTML = "";
    names.forEach(function (n, i) {
      var b = el("button", i === idx ? "on" : "", n);
      b.type = "button";
      b.addEventListener("click", function () { pick(i); });
      host.appendChild(b);
    });
  }
  function classTabs() {
    $$('.tabs[data-sync="class"]').forEach(function (h) {
      tabs(h, D.classes.map(function (c) { return c.name; }), function (i) {
        var y = h.getBoundingClientRect().top;
        cur = i;
        renderClass();
        window.scrollBy(0, h.getBoundingClientRect().top - y);
      }, cur);
      if (h.classList.contains("class-tabs") && h.children[4]) h.insertBefore(el("span", "tab-break"), h.children[5] || null);
    });
  }
  function renderClass() {
    classTabs();
    var q = document.getElementById("query");
    if (q) {
      q.innerHTML = "";
      q.append(el("span", "qlab", "Query class: "), el("span", "quote", "\u201c" + D.classes[cur].query + "\u201d"));
    }
    renderStage();
    renderDSL();
  }

  function renderStage() {
    var c = D.classes[cur];
    var stage = $("#stage");
    stage.innerHTML = "";
    stage.classList.toggle("open", open);
    var sc = el("div", "scroller"), row = el("div", "row");
    sc.appendChild(row);
    // the query and the toggle, centred above the panel; the open process (iteration bar and iterations) inside it
    var head = el("div", "stage-head");
    var nq = el("span", "nav-query");
    nq.append(el("span", "qlab", "Query class: "), el("span", "quote", "\u201c" + c.query + "\u201d"));
    var tog = el("button", "toggle", open ? "Hide process" : "Show process");
    tog.type = "button";
    tog.addEventListener("click", function () { setOpen(!open); });
    head.append(nq, tog);
    var body = el("div", "stage-body");
    body.append(navBar(c, sc), sc);
    stage.append(head, body);
    c.iterations.forEach(function (it) { row.appendChild(iterCol(it)); });
    row.appendChild(finalCol(c));
    syncBar();
  }

  function navBar(c, sc) {
    var bar = el("div", "navbar"), btns = el("div", "nav-btns");
    function cols() { return Array.prototype.slice.call(sc.querySelectorAll(".it")); }
    function leftOf(col) { return col.getBoundingClientRect().left - sc.getBoundingClientRect().left + sc.scrollLeft; }
    function current() {
      var cs = cols();
      for (var i = 0; i < cs.length; i++) if (leftOf(cs[i]) >= sc.scrollLeft - 4) return i;
      return cs.length - 1;
    }
    function go(i) {
      var cs = cols();
      if (i >= cs.length) { sc.scrollTo({ left: sc.scrollWidth, behavior: "smooth" }); top.scrollLeft = sc.scrollWidth; return; }
      i = Math.max(0, i);
      cs[i].classList.remove("closed");
      syncBar();
      var x = Math.max(0, leftOf(cs[i]) - 8);
      sc.scrollTo({ left: x, behavior: "smooth" });
      top.scrollLeft = x;
    }
    c.iterations.forEach(function (it, i) {
      var b = el("button", "jump-it", String(it.k));
      b.type = "button";
      b.title = "Iteration " + it.k;
      b.addEventListener("click", function () { go(i); });
      btns.appendChild(b);
    });
    var top = el("div", "topscroll"), inner = el("div", "topscroll-inner");
    top.appendChild(inner);
    top.addEventListener("scroll", function () { if (Math.abs(sc.scrollLeft - top.scrollLeft) > 1) sc.scrollLeft = top.scrollLeft; });
    sc.addEventListener("scroll", function () { if (Math.abs(top.scrollLeft - sc.scrollLeft) > 1) top.scrollLeft = sc.scrollLeft; });
    bar.appendChild(el("span", "nav-lab", "Jump to iteration:"));
    bar.appendChild(btns);
    bar.appendChild(top);
    return bar;
  }
  function setBleed() {
    var m = $("#explorer .container") || $("main");
    if (!m) return;
    var left = m.getBoundingClientRect().left + parseFloat(getComputedStyle(m).paddingLeft);
    document.documentElement.style.setProperty("--bleed", Math.max(0, Math.round(Math.min(left - 24, 260))) + "px");
    document.documentElement.style.setProperty("--bleed-h", Math.max(0, Math.round(Math.min(left - 24, 190))) + "px");
  }
  setBleed();
  window.addEventListener("resize", setBleed);
  function setOpen(v) {
    open = v;
    setBleed();
    $("#stage").classList.toggle("open", open);
    var tog = $("#stage .toggle");
    if (tog) tog.textContent = open ? "Hide process" : "Show process";
    if (open) $("#stage .scroller").scrollLeft = 0;
    syncBar();
  }
  function syncBar() {
    var sc = document.querySelector("#stage .scroller"), inner = document.querySelector("#stage .topscroll-inner");
    if (sc && inner) inner.style.width = sc.scrollWidth + "px";
  }
  window.addEventListener("resize", syncBar);

  // drag the open process sideways with the mouse (touch scrolls natively); a drag does not count as a click
  (function () {
    var drag = null;
    document.addEventListener("pointerdown", function (e) {
      var sc = e.target.closest && e.target.closest("#stage.open .scroller");
      if (!sc || e.pointerType !== "mouse" || e.button !== 0 || e.target.closest(".final")) return;
      drag = { sc: sc, x: e.clientX, s: sc.scrollLeft, moved: false };
    });
    document.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 5) { drag.moved = true; drag.sc.classList.add("dragging"); }
      if (drag.moved) {
        drag.sc.scrollLeft = drag.s - dx;
        if (window.getSelection) window.getSelection().removeAllRanges();
        e.preventDefault();
      }
    });
    function end() {
      if (!drag) return;
      var d = drag;
      drag = null;
      if (!d.moved) return;
      d.sc.classList.remove("dragging");
      var stop = function (ev) { ev.stopPropagation(); ev.preventDefault(); };
      window.addEventListener("click", stop, true);
      setTimeout(function () { window.removeEventListener("click", stop, true); }, 0);
    }
    document.addEventListener("pointerup", end);
    document.addEventListener("pointercancel", end);
  })();

  function iterCol(it) {
    var col = el("div", "it");
    col.dataset.k = it.k;
    var nr = el("div", "node-row"), node = el("button", "node", "Iteration " + it.k);
    node.type = "button";
    node.addEventListener("click", function () { col.classList.toggle("closed"); syncBar(); });
    nr.appendChild(node);
    col.appendChild(nr);
    var br = el("div", "branch");
    if (it.k > 0) {
      br.appendChild(el("div", "item glabel", "Sufficiency counterexamples"));
      if (!it.cx.length) br.appendChild(el("div", "item box none", "none"));
      it.cx.forEach(function (cx) {
        var b = el("div", "item box cx");
        b.dataset.id = cx.id;
        b.tabIndex = 0;
        b.append(el("span", "id", cx.id), el("span", "kind", cx.kind), el("div", "detail", cx.looks));
        var pick = function () {
          var on = !b.classList.contains("on");
          $$(".cx", col).forEach(function (x) { x.classList.remove("on"); });
          $$(".atom", col).forEach(function (x) { x.classList.remove("lit"); });
          if (on) {
            b.classList.add("on");
            $$(".atom", col).forEach(function (s) {
              if ((" " + s.dataset.ro + " ").indexOf(" " + cx.id + " ") >= 0) s.classList.add("lit");
            });
          }
        };
        b.addEventListener("click", pick);
        b.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
        br.appendChild(b);
      });
    }
    if (it.st.length) {
      br.appendChild(el("div", "item glabel", "Properties"));
      it.st.forEach(function (st) {
        st.atoms.forEach(function (a) {
          var b = atomEl(a, st.ro, st.reason);
          b.addEventListener("mouseenter", function () {
            st.ro.forEach(function (id) { var x = $('.cx[data-id="' + id + '"]', col); if (x) x.classList.add("lit"); });
          });
          b.addEventListener("mouseleave", function () { $$(".cx", col).forEach(function (x) { x.classList.remove("lit"); }); });
          br.appendChild(b);
        });
      });
    }
    col.appendChild(br);
    return col;
  }

  function atomEl(a, ro, reason) {
    var w = el("div", "item box atom" + (a.final ? "" : " out"));
    w.dataset.n = a.n;
    w.dataset.ro = (ro || []).join(" ");
    w.tabIndex = 0;
    var line = el("div", "atom-line");
    line.append(el("span", "pn", "P" + a.n), ptext("span", "atext", a.text));
    var TAG = { widened: "necessity check", corrected: "necessity check", variable: "tautology" };
    if (a.outcome !== "necessary") line.appendChild(el("span", "tag", TAG[a.outcome] || a.outcome));
    if (a.implied_by) line.appendChild(el("span", "tag", "redundant"));
    w.appendChild(line);
    if (ro && ro.length) w.appendChild(el("div", "ro", "→ " + ro.join(", ")));
    if (a.nec || a.implied_by || reason) {
      var d = el("div", "detail");
      if (reason) d.append(el("div", "dl", "Reasoning"), el("div", "dv", reason));
      if (a.nec) {
        d.appendChild(el("div", "dl", "Necessity counterexamples"));
        var ul = el("ul");
        a.nec.forEach(function (x) { ul.appendChild(el("li", null, x)); });
        d.appendChild(ul);
      }
      if (a.relaxed) d.append(el("div", "dl", "Widened property"), ptext("div", "dv", a.relaxed));
      if (a.implied_by) d.append(el("div", "dl", "Implied by"), el("div", "dv", a.implied_by.map(function (n) { return "P" + n; }).join(", ")));
      w.appendChild(d);
      w.classList.add("has-detail");
    }
    var act = function () {
      if (w.classList.contains("has-detail")) w.classList.toggle("show");
      pickPair(a.n, false);
    };
    w.addEventListener("click", act);
    w.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(); } });
    return w;
  }

  function pickPair(n, go) {
    $$(".atom.pick, .frow.pick").forEach(function (x) { x.classList.remove("pick"); });
    var atom = $('.it .atom[data-n="' + n + '"]');
    var row = $('.final .list .frow[data-n="' + n + '"]');
    if (atom) atom.classList.add("pick");
    if (row) row.classList.add("pick");
    if (go && atom) {
      var col = atom.closest(".it"), sc = $("#stage .scroller");
      col.classList.remove("closed");
      var left = col.getBoundingClientRect().left - sc.getBoundingClientRect().left + sc.scrollLeft;
      sc.scrollTo({ left: Math.max(0, left - 8), behavior: "smooth" });
      var r = atom.getBoundingClientRect();
      if (r.top < 60 || r.bottom > window.innerHeight) window.scrollBy({ top: r.top - window.innerHeight / 3, behavior: "smooth" });
    }
  }

  function finalCol(c) {
    var col = el("div", "final");
    var nr = el("div", "node-row");
    nr.appendChild(el("span", "node", "Final"));
    col.appendChild(nr);
    var box = el("div", "box fbox");
    var head = el("div", "fhead");
    var t = el("span", "title", "Final set (" + c.final.length + ")");
    head.append(t);
    box.appendChild(head);
    var list = el("div", "list");
    c.final.forEach(function (f) {
      var r = el("div", "frow");
      r.dataset.n = f.n;
      r.tabIndex = 0;
      r.append(el("span", "pn", "P" + f.n), ptext("span", "ftext", f.text));
      var go = function () {
        if (!open) setOpen(true);
        requestAnimationFrame(function () { pickPair(f.n, true); });
      };
      r.addEventListener("click", go);
      r.addEventListener("keydown", function (e) { if (e.key === "Enter") go(); });
      list.appendChild(r);
    });
    box.appendChild(list);
    col.appendChild(box);
    if (c.removed.length) {
      var rt = el("button", "removed-toggle", "Removed as redundant (" + c.removed.length + ")");
      rt.type = "button";
      var rem = el("div", "box removed");
      rem.hidden = true;
      c.removed.forEach(function (x) {
        var r = el("div", "frow");
        r.append(el("span", "pn", "P" + x.n), ptext("span", "ftext", x.text), el("span", "by", "← " + x.implied_by.map(function (n) { return "P" + n; }).join(", ")));
        rem.appendChild(r);
      });
      rt.addEventListener("click", function () { rem.hidden = !rem.hidden; rt.classList.toggle("on", !rem.hidden); });
      var wrap = el("div", "fbox");
      wrap.append(rt, rem);
      col.appendChild(wrap);
    }
    return col;
  }

  function renderDSL() {
    var c = D.classes[cur], host = $("#dsl-host");
    if (!host) return;
    host.innerHTML = "";
    var comps = el("div", "comps box");
    c.components.forEach(function (p) {
      var d = el("span", "comp");
      d.append(el("b", null, p[0]), document.createTextNode(p[1]));
      comps.appendChild(d);
    });
    host.append(el("h4", "sub", "Shared components"), comps, el("h4", "sub", "Properties"));
    host.appendChild(dslTable(c.final, false));
    if (c.removed.length) {
      var rt = el("button", "removed-toggle", "Removed as redundant (" + c.removed.length + ")");
      rt.type = "button";
      var tb = dslTable(c.removed, true);
      tb.hidden = true;
      tb.style.marginTop = "8px";
      rt.addEventListener("click", function () { tb.hidden = !tb.hidden; rt.classList.toggle("on", !tb.hidden); });
      host.append(rt, tb);
    }
  }
  function dslTable(rows, removed) {
    var t = el("table", "dsl");
    rows.forEach(function (x) {
      var tr = el("tr");
      tr.append(el("td", "pn", "P" + x.n), ptext("td", "text", x.text), el("td", "f", x.dsl == null ? "—" : x.dsl));
      if (removed) tr.appendChild(el("td", "by", "← " + x.implied_by.map(function (n) { return "P" + n; }).join(", ")));
      t.appendChild(tr);
    });
    return t;
  }

  function img(src, alt) {
    var i = el("img", "thumb");
    i.src = src;
    i.alt = alt;
    i.loading = "lazy";
    return i;
  }
  function fig(src, alt, cap) {
    var f = el("div");
    f.appendChild(img(src, alt));
    if (cap) f.appendChild(el("div", "cap", cap));
    return f;
  }

  function vlmFig(v, name, cap) {
    if (!v) { var f = el("div"); f.appendChild(el("div", "thumb none-img", "not run")); if (cap) f.appendChild(el("div", "cap", cap)); return f; }
    return fig(v.img, name + " refined with VLM feedback", cap);
  }

  function renderEditing() {
    var host = $("#edit-host");
    host.innerHTML = "";
    function pane(kind, text, init, vlm, ours, name, extra) {
      var card = el("div", "card");
      var top = el("div", "name medium");
      top.appendChild(el("span", "tag", kind));
      card.appendChild(top);
      card.appendChild(el("div", "prompt quote", "\u201c" + text + "\u201d"));
      var row = el("div", "two three");
      var o = fig(ours, name + " repaired with properties", "Repair with properties (Ours)");
      o.querySelector(".cap").classList.add("bold");
      row.append(fig(init, name + " initial", "Initial"), vlmFig(vlm, name, "Repair with VLM"), o);
      card.appendChild(row);
      var bottom = el("div", "bottom");
      if (extra) extra(bottom);
      card.appendChild(bottom);
      return card;
    }
    var g1 = el("div", "mix-grid edit-panes");
    [["Blender", "blender"], ["SVG", "svg"]].forEach(function (m) {
      D.editing[m[1]].forEach(function (x) { g1.appendChild(pane(m[0], x.text, x.init, x.vlm, x.refined, x.name)); });
    });
    host.appendChild(g1);
    var g2 = el("div", "edit-grid images");
    D.editing.image.forEach(function (x) {
      var card = el("div", "card wide");
      var top = el("div", "name medium");
      top.appendChild(el("span", "tag", "Image"));
      card.appendChild(top);
      card.appendChild(el("div", "prompt quote", "\u201c" + x.text + "\u201d"));
      var rows = el("div", "rows");
      [["GPT-5.4", x.gpt], ["Nano Banana", x.nano]].forEach(function (m) {
        var r = el("div", "mrow");
        r.append(el("div", "mlab", m[0]), fig(x.real, x.name + " real instance"), fig(m[1].init, x.name + " " + m[0] + " initial"),
                 vlmFig(m[1].vlm, x.name + " " + m[0]), fig(m[1].refined, x.name + " " + m[0] + " refined"));
        rows.appendChild(r);
      });
      var ft = el("div", "mrow edit-foot");
      ft.append(el("div"), el("div", "cap", "Real instance"), el("div", "cap", "Initial"), el("div", "cap", "Repair with VLM"),
                el("div", "cap bold", "Repair with properties (Ours)"));
      rows.appendChild(ft);
      card.appendChild(rows);
      g2.appendChild(card);
    });
    host.appendChild(g2);
  }

  function highlighted(text, terms) {
    var d = el("div", "prompt quote");
    var esc = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); };
    var order = terms.map(function (t, i) { return [t, i]; }).sort(function (a, b) { return b[0].length - a[0].length; });
    var re = new RegExp("\\b(" + order.map(function (x) { return esc(x[0]); }).join("|") + ")\\b", "gi");
    var at = 0, m;
    d.appendChild(document.createTextNode("“"));
    while ((m = re.exec(text))) {
      d.appendChild(document.createTextNode(text.slice(at, m.index)));
      var i = terms.map(function (t) { return t.toLowerCase(); }).indexOf(m[0].toLowerCase());
      d.appendChild(el("span", "hl hl" + i, m[0]));
      at = m.index + m[0].length;
    }
    d.appendChild(document.createTextNode(text.slice(at) + "”"));
    return d;
  }

  function renderMixing() {
    var host = $("#mix-host");
    D.mixing.forEach(function (m) {
      var card = el("div", "card");
      card.appendChild(el("div", "name", m.name));
      card.appendChild(highlighted(m.prompt, m.terms));
      var two = el("div", "two");
      var ours = fig(m.img_props, m.name + " from the properties", "Properties (ours)");
      ours.querySelector(".cap").classList.add("bold");
      two.append(fig(m.img_prompt, m.name + " from the prompt only", "Prompt only"), ours);
      card.appendChild(two);
      var bar = el("div", "plists"), lists = [];
      m.properties.forEach(function (p, i) {
        var b = el("button", "");
        b.append(el("span", "hl hl" + i, p[0]), document.createTextNode(" (" + p[1].length + ")"));
        b.type = "button";
        var ol = el("ol", "plist");
        ol.hidden = true;
        p[1].forEach(function (s) { ol.appendChild(el("li", null, s)); });
        lists.push([b, ol]);
        b.addEventListener("click", function () {
          var show = ol.hidden;
          lists.forEach(function (x) { x[1].hidden = true; x[0].classList.remove("on"); });
          ol.hidden = !show;
          b.classList.toggle("on", show);
        });
        bar.appendChild(b);
      });
      var bottom = el("div", "bottom");
      bottom.appendChild(bar);
      lists.forEach(function (x) { bottom.appendChild(x[1]); });
      card.appendChild(bottom);
      host.appendChild(card);
    });
  }

  var lb = $("#lightbox");
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (t.classList && t.classList.contains("thumb")) { $("img", lb).src = t.src; $("img", lb).alt = t.alt; lb.hidden = false; }
    else if (t === lb || t.parentNode === lb) lb.hidden = true;
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") lb.hidden = true; });

  var humanIdx = 0;
  function renderHuman() {
    var host = $("#human-host");
    if (!host || !D.human) return;
    host.innerHTML = "";
    var h = D.human[humanIdx];
    host.appendChild(el("div", "human-name", h.name));
    var wrap = el("div", "human-wrap");
    var prev = el("button", "step", "\u25c0"), next = el("button", "step", "\u25b6");
    prev.type = "button";
    next.type = "button";
    prev.title = "Previous class";
    next.title = "Next class";
    prev.addEventListener("click", function () { humanManual = Date.now(); humanIdx = (humanIdx + D.human.length - 1) % D.human.length; keep(renderHuman); });
    next.addEventListener("click", function () { humanManual = Date.now(); humanIdx = (humanIdx + 1) % D.human.length; keep(renderHuman); });
    var grid = el("div", "human-grid2");
    function box(title, list, human, ours, extra) {
      var b = el("div", "box hbox");
      var head = el("div", "hbox-title");
      head.appendChild(el("span", null, title));
      b.appendChild(head);
      var cols = el("div", "hrow hcols");
      cols.append(el("div", null, "Human properties (top 5)"), el("div", null, "Our extracted properties"));
      b.appendChild(cols);
      list.forEach(function (r, i) {
        var row = el("div", "hrow");
        var left = el("div", "h-left");
        left.append(el("span", "h-text", "P" + (i + 1) + ": " + human(r)), el("span", "harrow"));
        row.append(left, ours(r) ? el("div", "h-right", r.ids.map(function (n) { return "P" + n; }).join(", ") + ": " + ours(r))
                                 : el("div", "h-right none-match", "No corresponding property"));
        b.appendChild(row);
      });
      var tail = el("div", "hextra");
      if (extra) extra(head, tail);
      b.appendChild(tail);
      return b;
    }
    grid.appendChild(box("Unseeded", h.unseeded.rows, function (r) { return r.feature; }, function (r) { return r.ours; }));
    grid.appendChild(box("Seeded", h.seeded.rows, function (r) { return r.human; }, function (r) { return r.ours; }, function (head, tail) {
      var btn = el("button", "small-btn", "Show seed and counterexample");
      btn.type = "button";
      var panel = el("div", "human-given");
      panel.hidden = true;
      var seed = el("div", null), cx = el("div", null);
      seed.append(el("span", "dl", "Seed properties"), el("div", "dv", h.seeded.seed.join(" ")));
      cx.append(el("span", "dl", "Counterexample"), el("div", "dv", h.seeded.counterexample + ": " + h.seeded.looks));
      panel.append(seed, cx);
      btn.addEventListener("click", function () {
        panel.hidden = !panel.hidden;
        btn.textContent = panel.hidden ? "Show seed and counterexample" : "Hide seed and counterexample";
        btn.classList.toggle("on", !panel.hidden);
      });
      head.appendChild(btn);
      tail.appendChild(panel);
    }));
    wrap.append(prev, grid, next);
    host.appendChild(wrap);
  }
  function keep(f) {
    var nav = $("#human-host .human-name"), y = nav ? nav.getBoundingClientRect().top : null;
    f();
    var n2 = $("#human-host .human-name");
    if (y != null && n2) window.scrollBy(0, n2.getBoundingClientRect().top - y);
  }

  var HUMAN_AUTO = true;
  var humanManual = 0, humanHover = false, humanSeen = false;
  (function () {
    var host = $("#human-host"), sec = $("#human");
    if (!host || !D.human || !D.human.length) return;
    if (!HUMAN_AUTO) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    host.addEventListener("mouseenter", function () { humanHover = true; });
    host.addEventListener("mouseleave", function () { humanHover = false; });
    host.addEventListener("focusin", function () { humanHover = true; });
    host.addEventListener("focusout", function () { humanHover = false; });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { humanSeen = es[0].isIntersecting; }, { threshold: 0.4 }).observe(sec);
    } else {
      humanSeen = true;
    }
    setInterval(function () {
      if (!humanSeen || humanHover || Date.now() - humanManual < 6000) return;
      if (host.querySelector(".human-given:not([hidden])")) return;
      humanIdx = (humanIdx + 1) % D.human.length;
      keep(renderHuman);
    }, 6000);
  })();

  renderClass();
  renderHuman();
  renderEditing();
  renderMixing();
})();
