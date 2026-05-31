(() => {
  if (window.__gptChatShareLoaded) {
    return;
  }

  window.__gptChatShareLoaded = true;

  const state = {
    enabled: false,
    selectedElements: new Set(),
    observer: null,
  };

  function getMessageElements() {
    const messages = Array.from(document.querySelectorAll("[data-message-author-role]"));
    const containers = messages.map((message) => {
      return (
        message.closest("article") ||
        message.closest("[data-testid^='conversation-turn']") ||
        message
      );
    });

    return Array.from(new Set(containers));
  }

  function getRole(element) {
    const message = getMessageContent(element);

    return message?.getAttribute("data-message-author-role") || "message";
  }

  function getMessageContent(element) {
    return element.matches("[data-message-author-role]")
      ? element
      : element.querySelector("[data-message-author-role]");
  }

  function sanitizeRichHtml(message) {
    const source = message?.querySelector(".markdown") || message;
    const allowedTags = new Set([
      "A",
      "B",
      "BLOCKQUOTE",
      "BR",
      "CODE",
      "DIV",
      "EM",
      "H1",
      "H2",
      "H3",
      "H4",
      "HR",
      "I",
      "LI",
      "OL",
      "P",
      "PRE",
      "SPAN",
      "STRONG",
      "TABLE",
      "TBODY",
      "TD",
      "TH",
      "THEAD",
      "TR",
      "UL",
    ]);

    function sanitizeNode(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        return document.createTextNode(node.textContent);
      }

      if (node.nodeType !== Node.ELEMENT_NODE) {
        return document.createDocumentFragment();
      }

      if (["BUTTON", "SCRIPT", "STYLE", "SVG", "IMG", "INPUT", "TEXTAREA"].includes(node.tagName)) {
        return document.createDocumentFragment();
      }

      if (!allowedTags.has(node.tagName)) {
        const fragment = document.createDocumentFragment();
        node.childNodes.forEach((child) => fragment.append(sanitizeNode(child)));
        return fragment;
      }

      const clean = document.createElement(node.tagName.toLowerCase());

      if (node.tagName === "A") {
        const href = node.getAttribute("href") || "";

        if (/^https?:\/\//i.test(href)) {
          clean.setAttribute("href", href);
          clean.setAttribute("target", "_blank");
          clean.setAttribute("rel", "noreferrer");
        }
      }

      node.childNodes.forEach((child) => clean.append(sanitizeNode(child)));
      return clean;
    }

    const wrapper = document.createElement("div");

    source?.childNodes.forEach((child) => wrapper.append(sanitizeNode(child)));
    return wrapper;
  }

  function getSelectedTurns() {
    return getMessageElements()
      .filter((element) => state.selectedElements.has(element))
      .map((element) => {
        const message = getMessageContent(element);
        const cleanMessage = sanitizeRichHtml(message);

        return {
          role: getRole(element),
          content: cleanMessage?.innerText.trim() || "",
          html: cleanMessage?.innerHTML.trim() || "",
        };
      })
      .filter((turn) => turn.content);
  }

  function createPicker(element) {
    if (element.querySelector(":scope > .gpt-share-picker")) {
      return;
    }

    const role = getRole(element);
    const label = document.createElement("label");
    const checkbox = document.createElement("input");
    const text = document.createElement("span");

    label.className = "gpt-share-picker";
    checkbox.type = "checkbox";
    checkbox.checked = state.selectedElements.has(element);
    text.textContent = role === "user" ? "选择提问" : "选择回答";

    checkbox.addEventListener("change", () => {
      if (checkbox.checked) {
        state.selectedElements.add(element);
        element.classList.add("gpt-share-selected");
      } else {
        state.selectedElements.delete(element);
        element.classList.remove("gpt-share-selected");
      }

      showToast();
    });

    label.append(checkbox, text);
    element.classList.add("gpt-share-selectable");
    element.append(label);
  }

  function decorateMessages() {
    if (!state.enabled) {
      return;
    }

    getMessageElements().forEach(createPicker);
  }

  function removePickers() {
    document.querySelectorAll(".gpt-share-picker").forEach((picker) => picker.remove());
    document.querySelectorAll(".gpt-share-selectable").forEach((element) => {
      element.classList.remove("gpt-share-selectable");
    });
  }

  function clearSelection() {
    state.selectedElements.forEach((element) => {
      element.classList.remove("gpt-share-selected");
    });
    state.selectedElements.clear();
    document.querySelectorAll(".gpt-share-picker input").forEach((checkbox) => {
      checkbox.checked = false;
    });
  }

  function showToast() {
    document.querySelector(".gpt-share-toast")?.remove();

    const toast = document.createElement("div");
    toast.className = "gpt-share-toast";
    toast.textContent = `已选择 ${state.selectedElements.size} 段内容`;
    document.body.append(toast);

    window.setTimeout(() => toast.remove(), 1300);
  }

  function enableSelector() {
    state.enabled = true;
    decorateMessages();

    if (!state.observer) {
      state.observer = new MutationObserver(decorateMessages);
      state.observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  function disableSelector() {
    state.enabled = false;
    state.observer?.disconnect();
    state.observer = null;
    removePickers();
  }

  function getStatus() {
    return {
      enabled: state.enabled,
      selectedCount: state.selectedElements.size,
      availableCount: getMessageElements().length,
    };
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.type === "GET_STATUS") {
      sendResponse(getStatus());
      return;
    }

    if (message.type === "ENABLE_SELECTOR") {
      enableSelector();
      sendResponse(getStatus());
      return;
    }

    if (message.type === "DISABLE_SELECTOR") {
      disableSelector();
      sendResponse(getStatus());
      return;
    }

    if (message.type === "CLEAR_SELECTION") {
      clearSelection();
      sendResponse(getStatus());
      return;
    }

    if (message.type === "GET_SELECTED_TURNS") {
      sendResponse({ turns: getSelectedTurns() });
    }
  });
})();
