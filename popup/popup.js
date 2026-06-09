const statusDot = document.querySelector("#statusDot");
const statusTitle = document.querySelector("#statusTitle");
const statusDetail = document.querySelector("#statusDetail");
const selectedCount = document.querySelector("#selectedCount");
const toggleButton = document.querySelector("#toggleButton");
const previewButton = document.querySelector("#previewButton");
const xhsButton = document.querySelector("#xhsButton");
const clearButton = document.querySelector("#clearButton");

let currentTabId = null;
let selectorEnabled = false;

function setStatus(kind, title, detail) {
  statusDot.className = `status-dot ${kind}`;
  statusTitle.textContent = title;
  statusDetail.textContent = detail;
}

function updateControls(status) {
  selectorEnabled = status.enabled;
  selectedCount.textContent = String(status.selectedCount);
  toggleButton.textContent = selectorEnabled ? "退出选择模式" : "开始选择";
  previewButton.disabled = status.selectedCount === 0;
  xhsButton.disabled = status.selectedCount === 0;
  clearButton.disabled = status.selectedCount === 0;
}

async function getCurrentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function sendMessage(type) {
  if (!currentTabId) {
    throw new Error("Missing active tab");
  }

  return chrome.tabs.sendMessage(currentTabId, { type });
}

function disableControls() {
  toggleButton.disabled = true;
  previewButton.disabled = true;
  xhsButton.disabled = true;
  clearButton.disabled = true;
}

function showActionError() {
  setStatus("error", "操作没有完成", "刷新 ChatGPT 页面后，再重新打开插件");
  disableControls();
}

async function initialize() {
  try {
    const tab = await getCurrentTab();
    currentTabId = tab?.id ?? null;

    if (!tab?.url?.startsWith("https://chatgpt.com/")) {
      setStatus("error", "请先打开 ChatGPT", "当前版本仅支持 chatgpt.com 对话页面");
      disableControls();
      return;
    }

    const status = await sendMessage("GET_STATUS");
    updateControls(status);
    setStatus(
      status.availableCount ? "ready" : "error",
      status.availableCount ? "已连接 ChatGPT" : "尚未检测到对话",
      status.availableCount
        ? `检测到 ${status.availableCount} 段可选择内容`
        : "请打开一个包含提问和回答的对话页面",
    );
  } catch {
    showActionError();
  }
}

toggleButton.addEventListener("click", async () => {
  try {
    const status = await sendMessage(selectorEnabled ? "DISABLE_SELECTOR" : "ENABLE_SELECTOR");
    updateControls(status);
  } catch {
    showActionError();
  }
});

clearButton.addEventListener("click", async () => {
  try {
    const status = await sendMessage("CLEAR_SELECTION");
    updateControls(status);
  } catch {
    showActionError();
  }
});

function getDraftTitle(turns) {
  const firstQuestion = turns.find((turn) => turn.role === "user")?.content || "";
  return firstQuestion.replace(/\s+/g, " ").slice(0, 42) || "GPT 对话精选";
}

async function openPreview(mode = "long") {
  try {
    const { turns } = await sendMessage("GET_SELECTED_TURNS");

    if (!turns.length) {
      setStatus("error", "没有可分享的文本", "请重新选择至少一段非空内容");
      return;
    }

    await chrome.storage.local.set({
      shareDraft: {
        title: mode === "xhs" ? getDraftTitle(turns) : "GPT 对话精选",
        subtitle: mode === "xhs" ? "AI 对话精华 · 小红书图文卡片" : "整理成适合转发阅读的长截图",
        turns,
        mode,
        updatedAt: new Date().toISOString(),
      },
    });

    await chrome.tabs.create({ url: chrome.runtime.getURL(`preview/preview.html?mode=${mode}`) });
    window.close();
  } catch {
    showActionError();
  }
}

previewButton.addEventListener("click", () => openPreview("long"));
xhsButton.addEventListener("click", () => openPreview("xhs"));

initialize();
