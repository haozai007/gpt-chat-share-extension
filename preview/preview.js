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

function nodeToMarkdown(node, depth = 0) {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent;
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

function extractRuns(node, style = {}) {
  if (node.nodeType === Node.TEXT_NODE) {
    return [{ text: node.textContent, style }];
  }

  if (node.nodeType !== Node.ELEMENT_NODE) {
    return [];
  }

  const nextStyle = { ...style };

  if (["STRONG", "B"].includes(node.tagName)) nextStyle.bold = true;
  if (["EM", "I"].includes(node.tagName)) nextStyle.italic = true;
  if (node.tagName === "CODE") nextStyle.code = true;
  if (node.tagName === "A") nextStyle.link = true;
  if (node.tagName === "BR") return [{ text: "\n", style: nextStyle }];

  return Array.from(node.childNodes).flatMap((child) => extractRuns(child, nextStyle));
}

function parseBlocks(html) {
  const template = document.createElement("template");
  const blocks = [];

  template.innerHTML = html;

  function appendElement(element, depth = 0) {
    if (element.nodeType === Node.TEXT_NODE) {
      if (element.textContent.trim()) {
        blocks.push({ type: "paragraph", runs: [{ text: element.textContent, style: {} }] });
      }
      return;
    }

    if (element.nodeType !== Node.ELEMENT_NODE) return;

    if (["UL", "OL"].includes(element.tagName)) {
      Array.from(element.children).forEach((item, index) => {
        const itemRuns = Array.from(item.childNodes)
          .filter((child) => child.nodeType !== Node.ELEMENT_NODE || !["UL", "OL"].includes(child.tagName))
          .flatMap((child) => extractRuns(child));

        blocks.push({
          type: "list",
          depth,
          marker: element.tagName === "OL" ? `${index + 1}.` : "•",
          runs: itemRuns.filter((run) => run.text.trim()),
        });
        Array.from(item.children)
          .filter((child) => ["UL", "OL"].includes(child.tagName))
          .forEach((child) => appendElement(child, depth + 1));
      });
      return;
    }

    if (/^H[1-4]$/.test(element.tagName)) {
      blocks.push({ type: element.tagName.toLowerCase(), runs: extractRuns(element) });
      return;
    }

    if (element.tagName === "HR") {
      blocks.push({ type: "hr" });
      return;
    }

    if (element.tagName === "PRE") {
      blocks.push({ type: "pre", runs: [{ text: element.textContent, style: { code: true } }] });
      return;
    }

    if (element.tagName === "BLOCKQUOTE") {
      blocks.push({ type: "quote", runs: extractRuns(element) });
      return;
    }

    if (["P", "DIV"].includes(element.tagName)) {
      const runs = extractRuns(element);
      if (runs.some((run) => run.text.trim())) blocks.push({ type: "paragraph", runs });
      return;
    }

    if (element.tagName === "TABLE") {
      Array.from(element.querySelectorAll("tr")).forEach((row) => {
        blocks.push({
          type: "paragraph",
          runs: [{ text: Array.from(row.children).map((cell) => cell.textContent.trim()).join("  |  "), style: {} }],
        });
      });
      return;
    }

    Array.from(element.childNodes).forEach((child) => appendElement(child, depth));
  }

  Array.from(template.content.childNodes).forEach((child) => appendElement(child));
  return blocks;
}

function roundedRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
  context.fill();
  context.stroke();
}

function blockMetrics(block) {
  const metrics = {
    paragraph: { fontSize: 28, lineHeight: 46, before: 0, after: 18 },
    list: { fontSize: 28, lineHeight: 44, before: 0, after: 5 },
    h1: { fontSize: 42, lineHeight: 58, before: 26, after: 14, bold: true },
    h2: { fontSize: 38, lineHeight: 54, before: 24, after: 12, bold: true },
    h3: { fontSize: 33, lineHeight: 48, before: 20, after: 10, bold: true },
    h4: { fontSize: 30, lineHeight: 46, before: 18, after: 8, bold: true },
    quote: { fontSize: 27, lineHeight: 44, before: 8, after: 16 },
    pre: { fontSize: 23, lineHeight: 38, before: 8, after: 18 },
    hr: { before: 18, after: 18, height: 2 },
  };

  return metrics[block.type] || metrics.paragraph;
}

function setFont(context, style, metrics) {
  const weight = style.bold || metrics.bold ? "700" : "400";
  const italic = style.italic ? "italic " : "";
  const family = style.code ? '"SFMono-Regular", Consolas, monospace' : '-apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';

  context.font = `${italic}${weight} ${metrics.fontSize}px ${family}`;
}

function wrapRuns(context, runs, maxWidth, metrics) {
  const lines = [[]];
  let width = 0;

  runs.forEach((run) => {
    Array.from(run.text).forEach((character) => {
      if (character === "\n") {
        lines.push([]);
        width = 0;
        return;
      }

      setFont(context, run.style, metrics);
      const characterWidth = context.measureText(character).width;

      if (width && width + characterWidth > maxWidth) {
        lines.push([]);
        width = 0;
      }

      lines.at(-1).push({ character, width: characterWidth, style: run.style });
      width += characterWidth;
    });
  });

  return lines;
}

function measureBlock(context, block, maxWidth) {
  const metrics = blockMetrics(block);

  if (block.type === "hr") return metrics.before + metrics.height + metrics.after;

  const indent = block.type === "list" ? 38 + block.depth * 28 : block.type === "quote" ? 18 : 0;
  const padding = block.type === "pre" ? 30 : 0;
  const lines = wrapRuns(context, block.runs, maxWidth - indent - padding, metrics);
  return metrics.before + lines.length * metrics.lineHeight + metrics.after + padding;
}

function drawBlock(context, block, x, top, width) {
  const metrics = blockMetrics(block);

  if (block.type === "hr") {
    context.strokeStyle = "#ded4c9";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(x, top + metrics.before);
    context.lineTo(x + width, top + metrics.before);
    context.stroke();
    return top + metrics.before + metrics.height + metrics.after;
  }

  const indent = block.type === "list" ? 38 + block.depth * 28 : block.type === "quote" ? 18 : 0;
  const padding = block.type === "pre" ? 30 : 0;
  const lines = wrapRuns(context, block.runs, width - indent - padding, metrics);
  let y = top + metrics.before;

  if (block.type === "pre") {
    context.fillStyle = "#292520";
    context.strokeStyle = "#292520";
    roundedRect(context, x, y, width, lines.length * metrics.lineHeight + padding, 15);
  }

  if (block.type === "quote") {
    context.fillStyle = "#cdb9a7";
    context.fillRect(x, y, 5, lines.length * metrics.lineHeight);
  }

  if (block.type === "list") {
    context.fillStyle = "#2a2622";
    context.font = `400 ${metrics.fontSize}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
    context.fillText(block.marker, x + block.depth * 28, y + metrics.fontSize);
  }

  lines.forEach((line) => {
    let cursor = x + indent + (block.type === "pre" ? 15 : 0);
    const baseline = y + metrics.fontSize + (block.type === "pre" ? 15 : 0);

    line.forEach(({ character, width: characterWidth, style }) => {
      setFont(context, style, metrics);

      if (style.code && block.type !== "pre") {
        context.fillStyle = "#eee8e1";
        context.fillRect(cursor - 2, baseline - metrics.fontSize, characterWidth + 4, metrics.fontSize + 7);
      }

      context.fillStyle = block.type === "pre" ? "#fffaf4" : style.link ? "#285844" : "#2a2622";
      context.fillText(character, cursor, baseline);
      cursor += characterWidth;
    });

    y += metrics.lineHeight;
  });

  return top + measureBlock(context, block, width);
}

function buildTurnLayouts(context) {
  const cardWidth = 912;
  const textWidth = cardWidth - 68;

  return draft.turns.map((turn) => {
    const blocks = parseBlocks(turn.html);
    const contentHeight = blocks.reduce((height, block) => height + measureBlock(context, block, textWidth), 0);
    return { ...turn, blocks, height: 104 + contentHeight + 20 };
  });
}

function createLongImage() {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  const turns = buildTurnLayouts(context);
  const width = 1080;
  const height = 260 + turns.reduce((total, turn) => total + turn.height + 24, 0) + 80;

  if (height > 30000) throw new Error("Conversation is too long for one PNG");

  canvas.width = width;
  canvas.height = height;
  context.fillStyle = "#f6f0e8";
  context.fillRect(0, 0, width, height);
  context.fillStyle = "#786c61";
  context.font = '800 18px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  context.fillText("GPT CHAT SHARE", 84, 80);
  context.fillStyle = "#24211d";
  context.font = '700 54px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  context.fillText(draft.title, 84, 150);
  context.fillStyle = "#786c61";
  context.font = '24px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  context.fillText(draft.subtitle, 84, 198);

  let top = 240;

  turns.forEach((turn) => {
    context.fillStyle = "#fffaf4";
    context.strokeStyle = "#eadfd2";
    context.lineWidth = 2;
    roundedRect(context, 84, top, 912, turn.height, 28);
    context.fillStyle = turn.role === "user" ? "#285844" : "#8a5a36";
    context.strokeStyle = context.fillStyle;
    roundedRect(context, 118, top + 26, 88, 42, 21);
    context.fillStyle = "#ffffff";
    context.font = '700 18px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    context.fillText(roleLabel(turn.role), 142, top + 54);

    let contentTop = top + 94;
    turn.blocks.forEach((block) => {
      contentTop = drawBlock(context, block, 118, contentTop, 844);
    });
    top += turn.height + 24;
  });

  context.fillStyle = "#8a7e73";
  context.font = '20px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  context.textAlign = "center";
  context.fillText("Shared conversation excerpt · Local only", width / 2, height - 42);
  return canvas;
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
    await navigator.clipboard.writeText(toMarkdown());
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
  } catch {
    showToast("长图生成失败，请减少内容后重试");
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
