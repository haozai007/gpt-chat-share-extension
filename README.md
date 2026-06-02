# GPT Chat Share

Select ChatGPT conversation excerpts and export them locally as formatted Markdown or shareable PNG long screenshots.

GPT Chat Share is a Manifest V3 browser extension for Chrome and Microsoft Edge. It preserves rich formatting such as headings, paragraphs, lists, tables, links, dividers, inline code, and code blocks instead of flattening conversations into plain text.

## Features

- Select individual ChatGPT questions and answers.
- Preview and edit selected content before sharing.
- Preserve rich ChatGPT answer formatting.
- Copy the selected conversation as Markdown.
- Export a mobile-friendly PNG long screenshot.
- Scan for common sensitive data and mask it locally.
- Keep conversation processing inside the browser.

## Install locally

1. Download or clone this repository.
2. Open `chrome://extensions` in Chrome or `edge://extensions` in Microsoft Edge.
3. Enable developer mode.
4. Choose `Load unpacked`.
5. Select this repository folder.
6. Open a conversation on `https://chatgpt.com/` and refresh the page.

## Use

1. Open a ChatGPT conversation.
2. Click the GPT Chat Share extension icon.
3. Click `开始选择`.
4. Select the questions and answers you want to share.
5. Reopen the extension and click `生成分享图`.
6. Edit, scan for sensitive data, copy Markdown, or download the PNG long screenshot.

## Privacy

Conversation excerpts are processed locally in the browser and are not uploaded to a server. See [PRIVACY.md](PRIVACY.md).

## Testing

Follow [TESTING.md](TESTING.md) before publishing a release.

## Disclaimer

GPT Chat Share is an independent open-source project. It is not affiliated with or endorsed by OpenAI.

## License

[MIT](LICENSE)

The bundled `html2canvas` dependency is distributed under its own MIT license. See [vendor/html2canvas.LICENSE.txt](vendor/html2canvas.LICENSE.txt).
