# 給所有 AI 的說明（Claude、ChatGPT、Codex、Gemini、Antigravity、Duet、Dot、Muse）

這是 Jim 的樂器與跳舞練習網頁，程式都在 `practice/`。純 HTML／CSS／JS，改完存檔就能看，不用建置（只有 3D 舞台例外）。

## 先看哪個檔案
| 要改什麼 | 檔案 |
|---|---|
| 版面、分頁、按鈕文字 | `practice/index.html` |
| 顏色、字級、間距 | `practice/css/app.css`（合奏專用：`practice/jam/jam.css`） |
| 跳舞、五度圈、指板、節拍器的行為 | `practice/js/app.js` |
| 跳舞招式和歌單 | `practice/js/data.js` |
| 吉他歌曲、和弦表、和弦進行 | `practice/js/chord-data.js`（程式在 `js/chord-map.js`） |
| 吉他選曲簿、和弦地圖（獨立頁面） | `practice/guitar/songs.html`、`practice/guitar/chords.html` |
| 即興練習清單的和弦譜 | `practice/jam/songs.js` |
| 合奏頁：段落循環、自動加速、指板、按法、六步練習、練習紀錄、清單 | `practice/jam/jam.js`（六步的文字在 `STEP`，按法在 `grips()`，音階對應在 `scale()`） |
| 每首歌對到《爵士樂寶典》哪幾頁、建議讀的順序 | `practice/jam/book.js`（只放頁碼、主題名和自己寫的練法，不放書的內文、譜例或掃描頁） |
| 每首歌的 YouTube 伴奏與教學連結 | `practice/jam/yt.js`（只放連結，新增前先確認影片還在） |
| 分段練（4 小節一段、接起來、整首，過關紀錄） | `practice/jam/seg.js`；曲子形狀圖、跟著和弦走的指板也在這裡。和弦顏色 `--cM` 大調、`--cm` 小調、`--cD` 屬七、`--co` 減，整頁共用（循環靠 `jam.js` 最後的 `window.JAM_SEG`） |
| 鋼琴鍵盤圖（和弦音、下一個音、伴奏正在按的鍵） | `practice/jam/keys.js`（`window.KEYB.svg()`，分段練和「這個和弦怎麼彈」共用） |
| 聽自己彈（錄一輪重播、判斷有沒有彈到 3 音和 7 音） | `practice/jam/mic.js`（聲音不存檔、不上傳） |
| 合奏頁的區塊順序、選歌收合與搜尋、「這首的資料」分頁 | `practice/jam/flow.js`（最後載入，只搬區塊） |
| 譜變指板（點五線譜，轉成指板和 TAB） | `practice/jam/staff.js`（歌的旋律由使用者自己點，不要在程式裡附任何歌的旋律） |
| 3D 舞台、燈光、三重奏聲音 | `practice/src/stage/`，改完要重新建置 |
| 樂器模型和烘焙光影（Blender） | `practice/src/blender/`，只當參考，路徑和原始模型不在這裡 |
| Logic 伴奏（五段分軌循環，速度固定） | `practice/jam/logic.js`、音檔在 `practice/jam/logic/` |
| 和弦進行庫（級數、歌曲例子、出處） | 資料 `practice/jam/prog-data.js`，播放和清單 `practice/jam/prog.js`（收藏存在 localStorage `prog-v1`） |

`practice/jam/trio-lib.js` 是建置出來的檔案，不要直接改。

## 新增或修改一首和弦譜
在 `practice/jam/songs.js` 加一行。空白分小節；`_` 同一小節換和弦；`:2` 拍數；`%` 重複上一小節；`[A]` 段落；`@3` 之後每小節 3 拍。
```js
"歌名":{bpm:120,feel:"swing",ok:0,note:"可省略",c:"[A] Dm7 G7 Cmaj7 % [B] Fmaj7 Bb7 Em7_A7 Dm7_G7"},
```
- `ok:1` 只給有對過公開來源的譜，沒對過一律 `ok:0`。
- 歌名要和 `jam.js` 清單裡的一字不差，才會連起來。

## 預覽與測試
```bash
cd practice && python3 -m http.server 8000      # 開 http://localhost:8000
pip install playwright && playwright install chromium
python3 practice/test/check.py                  # 在 repo 根目錄跑，最後一行要是 ERR []
```
重新建置 3D 舞台：`cd practice/src/stage && npm install && npm run build`

## 方向
Jim 要的是「實際幫他練會」：譜、按法、慢速、循環、紀錄優先。3D 舞台預設收起來，不要再往畫面加工。

## 規則
1. 開新分支改，改完發 PR，回報分支名和 PR 連結。不要直接推 `main`，不要 force push，不要刪 repo。
2. 這個 repo 是公開的。不放客戶、老師、同學的名字、聯絡方式或影片，不放公司資料、密碼、金鑰。
3. 不放有版權的主旋律、歌詞或樂譜圖片，只放和弦與曲式。
4. 不確定的事寫「待查」，不要編。
5. `practice/jam/NOTICE.txt` 和頁面下方的出處要留著，新增素材要補上授權。
6. 手機寬度 390px 要能用，不能左右捲動。介面用台灣繁體中文。
7. 改了檔案結構或格式，同一個 PR 要更新這份說明。

## 回報格式
做了什麼、改了哪些檔案、測試結果、沒做到什麼。

## 使用者資料存在哪
都在使用者自己的瀏覽器：`localStorage` 的 `prac-v1`、`jam-v1`、`impro-v1`、`impro-log-v1`、`chordmap-v1`、`book-v1`、`mel-v1`、`seg-v1`、`seg-view`、`seg-hide`、`mic-ear`，自己加的譜照片在 IndexedDB。改名會讓 Jim 的練習紀錄不見。
