# Chu against Han

A playable retelling of the war between Liu Bang and Xiang Yu (207 to 202 BC), made for a phone.

You play Liu Bang. The historian Sima Qian tells the story one sentence at a time, and you make the moves yourself on a pen-drawn 3D map you can turn and pinch.

## Putting it online

Host this folder with GitHub Pages: **Settings → Pages → Deploy from a branch → `main`, `/ (root)`**. `index.html` is the page.

The page needs an internet connection. It loads its typeface from Google Fonts and three.js from a CDN.

## Files

| File | What it holds |
| --- | --- |
| `index.html` | the page and its styles |
| `campaign.js` | the title page, the three leads, and notes on how the story is written |
| `c0-before.js` to `c7-gaixia.js` | the story, one file per chapter |
| `glossary.js` | the tap-for-a-note texts |
| `lands.js`, `stage.js` | the 3D maps and the armies on them |
| `scenes.js` | the drawn cutscenes |
| `app.js` | ties it together |
