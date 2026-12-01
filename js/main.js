(function () {
  var cfg = window.SITE_CONFIG || {};

  function readyUrl(value) {
    if (typeof value !== "string" || value.indexOf("PLACEHOLDER") !== -1) return false;
    try {
      var u = new URL(value);
      return u.protocol === "https:" || u.protocol === "http:";
    } catch (err) {
      return false;
    }
  }

  function readyEmail(value) {
    return typeof value === "string" &&
      value.indexOf("PLACEHOLDER") === -1 &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  function hostOk(url, hosts) {
    try {
      var name = new URL(url).hostname;
      for (var i = 0; i < hosts.length; i++) {
        if (name === hosts[i]) return true;
      }
      return false;
    } catch (err) {
      return false;
    }
  }

  var toast = document.querySelector(".toast");
  var toastTimer = 0;

  function showNote(text) {
    if (!toast) return;
    toast.textContent = text;
    toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.hidden = true;
    }, 3400);
  }

  var pending = "Bu bağlantı henüz eklenmedi. Adres js/config.js dosyasında.";

  function bindLink(el, url) {
    if (!el) return;
    if (readyUrl(url)) {
      el.href = url;
      el.target = "_blank";
      el.rel = "noopener noreferrer";
      el.removeAttribute("aria-disabled");
      return;
    }
    el.href = "#";
    el.setAttribute("aria-disabled", "true");
    el.addEventListener("click", function (event) {
      event.preventDefault();
      showNote(pending);
    });
  }

  document.querySelectorAll("[data-spotify]").forEach(function (el) {
    bindLink(el, cfg.spotifyArtistUrl);
  });
  document.querySelectorAll("[data-youtube]").forEach(function (el) {
    bindLink(el, cfg.youtubeChannelUrl);
  });

  var mail = document.querySelector("[data-email]");
  if (mail) {
    var label = mail.querySelector("[data-email-text]");
    if (readyEmail(cfg.contactEmail)) {
      mail.href = "mailto:" + cfg.contactEmail;
      if (label) label.textContent = cfg.contactEmail;
    } else if (label) {
      label.textContent = "E-posta adresi eklenecek";
      mail.href = "#iletisim";
      mail.addEventListener("click", function (event) {
        event.preventDefault();
        showNote("E-posta henüz yazılmadı. js/config.js içindeki contactEmail alanını doldurun.");
      });
    }
  }

  function mountEmbed(slot, src, hosts, title) {
    if (!slot || !readyUrl(src) || !hostOk(src, hosts)) return;
    var frame = slot.querySelector(".embed-slot__frame");
    if (!frame) return;
    var note = frame.querySelector(".embed-slot__note");
    if (note) note.remove();
    var iframe = document.createElement("iframe");
    iframe.src = src;
    iframe.title = title;
    iframe.loading = "lazy";
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    iframe.setAttribute("allow", "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture");
    iframe.setAttribute("allowfullscreen", "");
    frame.appendChild(iframe);
    frame.classList.add("is-live");
  }

  mountEmbed(
    document.querySelector("[data-embed='spotify']"),
    cfg.spotifyEmbedSrc,
    ["open.spotify.com"],
    "Barış VURAL — Spotify"
  );
  mountEmbed(
    document.querySelector("[data-embed='youtube']"),
    cfg.youtubeEmbedSrc,
    ["www.youtube.com", "www.youtube-nocookie.com"],
    "Barış Vural — YouTube"
  );

  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      document.body.classList.toggle("nav-open", open);
    });
    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        document.body.classList.remove("nav-open");
      });
    });
  }

  var year = document.querySelector("[data-year]");
  if (year) year.textContent = String(new Date().getFullYear());

  var logo = document.querySelector(".hero-logo");
  var dust = document.querySelector(".hero-dust");
  if (logo) {
    try {
      revealLogo(logo, dust);
    } catch (err) {
      logo.classList.add("is-shown");
    }
  }

  function revealLogo(img, canvas) {
    var show = function () {
      img.classList.add("is-shown");
    };
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !canvas || !canvas.getContext) {
      show();
      return;
    }

    var started = false;
    var run = function () {
      if (started) return;
      var w = img.clientWidth;
      var h = img.clientHeight;
      if (!w || !h) return;
      started = true;

      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      var ctx = canvas.getContext("2d", { alpha: true });
      if (!ctx) {
        show();
        return;
      }
      ctx.scale(dpr, dpr);

      var ow = 110;
      var oh = Math.max(1, Math.round(ow * (h / w)));
      var off = document.createElement("canvas");
      off.width = ow;
      off.height = oh;
      var octx = off.getContext("2d", { willReadFrequently: true });
      var points = [];
      try {
        octx.drawImage(img, 0, 0, ow, oh);
        var data = octx.getImageData(0, 0, ow, oh).data;
        for (var y = 0; y < oh; y += 3) {
          for (var x = 0; x < ow; x += 3) {
            var i = (y * ow + x) * 4;
            if (data[i + 3] > 40 && data[i] > 80) points.push([x / ow, y / oh]);
          }
        }
      } catch (err) {
        show();
        return;
      }
      if (points.length < 8) {
        show();
        return;
      }

      var count = Math.min(64, points.length);
      var parts = [];
      for (var n = 0; n < count; n++) {
        var target = points[(n * 5) % points.length];
        parts.push({
          x: Math.random() * w,
          y: Math.random() < 0.5 ? -12 : h + 12,
          tx: target[0] * w,
          ty: target[1] * h,
          r: Math.random() * 1.05 + 0.35,
          gold: Math.random() < 0.16,
          delay: Math.random() * 0.22
        });
      }

      var t0 = performance.now();
      var dur = 2200;
      var raf = 0;
      var frame = function (now) {
        var t = Math.min(1, (now - t0) / dur);
        ctx.clearRect(0, 0, w, h);
        for (var p = 0; p < parts.length; p++) {
          var dot = parts[p];
          var lt = Math.min(1, Math.max(0, (t - dot.delay) / (1 - dot.delay)));
          var e = 1 - Math.pow(1 - lt, 3);
          var x = dot.x + (dot.tx - dot.x) * e;
          var y = dot.y + (dot.ty - dot.y) * e;
          var tw = 0.55 + Math.sin((lt + dot.r) * 16) * 0.45;
          var alpha = lt < 0.08 ? lt / 0.08 : 1 - Math.max(0, (t - 0.68) / 0.32);
          ctx.globalAlpha = Math.max(0, alpha) * (0.4 + tw * 0.6);
          ctx.fillStyle = dot.gold ? "#E8C45C" : "#e8eef6";
          ctx.beginPath();
          ctx.arc(x, y, dot.r * (0.65 + tw * 0.5), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        if (t > 0.38) show();
        if (t < 1) raf = window.requestAnimationFrame(frame);
        else ctx.clearRect(0, 0, w, h);
      };
      raf = window.requestAnimationFrame(frame);
      document.addEventListener("visibilitychange", function () {
        if (document.hidden) {
          window.cancelAnimationFrame(raf);
          show();
        }
      }, { once: true });
    };

    var kick = function () {
      if (img.clientWidth) run();
      else window.requestAnimationFrame(run);
    };
    if (img.complete && img.naturalWidth) kick();
    else img.addEventListener("load", kick, { once: true });
    img.addEventListener("error", show, { once: true });
  }

  var revealNodes = document.querySelectorAll("[data-reveal]");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function markInView(node) {
    node.classList.add("is-in");
  }

  function scanReveals() {
    var view = window.innerHeight || document.documentElement.clientHeight;
    var pending = false;
    revealNodes.forEach(function (node) {
      if (node.classList.contains("is-in")) return;
      var rect = node.getBoundingClientRect();
      if (rect.top < view * 0.9 && rect.bottom > 0) markInView(node);
      else pending = true;
    });
    if (!pending) {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    }
  }

  function onScroll() {
    window.requestAnimationFrame(scanReveals);
  }

  if (!revealNodes.length || reduceMotion) {
    revealNodes.forEach(markInView);
  } else {
    revealNodes.forEach(function (node) {
      var rect = node.getBoundingClientRect();
      var view = window.innerHeight || document.documentElement.clientHeight;
      if (rect.top < view * 0.9) markInView(node);
      else node.classList.add("will-reveal");
    });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
  }
})();
