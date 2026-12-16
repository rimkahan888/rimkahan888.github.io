(function () {
  var PER_PAGE = 6;

  var projects = (globalThis.PORTFOLIO_PROJECTS || []).filter(function (p) {
    return p && p.id && p.name;
  });

  var grid = document.getElementById("project-grid");
  var pagination = document.getElementById("pagination");
  var projectsSection = document.getElementById("projects");
  var statTotal = document.getElementById("stat-total");
  var statLive = document.getElementById("stat-live");
  var filterCount = document.getElementById("filter-count");
  var filterBtns = Array.prototype.slice.call(document.querySelectorAll(".filter-btn"));
  var yearEl = document.getElementById("year");

  var modal = document.getElementById("modal");
  var modalDialog = modal.querySelector(".modal-dialog");
  var modalMedia = document.getElementById("modal-media");
  var modalNum = document.getElementById("modal-num");
  var modalStatus = document.getElementById("modal-status");
  var modalTitle = document.getElementById("modal-title");
  var modalDetail = document.getElementById("modal-detail");
  var modalTags = document.getElementById("modal-tags");
  var modalActions = document.getElementById("modal-actions");

  var activeFilter = "all";
  var currentPage = 1;
  var lastTrigger = null;
  var audio = globalThis.PORTFOLIO_AUDIO;
  var soundBtn = document.getElementById("sound-toggle");
  var soundLabel = document.getElementById("sound-label");

  if (soundBtn && audio) {
    soundBtn.addEventListener("click", function () {
      audio.toggle();
    });
    audio.onChange(function (playing) {
      soundBtn.setAttribute("aria-pressed", String(playing));
      if (soundLabel) soundLabel.textContent = playing ? "Sound On" : "Sound";
    });
  }

  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  if (statTotal) statTotal.textContent = String(projects.length);
  if (statLive) {
    statLive.textContent = String(
      projects.filter(function (p) {
        return Boolean(p.live);
      }).length
    );
  }

  function statusInfo(p) {
    if (p.live) return { label: "Live", cls: "badge is-live" };
    if (p.repo) return { label: "On GitHub", cls: "badge" };
    return { label: "Showcase", cls: "badge" };
  }

  function buildMedia(p) {
    if (p.thumb) {
      var img = document.createElement("img");
      img.src = p.thumb;
      img.alt = "Preview of " + p.name;
      img.loading = "lazy";
      img.decoding = "async";
      return img;
    }
    var plate = document.createElement("div");
    plate.className = "thumb-plate";
    plate.style.background = p.plate || "linear-gradient(135deg, #242019, #141519)";

    var code = document.createElement("span");
    code.className = "thumb-plate-code";
    code.textContent = (p.tags && p.tags[0]) || "Project";

    var title = document.createElement("span");
    title.className = "thumb-plate-title";
    title.textContent = p.name;

    plate.appendChild(code);
    plate.appendChild(title);
    return plate;
  }

  function openModal(p, trigger) {
    lastTrigger = trigger || null;
    modalMedia.innerHTML = "";
    modalMedia.appendChild(buildMedia(p));

    modalNum.textContent = "PROJECT " + (p.num || "");
    var st = statusInfo(p);
    modalStatus.textContent = st.label;
    modalStatus.className = st.cls;

    modalTitle.textContent = p.name;
    modalDetail.textContent = p.detail || p.summary || "";

    modalTags.innerHTML = "";
    (p.tags || []).forEach(function (t) {
      var li = document.createElement("li");
      li.textContent = t;
      modalTags.appendChild(li);
    });

    modalActions.innerHTML = "";
    if (p.live) {
      var liveA = document.createElement("a");
      liveA.className = "cta-primary";
      liveA.href = p.live;
      liveA.target = "_blank";
      liveA.rel = "noopener noreferrer";
      liveA.textContent = "Launch Live App ↗";
      modalActions.appendChild(liveA);
    }
    if (p.repo) {
      var repoA = document.createElement("a");
      repoA.className = p.live ? "cta-secondary" : "cta-primary";
      repoA.href = p.repo;
      repoA.target = "_blank";
      repoA.rel = "noopener noreferrer";
      repoA.textContent = "View on GitHub ↗";
      modalActions.appendChild(repoA);
    }
    if (!p.live && !p.repo) {
      var note = document.createElement("span");
      note.className = "btn-muted";
      note.textContent = "Deployment link coming soon.";
      modalActions.appendChild(note);
    }

    modal.hidden = false;
    document.body.style.overflow = "hidden";
    if (audio) audio.playOpen();
    modalDialog.focus();
  }

  function closeModal() {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.style.overflow = "";
    if (audio) audio.playClose();
    if (lastTrigger && typeof lastTrigger.focus === "function") {
      lastTrigger.focus();
    }
  }

  modal.addEventListener("click", function (e) {
    if (e.target.hasAttribute("data-close")) closeModal();
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeModal();
    if (
      (e.key === "m" || e.key === "M") &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.altKey &&
      audio &&
      !/INPUT|TEXTAREA|SELECT/.test((document.activeElement && document.activeElement.tagName) || "")
    ) {
      audio.toggle();
    }
  });

  function matchesFilter(p) {
    if (activeFilter === "all") return true;
    if (activeFilter === "live") return Boolean(p.live);
    return p.category === activeFilter;
  }

  function goToPage(page, shouldScroll) {
    currentPage = page;
    if (audio) audio.playFilter();
    render();
    if (shouldScroll && projectsSection) {
      projectsSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function renderPagination(totalItems, totalPages, startIdx, endIdx) {
    if (!pagination) return;
    pagination.innerHTML = "";

    if (totalItems === 0) {
      pagination.hidden = true;
      return;
    }

    pagination.hidden = false;

    var meta = document.createElement("span");
    meta.className = "page-meta";
    var fromStr = String(startIdx + 1).padStart(2, "0");
    var toStr = String(endIdx).padStart(2, "0");
    meta.textContent =
      "Page " + currentPage + " of " + totalPages + " · Showing " + fromStr + "–" + toStr + " of " + totalItems;
    pagination.appendChild(meta);

    if (totalPages <= 1) return;

    var controls = document.createElement("div");
    controls.className = "page-controls";

    var prevBtn = document.createElement("button");
    prevBtn.type = "button";
    prevBtn.className = "page-btn";
    prevBtn.textContent = "← Prev";
    prevBtn.disabled = currentPage <= 1;
    prevBtn.addEventListener("click", function () {
      if (currentPage > 1) goToPage(currentPage - 1, true);
    });
    controls.appendChild(prevBtn);

    for (var i = 1; i <= totalPages; i++) {
      (function (pageNum) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "page-btn";
        btn.textContent = String(pageNum).padStart(2, "0");
        if (pageNum === currentPage) btn.setAttribute("aria-current", "page");
        btn.addEventListener("click", function () {
          if (pageNum !== currentPage) goToPage(pageNum, true);
        });
        controls.appendChild(btn);
      })(i);
    }

    var nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "page-btn";
    nextBtn.textContent = "Next →";
    nextBtn.disabled = currentPage >= totalPages;
    nextBtn.addEventListener("click", function () {
      if (currentPage < totalPages) goToPage(currentPage + 1, true);
    });
    controls.appendChild(nextBtn);

    pagination.appendChild(controls);
  }

  function render() {
    var visible = projects.filter(matchesFilter);
    var totalPages = Math.max(1, Math.ceil(visible.length / PER_PAGE));
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;

    var startIdx = (currentPage - 1) * PER_PAGE;
    var pageItems = visible.slice(startIdx, startIdx + PER_PAGE);
    var endIdx = startIdx + pageItems.length;

    if (filterCount) {
      filterCount.textContent =
        totalPages > 1
          ? "Page " + currentPage + " / " + totalPages + " (" + visible.length + " total)"
          : visible.length + " of " + projects.length;
    }

    grid.innerHTML = "";
    pageItems.forEach(function (p, idx) {
      var card = document.createElement("article");
      card.className = "card";
      card.id = p.id;
      card.style.animationDelay = idx * 35 + "ms";

      var thumbWrap = document.createElement("div");
      thumbWrap.className = "card-thumb";
      thumbWrap.setAttribute("role", "button");
      thumbWrap.setAttribute("tabindex", "0");
      thumbWrap.setAttribute("aria-label", "Inspect " + p.name);
      thumbWrap.appendChild(buildMedia(p));

      var overlay = document.createElement("div");
      overlay.className = "thumb-overlay";

      var numPill = document.createElement("span");
      numPill.className = "num-pill";
      numPill.textContent = p.num || "";
      overlay.appendChild(numPill);

      var st = statusInfo(p);
      var badge = document.createElement("span");
      badge.className = st.cls;
      badge.textContent = st.label;
      overlay.appendChild(badge);

      thumbWrap.appendChild(overlay);
      thumbWrap.addEventListener("mouseenter", function () {
        if (audio) audio.playHover();
      });
      thumbWrap.addEventListener("click", function () {
        openModal(p, thumbWrap);
      });
      thumbWrap.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openModal(p, thumbWrap);
        }
      });

      var body = document.createElement("div");
      body.className = "card-body";

      var titleRow = document.createElement("div");
      titleRow.className = "card-title-row";
      var h3 = document.createElement("h3");
      h3.className = "card-title";
      h3.textContent = p.name;
      titleRow.appendChild(h3);

      var summary = document.createElement("p");
      summary.className = "card-summary";
      summary.textContent = p.summary || "";

      var tags = document.createElement("ul");
      tags.className = "tags";
      (p.tags || []).forEach(function (t) {
        var li = document.createElement("li");
        li.textContent = t;
        tags.appendChild(li);
      });

      var actions = document.createElement("div");
      actions.className = "card-actions";

      if (p.live) {
        var launch = document.createElement("a");
        launch.className = "btn-link";
        launch.href = p.live;
        launch.target = "_blank";
        launch.rel = "noopener noreferrer";
        launch.textContent = "Launch ↗";
        actions.appendChild(launch);
      } else if (p.repo) {
        var repo = document.createElement("a");
        repo.className = "btn-link";
        repo.href = p.repo;
        repo.target = "_blank";
        repo.rel = "noopener noreferrer";
        repo.textContent = "GitHub ↗";
        actions.appendChild(repo);
      } else {
        var soon = document.createElement("span");
        soon.className = "btn-muted";
        soon.textContent = "Preview";
        actions.appendChild(soon);
      }

      var detailsBtn = document.createElement("button");
      detailsBtn.type = "button";
      detailsBtn.className = "btn-muted";
      detailsBtn.textContent = "Details";
      detailsBtn.addEventListener("click", function () {
        openModal(p, detailsBtn);
      });
      actions.appendChild(detailsBtn);

      body.appendChild(titleRow);
      body.appendChild(summary);
      body.appendChild(tags);
      body.appendChild(actions);

      card.appendChild(thumbWrap);
      card.appendChild(body);
      grid.appendChild(card);
    });

    renderPagination(visible.length, totalPages, startIdx, endIdx);
  }

  filterBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      activeFilter = btn.dataset.filter || "all";
      currentPage = 1;
      if (audio) audio.playFilter();
      filterBtns.forEach(function (b) {
        b.setAttribute("aria-selected", String(b === btn));
      });
      render();
    });
  });

  render();
})();
