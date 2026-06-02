const DEMO_DRAFT = {
  title: "GPT 对话精选",
  subtitle: "整理成适合转发阅读的长截图",
  turns: [
    {
      role: "user",
      content: "Python 能怎么优化 PPT？",
      html: "<p>Python 能怎么优化 PPT？</p>",
    },
    {
      role: "assistant",
      content:
        "可以，而且现在已经有不少成熟的方式。Python 不只是“生成 PPT”，更适合做：\n批量优化\n自动排版\n数据可视化\nAI 内容整理\n一键生成演示文稿\n公司模板统一化\n如果你表弟本身已经在学 Python，那这是一个很适合练手、也很容易看到成果的方向。\nPython 能怎么优化 PPT？\n1. 自动生成 PPT（最常见）\n比如：\n输入一份文案\n自动拆分成页面\n自动加标题/图片/图表\n输出 .pptx\n常用库：\npython-pptx 官方文档\n这是目前最核心的 PPT 操作库。",
      html: `
        <p>可以，而且现在已经有不少成熟的方式。Python 不只是“生成 PPT”，更适合做：</p>
        <ul>
          <li>批量优化</li>
          <li>自动排版</li>
          <li>数据可视化</li>
          <li>AI 内容整理</li>
          <li>一键生成演示文稿</li>
          <li>公司模板统一化</li>
        </ul>
        <p>如果你表弟本身已经在学 Python，那这是一个很适合练手、也很容易看到成果的方向。</p>
        <hr>
        <h2>Python 能怎么优化 PPT？</h2>
        <h3>1. 自动生成 PPT（最常见）</h3>
        <p>比如：</p>
        <ul>
          <li>输入一份文案</li>
          <li>自动拆分成页面</li>
          <li>自动加标题/图片/图表</li>
          <li>输出 <code>.pptx</code></li>
        </ul>
        <p>常用库：</p>
        <ul>
          <li><a href="https://python-pptx.readthedocs.io/">python-pptx 官方文档</a></li>
        </ul>
        <p>这是目前最核心的 PPT 操作库。</p>
        <h2>不同需求下的建议对比表</h2>
        <div>
          <div>
            <table>
              <thead>
                <tr><th>如果你……</th><th>推荐应用</th><th>理由</th></tr>
              </thead>
              <tbody>
                <tr><td>想要体验接近 Krita 的无缝绘画感</td><td>Procreate / Adobe Fresco</td><td>专为 iPad 优化，功能强大</td></tr>
                <tr><td>有漫画或插画/动画需求</td><td>Clip Studio Paint / MediBang / Ibis Paint X</td><td>漫画专用工具丰富</td></tr>
                <tr><td>追求向量+光栅混合设计工作</td><td>Affinity Designer / Concepts</td><td>多功能混合绘图工具</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      `,
    },
  ],
};

const PRIVACY_PATTERNS = [
  { label: "邮箱", regex: /[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}/g, replacement: "[已隐藏邮箱]" },
  { label: "手机号", regex: /(?<!\d)1[3-9]\d{9}(?!\d)/g, replacement: "[已隐藏手机号]" },
  { label: "API Key", regex: /\b(?:sk|pk|api)[-_][a-zA-Z0-9_-]{16,}\b/g, replacement: "[已隐藏 API Key]" },
  {
    label: "私密参数",
    regex: /([?&](?:token|key|secret|signature|password)=)(?!\[已隐藏\])[^&#\s]+/gi,
    replacement: "$1[已隐藏]",
  },
];

const titleInput = document.querySelector("#titleInput");
const subtitleInput = document.querySelector("#subtitleInput");
const previewTitle = document.querySelector("#previewTitle");
const previewSubtitle = document.querySelector("#previewSubtitle");
const turnList = document.querySelector("#turnList");
const copyButton = document.querySelector("#copyButton");
const downloadButton = document.querySelector("#downloadButton");
const scanBadge = document.querySelector("#scanBadge");
const scanSummary = document.querySelector("#scanSummary");
const maskButton = document.querySelector("#maskButton");
const restoreButton = document.querySelector("#restoreButton");
const toast = document.querySelector("#toast");

let draft = structuredClone(DEMO_DRAFT);
let restorePoint = null;

function escapeHtml(text) {
  const element = document.createElement("div");
  element.textContent = text;
  return element.innerHTML;
}

function plainTextToHtml(text) {
  return text
    .split(/\n{2,}/)
    .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

function normalizeTurns(turns) {
  return turns.map((turn) => ({
    ...turn,
    content: turn.content || "",
    html: turn.html || plainTextToHtml(turn.content || ""),
  }));
}

function showToast(message) {
  toast.textContent = message;
  toast.hidden = false;
  window.setTimeout(() => {
    toast.hidden = true;
  }, 1800);
}

function roleLabel(role) {
  return role === "user" ? "提问" : "回答";
}

function syncHeadings() {
  previewTitle.textContent = draft.title;
  previewSubtitle.textContent = draft.subtitle;
}

function renderTurns() {
  turnList.replaceChildren();

  draft.turns.forEach((turn, index) => {
    const article = document.createElement("article");
    const role = document.createElement("span");
    const editor = document.createElement("div");

    article.className = `turn ${turn.role === "user" ? "user" : "assistant"}`;
    role.className = "role";
    role.textContent = roleLabel(turn.role);
    editor.className = "rich-content editor";
    editor.contentEditable = "true";
    editor.setAttribute("aria-label", `${role.textContent} ${index + 1}`);
    editor.innerHTML = turn.html;

    editor.addEventListener("input", () => {
      draft.turns[index].html = editor.innerHTML;
      draft.turns[index].content = editor.innerText.trim();
      saveDraft();
      updatePrivacyScan();
    });

    article.append(role, editor);
    turnList.append(article);
  });
}

function scanPrivacy() {
  const matches = [];

  draft.turns.forEach((turn, turnIndex) => {
    PRIVACY_PATTERNS.forEach((pattern) => {
      const results = turn.content.match(pattern.regex) || [];
      results.forEach(() => matches.push({ turnIndex, label: pattern.label }));
    });
  });

  return matches;
}

function updatePrivacyScan() {
  const matches = scanPrivacy();
  const grouped = matches.reduce((summary, match) => {
    summary[match.label] = (summary[match.label] || 0) + 1;
    return summary;
  }, {});
  const details = Object.entries(grouped)
    .map(([label, count]) => `${label} ${count} 处`)
    .join("、");

  scanBadge.className = `scan-badge ${matches.length ? "warning" : "safe"}`;
  scanBadge.textContent = matches.length ? `${matches.length} 处风险` : "未发现风险";
  scanSummary.textContent = matches.length
    ? `检测到可能需要隐藏的内容：${details}。`
    : "没有检测到常见敏感信息，仍建议手动检查一次。";
  maskButton.disabled = matches.length === 0;
}

function replaceSensitiveText(text) {
  return PRIVACY_PATTERNS.reduce((masked, pattern) => masked.replace(pattern.regex, pattern.replacement), text);
}

function maskHtml(html) {
  const template = document.createElement("template");
  template.innerHTML = html;
  const walker = document.createTreeWalker(template.content, NodeFilter.SHOW_TEXT);
  const textNodes = [];

  while (walker.nextNode()) {
    textNodes.push(walker.currentNode);
  }

  textNodes.forEach((node) => {
    node.textContent = replaceSensitiveText(node.textContent);
  });
  template.content.querySelectorAll("a[href]").forEach((link) => {
    link.setAttribute("href", replaceSensitiveText(link.getAttribute("href")));
  });
  return template.innerHTML;
}

function maskSensitiveContent() {
  restorePoint = structuredClone(draft.turns);
  draft.turns = draft.turns.map((turn) => ({
    ...turn,
    content: replaceSensitiveText(turn.content),
    html: maskHtml(turn.html),
  }));
  restoreButton.disabled = false;
  renderTurns();
  saveDraft();
  updatePrivacyScan();
  showToast("敏感信息已遮盖，请再次确认");
}

function restoreMaskedContent() {
  if (!restorePoint) {
    return;
  }

  draft.turns = restorePoint;
  restorePoint = null;
  restoreButton.disabled = true;
  renderTurns();
  saveDraft();
  updatePrivacyScan();
  showToast("已撤销自动遮盖");
}

async function loadDraft() {
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    const result = await chrome.storage.local.get("shareDraft");

    if (result.shareDraft?.turns?.length) {
      draft = result.shareDraft;
    }
  }

  draft.turns = normalizeTurns(draft.turns);
}

function saveDraft() {
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    chrome.storage.local.set({ shareDraft: draft });
  }
}

function escapeMarkdownTableCell(text) {
  return text
    .replace(/\|/g, "\\|")
    .replace(/\r?\n+/g, "<br>")
    .trim();
}

function tableToMarkdown(table) {
  const rows = Array.from(table.querySelectorAll("tr")).map((row) => {
    return Array.from(row.children).map((cell) => escapeMarkdownTableCell(cell.textContent));
  });

  if (!rows.length) {
    return "";
  }

  const columnCount = Math.max(...rows.map((row) => row.length));
  const normalizedRows = rows.map((row) => {
    return [...row, ...Array.from({ length: columnCount - row.length }, () => "")];
  });
  const header = normalizedRows[0];
  const divider = Array.from({ length: columnCount }, () => "---");
  const body = normalizedRows.slice(1);

  return [header, divider, ...body]
    .map((row) => `| ${row.join(" | ")} |`)
    .join("\n") + "\n\n";
}

function nodeToMarkdown(node, depth = 0) {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent.trim() ? node.textContent : "";
  }

  if (node.nodeType !== Node.ELEMENT_NODE) {
    return "";
  }

  const children = Array.from(node.childNodes)
    .map((child) => nodeToMarkdown(child, depth))
    .join("");

  switch (node.tagName) {
    case "H1":
      return `# ${children.trim()}\n\n`;
    case "H2":
      return `## ${children.trim()}\n\n`;
    case "H3":
      return `### ${children.trim()}\n\n`;
    case "H4":
      return `#### ${children.trim()}\n\n`;
    case "P":
    case "DIV":
      return `${children.trim()}\n\n`;
    case "BR":
      return "\n";
    case "UL":
    case "OL":
      return `${children}\n`;
    case "LI": {
      const parent = node.parentElement;
      const marker = parent?.tagName === "OL" ? `${Array.from(parent.children).indexOf(node) + 1}.` : "-";
      return `${"  ".repeat(depth)}${marker} ${children.trim()}\n`;
    }
    case "STRONG":
    case "B":
      return `**${children}**`;
    case "EM":
    case "I":
      return `*${children}*`;
    case "CODE":
      return node.parentElement?.tagName === "PRE" ? children : `\`${children}\``;
    case "PRE":
      return `\`\`\`\n${children.trim()}\n\`\`\`\n\n`;
    case "A":
      return `[${children.trim()}](${node.getAttribute("href") || ""})`;
    case "HR":
      return "---\n\n";
    case "BLOCKQUOTE":
      return children
        .trim()
        .split("\n")
        .map((line) => `> ${line}`)
        .join("\n") + "\n\n";
    case "TABLE":
      return tableToMarkdown(node);
    default:
      return children;
  }
}

function htmlToMarkdown(html) {
  const template = document.createElement("template");
  template.innerHTML = html;
  return Array.from(template.content.childNodes)
    .map((node) => nodeToMarkdown(node))
    .join("")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function toMarkdown() {
  const sections = [`# ${draft.title}`, draft.subtitle];

  draft.turns.forEach((turn) => {
    sections.push(`## ${roleLabel(turn.role)}\n\n${htmlToMarkdown(turn.html)}`);
  });

  return sections.filter(Boolean).join("\n\n");
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return;
  } catch {
    const textarea = document.createElement("textarea");

    textarea.value = text;
    textarea.style.cssText = "position:fixed;left:-9999px;top:0;";
    document.body.append(textarea);
    textarea.focus();
    textarea.select();

    const copied = document.execCommand("copy");
    textarea.remove();

    if (!copied) {
      throw new Error("Clipboard copy failed");
    }
  }
}

async function createLongImage() {
  await document.fonts?.ready;

  const shareCard = document.querySelector("#shareCard");
  const exportCard = shareCard.cloneNode(true);
  const exportHost = document.createElement("div");

  exportHost.style.cssText = "position:fixed;left:-100000px;top:0;width:860px;background:#f6f0e8;";
  exportCard.style.width = "860px";
  exportCard.querySelectorAll("[contenteditable]").forEach((element) => {
    element.removeAttribute("contenteditable");
    element.removeAttribute("aria-label");
  });
  exportHost.append(exportCard);
  document.body.append(exportHost);

  const width = exportCard.scrollWidth;
  const height = exportCard.scrollHeight;

  if (height > 30000) {
    exportHost.remove();
    throw new Error("Conversation is too long for one PNG");
  }

  try {
    return await html2canvas(exportCard, {
      backgroundColor: "#f6f0e8",
      height,
      logging: false,
      scale: 2,
      useCORS: false,
      width,
      windowHeight: height,
      windowWidth: width,
    });
  } finally {
    exportHost.remove();
  }
}

titleInput.addEventListener("input", () => {
  draft.title = titleInput.value.trim() || "GPT 对话精选";
  syncHeadings();
  saveDraft();
});

subtitleInput.addEventListener("input", () => {
  draft.subtitle = subtitleInput.value.trim();
  syncHeadings();
  saveDraft();
});

maskButton.addEventListener("click", maskSensitiveContent);
restoreButton.addEventListener("click", restoreMaskedContent);

copyButton.addEventListener("click", async () => {
  try {
    await copyText(toMarkdown());
    showToast("Markdown 已复制");
  } catch {
    showToast("复制失败，请检查浏览器剪贴板权限");
  }
});

downloadButton.addEventListener("click", async () => {
  try {
    const canvas = await createLongImage();

    canvas.toBlob((blob) => {
      if (!blob) {
        showToast("长图生成失败，请减少分享内容");
        return;
      }

      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);

      link.download = "gpt-chat-share.png";
      link.href = url;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast("PNG 长图已下载");
    }, "image/png");
  } catch (error) {
    console.error(error);
    showToast(`长图生成失败：${error.message}`);
  }
});

async function initialize() {
  await loadDraft();
  titleInput.value = draft.title;
  subtitleInput.value = draft.subtitle;
  syncHeadings();
  renderTurns();
  updatePrivacyScan();
}

initialize();
