# Chrome Web Store: what to paste

Upload `extension/inkulator-extension.zip`.

## Store listing

**Name** (comes from the zip): Inkulator: handwritten maths for Excalidraw and tldraw

**Summary** (comes from the zip): Write maths by hand on Excalidraw or tldraw and get the answer in your own handwriting. Works on your computer, with no account.

**Description**

Write a line of maths with the pen on excalidraw.com or tldraw.com and pause. The answer appears faintly next to it, in your own handwriting. Press Tab, or tap the answer with your pen, finger or mouse, to keep it. Press Esc, or just keep writing, to leave it out.

Made for pens too: on a touchscreen laptop or a Chromebook the buttons are large enough for a finger, and your palm does not disturb the writing.

It can do:
• Equations, inequalities and several equations at once
• Fractions, powers, roots and trigonometry
• Derivatives, integrals, limits and sums
• Matrices
• Graphs, for lines such as y = x² − 3

Lines written at an angle work too. You can also write a question mark, as in 5 + 3 ?

Answers and graphs you keep become normal shapes on your board, so you can move them, export them and share them. Point at a graph to follow the curve, look around or zoom. Letters like a in y = ax² get a slider. If a symbol was read wrongly, select it and choose the right one. Inkulator remembers.

Prefer to be asked first? Open the √x menu on the board and choose Buttons. You then get a small Solve or Graph button instead of the answer.

Everything happens on your computer. There is no account, no server and no tracking.

On any other website, press the Inkulator button to lay a clear sheet over the page and write your maths on that.

Messy writing can be misread, so check answers that matter.

Free and open source: https://github.com/Proxyy587/inkulator

Inkulator is an independent project. It is not made or endorsed by Excalidraw or tldraw.

**Category**: Education
**Language**: English
**Store icon** (128 × 128): `icons/128.png`
**Screenshots** (1280 × 800, in this order): `screenshot-1.png` to `screenshot-5.png`
**Small promo tile** (440 × 280): `promo-440x280.png`

## Privacy tab

**Single purpose**: Solves maths that the person writes by hand on a web page, and shows the answer next to it.

**Why each permission is needed**
- `activeTab`: to add a sheet for handwritten maths to the current page, only after the person presses the button.
- `scripting`: to connect to a whiteboard tab that was already open, and to add that sheet.
- `storage`: to remember settings and handwriting examples on this computer.
- Site access to excalidraw.com and tldraw.com: to read the pen strokes on the board and draw the answers there.

**Remote code**: No. All code is in the package.
**Data collected**: nothing is collected. Tick none of the data types, or "I do not collect any user data" if that box is shown. Then tick the statements that say you follow the data rules.
**Privacy policy address**: https://github.com/Proxyy587/inkulator/blob/main/PRIVACY.md

## Steps
1. Make sure the privacy address above opens. Google is making it compulsory for every extension from January 2027.
2. Register at https://chrome.google.com/webstore/devconsole. Google charges a one-time fee. The account's email address cannot be changed later. Verify the contact email there too.
3. Press "New item", upload the zip, paste the text above and add the pictures.
4. Send it for review.

The extension is public at https://chromewebstore.google.com/detail/inkulator-handwritten-mat/ncabghbpmneiebafgmoondckfhbdhhkd

For an update: raise `version` in `extension/manifest.json`, run `npm run extension`, and upload the new zip.
