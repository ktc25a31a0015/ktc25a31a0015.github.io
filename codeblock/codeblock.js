
(() => {
  "use strict";

  const HIGHLIGHT_CSS =
    "https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.11.1/styles/github-dark.min.css";

  const HIGHLIGHT_JS =
    "https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.11.1/highlight.min.js";

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      if (window.hljs) return resolve();

      const existing = document.querySelector(
        'script[data-cb-highlight]'
      );

      if (existing) {
        existing.addEventListener("load", resolve, { once: true });
        existing.addEventListener("error", reject, { once: true });
        return;
      }

      const script = document.createElement("script");
      script.src = src;
      script.dataset.cbHighlight = "true";
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  function loadStyle() {
    if (document.querySelector("[data-cb-highlight-style]")) return;

    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = HIGHLIGHT_CSS;
    link.dataset.cbHighlightStyle = "true";
    document.head.appendChild(link);
  }

  function createButton(label, action) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "cb-button";
    button.textContent = label;
    button.addEventListener("click", action);
    return button;
  }

  async function initialize(block) {
    if (block.dataset.cbInitialized) return;
    block.dataset.cbInitialized = "true";

    const src = block.dataset.src;
    const language = block.dataset.language || "plaintext";
    const filename = src ? src.split("/").pop() : "code.txt";

    block.innerHTML = "";

    const header = document.createElement("div");
    header.className = "cb-header";

    const languageLabel = document.createElement("span");
    languageLabel.className = "cb-language";
    languageLabel.textContent = language;

    const actions = document.createElement("div");
    actions.className = "cb-actions";

    const status = document.createElement("span");
    status.className = "cb-status";
    status.setAttribute("aria-live", "polite");

    const content = document.createElement("div");
    content.className = "cb-content";

    const pre = document.createElement("pre");
    const code = document.createElement("code");
    code.className = "language-" + language;

    pre.appendChild(code);
    content.appendChild(pre);

    let originalCode = "";

    async function refresh() {
      status.textContent = "読み込み中...";

      try {
        const url = new URL(src, document.baseURI);
        url.searchParams.set("_cb", Date.now());

        const response = await fetch(url, {
          cache: "no-store"
        });

        if (!response.ok) {
          throw new Error("HTTP " + response.status);
        }

        originalCode = await response.text();
        renderCode();
        status.textContent = "読み込み完了";
      } catch (error) {
        content.replaceChildren();

        const errorMessage = document.createElement("div");
        errorMessage.className = "cb-error";
        errorMessage.textContent =
          "ファイルを読み込めませんでした: " + error.message;

        content.appendChild(errorMessage);
        status.textContent = "読み込みエラー";
      }
    }

    function renderCode() {
      code.textContent = originalCode;
      code.className = "language-" + language;

      if (window.hljs) {
        const validLanguage =
          hljs.getLanguage(language);

        if (validLanguage) {
          hljs.highlightElement(code);
        }
      }
    }

    const copyButton = createButton("コピー", async () => {
      try {
        await navigator.clipboard.writeText(originalCode);
        copyButton.textContent = "コピーしました";
      } catch {
        copyButton.textContent = "コピー失敗";
      }

      setTimeout(() => {
        copyButton.textContent = "コピー";
      }, 1800);
    });

    const downloadButton = createButton("ダウンロード", () => {
      const blob = new Blob([originalCode], {
        type: "text/plain;charset=utf-8"
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = filename;
      link.click();

      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

    const wrapButton = createButton("折り返し", () => {
      content.classList.toggle("wrap");
    });
    
    let savedScrollY = 0;

    const fullButton = createButton("全画面", () => {
        const fullscreen = block.classList.contains("cb-fullscreen");

        if (!fullscreen) {
            // 現在のスクロール位置を保存
            savedScrollY = window.scrollY;

            // ページ全体を固定
            document.documentElement.classList.add("cb-modal-open");
            document.body.classList.add("cb-modal-open");

            block.classList.add("cb-fullscreen");

            fullButton.textContent = "全画面解除";

        } else {
            block.classList.remove("cb-fullscreen");

            document.documentElement.classList.remove("cb-modal-open");
            document.body.classList.remove("cb-modal-open");

            window.scrollTo(0, savedScrollY);

            fullButton.textContent = "全画面";
        }
    });

    const collapseButton = createButton("折りたたむ", () => {
      const collapsed = block.classList.toggle("cb-collapsed");
      collapseButton.textContent = collapsed ? "展開" : "折りたたむ";
    });

    actions.append(
      status,
      copyButton,
      downloadButton,
      wrapButton,
      fullButton,
      collapseButton
    );

    header.append(languageLabel, actions);
    block.append(header, content);

    await refresh();
  }
  
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;

    const fullscreen = document.querySelector(".cb-fullscreen");

    if (!fullscreen) return;

    fullscreen.classList.remove("cb-fullscreen");

    document.documentElement.classList.remove("cb-modal-open");
    document.body.classList.remove("cb-modal-open");

    const button = Array.from(
        fullscreen.querySelectorAll(".cb-button")
    ).find(button => button.textContent === "全画面解除");

    if (button) {
        button.textContent = "全画面";
    }

    window.scrollTo(0, savedScrollY);
  });

  async function start() {
    const blocks = document.querySelectorAll(
      ".codeblock"
    );

    if (!blocks.length) return;

    loadStyle();

    try {
      await loadScript(HIGHLIGHT_JS);
    } catch {
      console.warn("Highlight.jsを読み込めませんでした。");
    }

    await Promise.all(
      Array.from(blocks).map(initialize)
    );
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();