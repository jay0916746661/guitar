"""打開練習版跑一輪：三個分頁、招式、選曲、伴奏譜，有錯就回傳 1。
需要：pip install playwright && playwright install chromium"""
import subprocess,sys,time
from pathlib import Path
R=Path(__file__).resolve().parents[1]
from playwright.sync_api import sync_playwright
s=subprocess.Popen(['python3','-m','http.server','8199','-d',str(R)],stdout=-3,stderr=-3); time.sleep(1)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--autoplay-policy=no-user-gesture-required','--no-sandbox']); g=b.new_page(viewport={'width':390,'height':844})
    er=[]; g.on('pageerror',lambda e:er.append(str(e))); g.on('response',lambda r:r.status>=400 and er.append(r.url)); g.on('requestfailed',lambda r:er.append('F '+r.url))
    g.goto('http://localhost:8199/'); time.sleep(1);
    print('songs',g.locator('#sgL button').count()); g.locator('#sgL button').first.click(); time.sleep(.3); g.locator('#shX').click()
    g.click('[data-d=move]'); print('moves',g.locator('[data-mv]').count()); g.locator('[data-mv]').first.click(); time.sleep(.3); g.locator('#shX').click()
    g.click('[data-d=mine]'); g.click('#met'); time.sleep(.5); g.click('#met')
    g.click('[data-p=gtr]'); time.sleep(.5); print('uni',g.locator('#uni .box').count()); g.click('[data-g=songs]'); time.sleep(1);
    g.click('[data-p=jam]'); time.sleep(12); print('jam',g.locator('#jlL .jl').count(),repr(g.inner_text('#jmX')) if g.locator('#jmX').count() else 'staged',g.locator('canvas').count())
    g.locator('#jlL .jp').nth(3).click(); time.sleep(2); print(g.inner_text('#jmYt'),g.locator('#jmB button').count()); g.evaluate('scrollTo(0,0)'); time.sleep(3);
    print('w',g.evaluate('document.documentElement.scrollWidth'),'ERR',er); b.close()
s.terminate()
sys.exit(1 if er else 0)
