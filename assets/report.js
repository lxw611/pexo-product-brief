(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  const header = $("#rpHeader");
  const progressBar = $("#rpProgress");
  const tocLinks = $$(".rp-toc-link");
  const sections = tocLinks
    .map((link) => {
      const id = decodeURIComponent(link.getAttribute("href").slice(1));
      return { id, link, element: document.getElementById(id) };
    })
    .filter((item) => item.element);

  const pad = (number) => String(number).padStart(2, "0");

  function setActiveToc(id) {
    tocLinks.forEach((link) => {
      link.classList.toggle("is-active", link.getAttribute("href") === `#${id}`);
    });
  }

  function updateReadingState() {
    const doc = document.documentElement;
    const scrollable = doc.scrollHeight - window.innerHeight;
    const progress = scrollable > 0 ? clamp(window.scrollY / scrollable, 0, 1) : 0;

    if (header) header.classList.toggle("is-scrolled", window.scrollY > 26);
    if (progressBar) progressBar.style.transform = `scaleX(${progress.toFixed(4)})`;

    let active = sections[0]?.id || "";
    const threshold = window.innerHeight * 0.32;
    for (const section of sections) {
      if (section.element.getBoundingClientRect().top <= threshold) active = section.id;
    }
    if (active) setActiveToc(active);
  }

  let rafPending = false;
  function requestReadingUpdate() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      updateReadingState();
    });
  }

  function initReadingChrome() {
    updateReadingState();
    window.addEventListener("scroll", requestReadingUpdate, { passive: true });
    window.addEventListener("resize", requestReadingUpdate, { passive: true });
  }

  function initReadingTime() {
    const article = $(".rp-article");
    if (!article) return;

    const text = $$(".rp-section", article)
      .filter((section) => section.id !== "appendix")
      .map((section) => section.innerText)
      .join(" ");
    const cjkCount = (text.match(/[\u3400-\u9fff]/g) || []).length;
    const chars = cjkCount;

    $$("[data-char-count]").forEach((node) => {
      node.textContent = chars >= 10000
        ? `${(chars / 10000).toFixed(1)} 万字`
        : `${(Math.round(chars / 100) * 100).toLocaleString("en-US")} 字`;
    });

    $$("[data-reading-time]").forEach((node) => {
      const minutes = Math.max(1, Math.round(chars / 430));
      node.textContent = `约 ${minutes} 分钟`;
    });
  }

  function initLaunchTimeline() {
    const video = $("#launchVideo");
    const buttons = $$("[data-launch-time]");
    if (!video || !buttons.length) return;

    const markers = buttons.map((button) => ({
      button,
      time: Number(button.dataset.launchTime) || 0
    })).sort((a, b) => a.time - b.time);

    const activateMarker = (time) => {
      let current = markers[0];
      for (const marker of markers) {
        if (marker.time <= time + 0.35) current = marker;
      }
      markers.forEach((marker) => marker.button.classList.toggle("is-active", marker === current));
    };

    const seekTo = (time) => {
      const seek = () => {
        try {
          video.currentTime = time;
        } catch (error) {
          // The browser may not have metadata yet; loading itself retries below.
        }
        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === "function") playPromise.catch(() => {});
      };

      if (video.readyState >= 1) {
        seek();
      } else {
        video.load();
        video.addEventListener("loadedmetadata", seek, { once: true });
      }
    };

    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        const time = Number(button.dataset.launchTime) || 0;
        seekTo(time);
        activateMarker(time);
      });
    });

    video.addEventListener("timeupdate", () => activateMarker(video.currentTime));
    video.addEventListener("loadedmetadata", () => activateMarker(video.currentTime));
    activateMarker(0);
  }

  const SAMPLE_CASES = {
    olipop: {
      category: "UGC / 消费品",
      title: "Olipop Grape Soda UGC Review",
      stageTitle: "Olipop Grape Soda UGC Review",
      duration: "20 秒",
      ratio: "9:16",
      poster: "assets/media/video-olipop.webp",
      src: "https://cdn.pexo.ai/materials/153c5f8b95e647cca7731eb93c7d96a5/primary/Untitled_OLIPOP_Classic_Grape_UGC_v6_2026-06-30_09-31--1.mp4",
      page: "https://pexo.ai/video/xf989q-olipop-grape-soda-ugc-review",
      description: "一位戴黑框眼镜、穿深色西装的女性在桌边评测 OLIPOP 葡萄汽水：展示、开罐、倒上冰块、试喝。",
      watch: [
        "不同镜头里的罐体、标签和液体是否一致。",
        "倒饮料的手部动作是否自然，镜头切换是否连贯。"
      ],
      boundary: "画面里是合成人物，不是真实用户；不要把它当作真实证言。"
    },
    homebrew: {
      category: "UGC / 产品演示",
      title: "Home Brew Machine UGC Demo",
      stageTitle: "Home Brew Machine UGC Demo",
      duration: "39 秒",
      ratio: "9:16",
      poster: "assets/media/video-homebrew.webp",
      src: "https://cdn.pexo.ai/materials/1a724777c8d84d499f168abfb10a63a3/primary/5.mp4",
      page: "https://pexo.ai/video/yb4x1k-home-brew-machine-ugc-demo",
      description: "一位穿酒红色连帽衫的男性在厨房展示一台黑色家用酿造机，边演示边讲解。",
      watch: [
        "机器、杯子和厨房在多个镜头里是否像同一套。",
        "人物的手势和讲解节奏是否像真实口播。"
      ],
      boundary: "官方样片能说明连续镜头里的产品一致性，不代表你手里的实物产品都能还原到这个程度。"
    },
    kitchen: {
      category: "产品广告 / 电商",
      title: "Kitchen Drink Mix Commercial Alternate Cut",
      stageTitle: "Kitchen Drink Mix Commercial Alternate Cut",
      duration: "15 秒",
      ratio: "9:16",
      poster: "assets/media/video-kitchen.jpg",
      src: "https://cdn.pexo.ai/materials/7152953f597d446384a0f52fbdbb91ac/primary/recvtQZLY9XKfU-2-final-primary.mp4",
      page: "https://pexo.ai/video/jiaoxf-kitchen-drink-mix-commercial-alternate-cut",
      description: "一条 15 秒的厨房冲饮广告，镜头、图形版式和转场都很快。官方提示特别要求保持包装一致，别乱编标签文字。",
      watch: [
        "包装、比例和标签是否稳定，文字有没有变成乱码。",
        "产品镜头、图形信息和转场是否接得顺。"
      ],
      boundary: "官方提示已经提醒“别发明标签文字”，说明包装和细节仍要人工验收。"
    },
    attio: {
      category: "产品推广 / B2B",
      title: "Attio CRM Phone Reveal Promo",
      stageTitle: "Attio CRM Phone Reveal Promo",
      duration: "16 秒",
      ratio: "9:16",
      poster: "assets/media/video-attio.webp",
      src: "https://cdn.pexo.ai/materials/d2442739b3ac48059f8c9d5d647d8655/primary/Attio_AI_CRM__Phone_Reveal_Sales_Success_Promo_attio_final_15s_2026-06-10_04-36.mp4",
      page: "https://pexo.ai/video/vpb5t5-attio-crm-phone-reveal-promo",
      description: "一位穿浅蓝西装的男性在落日下的车里，笑着举起手机，展示“Closed/WON”的成交界面。",
      watch: [
        "手机里的界面文案和按钮能不能看清。",
        "场景和人物是在讲故事，还是只是拼在一起。"
      ],
      boundary: "这是广告场景，不是客户证言，也不是产品功能真实性的证明。"
    },
    oldway: {
      category: "比较式营销 / 品牌广告",
      title: "Old Way vs New Way Comparison",
      stageTitle: "Old Way vs New Way Comparison",
      duration: "40 秒",
      ratio: "9:16",
      poster: "assets/media/video-oldway.webp",
      src: "https://cdn.pexo.ai/materials/7e9d60e1b1dd48c68bba5f0d15bd8a44/primary/Pexo---Old-Way-vs-New-Way--v2.mp4",
      page: "https://pexo.ai/video/pcasyh-old-way-vs-new-way-comparison",
      description: "一个 40 秒的“旧方式 vs 新方式”广告：多屏工位前焦头烂额的人，和从容展示电脑的人。",
      watch: [
        "两个人物、两个场景的对比是否一眼就懂。",
        "情绪转折和产品出场有没有先后顺序。"
      ],
      boundary: "它展示的是广告叙事模板，不是客观性能对比；品牌要自己核对宣称依据。"
    }
  };

  const CASE_ORDER = ["olipop", "homebrew", "kitchen", "attio", "oldway"];

  function initCaseExplorer() {
    const video = $("#caseVideo");
    const buttons = $$("[data-case]");
    if (!video || !buttons.length) return;

    const stageTitle = $("#caseTitle");
    const stageMeta = $("#caseMeta");
    const casePage = $("#casePage");
    const detailTitle = $("#caseDetailTitle");
    const detailDescription = $("#caseDescription");
    const detailWatch = $("#caseWatch");
    const detailBoundary = $("#caseBoundary");

    const select = (key) => {
      const item = SAMPLE_CASES[key];
      if (!item) return;

      buttons.forEach((button) => {
        const active = button.dataset.case === key;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
      });

      video.pause();
      video.setAttribute("poster", item.poster);
      video.setAttribute("aria-label", `${item.title}，${item.duration}，${item.ratio}`);
      video.src = item.src;
      video.load();

      if (stageTitle) stageTitle.textContent = item.stageTitle;
      if (stageMeta) stageMeta.textContent = `${item.category} · ${item.duration} · ${item.ratio}`;
      if (detailTitle) detailTitle.textContent = item.title;
      if (detailDescription) detailDescription.textContent = item.description;
      if (detailWatch) {
        detailWatch.innerHTML = item.watch.map((line) => `<li>${line}</li>`).join("");
      }
      if (detailBoundary) detailBoundary.textContent = item.boundary;
      if (casePage) {
        casePage.href = item.page;
        casePage.setAttribute("aria-label", `打开 ${item.title} 的 Pexo 官方页面`);
      }
    };

    buttons.forEach((button) => {
      button.addEventListener("click", () => select(button.dataset.case));
    });

    select(CASE_ORDER[0]);
  }

  function initVideoExclusivity() {
    const videos = $$("video");
    videos.forEach((video) => {
      video.addEventListener("play", () => {
        videos.forEach((other) => {
          if (other !== video && !other.paused) other.pause();
        });
      });
    });
  }

  function initLightbox() {
    const dialog = $("#rpLightbox");
    const image = $("#rpLightboxImage");
    const caption = $("#rpLightboxCaption");
    if (!dialog || !image || !caption) return;

    const close = () => {
      if (dialog.open) dialog.close();
    };

    $$(".rp-zoom").forEach((img) => {
      img.addEventListener("click", () => {
        const figure = img.closest(".rp-figure");
        const figcaption = figure ? $("figcaption", figure) : null;
        image.src = img.currentSrc || img.src;
        image.alt = img.alt || "";
        caption.textContent = figcaption ? figcaption.innerText : img.alt || "";
        if (typeof dialog.showModal === "function") dialog.showModal();
        else dialog.setAttribute("open", "");
      });
    });

    $(".rp-lightbox-close", dialog)?.addEventListener("click", close);
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) close();
    });
  }

  function initTocDialog() {
    const dialog = $("#rpTocDialog");
    if (!dialog) return;

    $$("[data-open-toc]").forEach((button) => {
      button.addEventListener("click", () => {
        if (typeof dialog.showModal === "function") dialog.showModal();
        else dialog.setAttribute("open", "");
      });
    });

    const close = () => {
      if (dialog.open) dialog.close();
    };

    $(".rp-toc-close", dialog)?.addEventListener("click", close);
    $$(".rp-toc-link", dialog).forEach((link) => {
      link.addEventListener("click", close);
    });
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) close();
    });
  }

  function initBackToTop() {
    $$("[data-back-to-top]").forEach((button) => {
      button.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });
  }

  function init() {
    initReadingChrome();
    initReadingTime();
    initLaunchTimeline();
    initCaseExplorer();
    initVideoExclusivity();
    initLightbox();
    initTocDialog();
    initBackToTop();
  }

  init();
})();
