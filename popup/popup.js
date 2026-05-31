const statusDot = document.querySelector("#statusDot");
const statusTitle = document.querySelector("#statusTitle");
const statusDetail = document.querySelector("#statusDetail");
const selectedCount = document.querySelector("#selectedCount");
const toggleButton = document.querySelector("#toggleButton");
const previewButton = document.querySelector("#previewButton");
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

previewButton.addEventListener("click", async () => {
  try {
    const { turns } = await sendMessage("GET_SELECTED_TURNS");

    if (!turns.length) {
      setStatus("error", "没有可分享的文本", "请重新选择至少一段非空内容");
      return;
    }

    await chrome.storage.local.set({
      shareDraft: {
        title: "GPT 对话精选",
        subtitle: "整理成适合转发阅读的长截图",
        turns,
        updatedAt: new Date().toISOString(),
      },
    });

    await chrome.tabs.create({ url: chrome.runtime.getURL("preview/preview.html") });
    window.close();
  } catch {
    showActionError();
  }
});

initialize();
