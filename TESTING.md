# GPT Chat Share Manual Test Checklist

Use the same unpacked extension folder in Chrome and Edge:

`gpt-chat-share-extension`

## Reload after changes

1. Open `chrome://extensions` or `edge://extensions`.
2. Enable developer mode.
3. Click reload on `GPT Chat Share`.
4. Refresh the open `https://chatgpt.com/` conversation page.

## Core flow

1. Open a ChatGPT conversation containing at least two user/assistant turns.
2. Click the extension and choose `开始选择`.
3. Select one question and one answer.
4. Reopen the extension and confirm the selected count.
5. Click `生成分享图`.
6. Edit the title, subtitle, and one message.
7. Click `复制 Markdown` and paste into a text editor.
8. Click `下载 PNG 长图` and open the downloaded image.

## Rich text flow

Use an answer containing:

- Paragraphs separated by blank lines.
- A bullet list and a numbered list.
- `##`-style headings rendered by ChatGPT.
- Inline code such as `.pptx`.
- A link and a horizontal divider.
- A table with a header row and several body rows.

Confirm that the preview page and downloaded PNG preserve visible hierarchy instead of turning each line into an oversized plain-text paragraph.
Confirm that tables keep visible columns, borders, header styling, and wrapped cell text in the downloaded PNG.
Confirm that copied Markdown contains pipe-delimited table rows and a `| --- |` divider row instead of concatenated cell text.
Confirm that a table nested inside multiple `<div>` containers renders identically in the preview page and downloaded PNG.

## Privacy flow

Use a temporary test message containing examples such as:

```text
test@example.com
13800138000
sk-test_example_1234567890
https://example.com/?token=temporary-secret
```

Confirm that the preview page:

1. Reports detected risks.
2. Replaces detected values after clicking `一键遮盖`.
3. Restores the original values after clicking `撤销遮盖`.
4. Still allows manual editing after masking.

## Error flow

Confirm that:

1. Opening the popup outside `chatgpt.com` shows a helpful message.
2. Opening the popup on the ChatGPT homepage without a conversation shows a helpful message.
3. Reloading the extension and refreshing the page restores normal selection behavior.
4. Very long conversations display an error instead of silently failing to export.

## Browser compatibility

Run the core flow in:

- Latest Chrome stable.
- Latest Microsoft Edge stable.

Both browsers support Manifest V3. Keep the same source folder unless a browser-specific issue appears.
