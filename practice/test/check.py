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
    print('today',g.inner_text('#jmTdT'),'/',g.inner_text('#jmTdS')); names=g.locator('#jlL .jl b').all_text_contents(); bad=[]
    for n in range(47):                                            # 每首都打開，逐小節看指板、四種模式
        g.locator('#jlL .jp').nth(n).evaluate('e=>e.click()'); time.sleep(.05); bars=g.locator('#jmB button').count(); ok=g.locator('#sgB').is_visible()
        if ok:
            r=g.evaluate("""()=>{const o=[];for(const m of ['g37','scale','grip','tone']){document.querySelector('#jmMo [data-m='+m+']').click();document.querySelectorAll('#jmB button').forEach(b=>{b.click();const t=document.getElementById('jmTx').innerText+document.getElementById('jmGr').innerHTML;if(/undefined|NaN|null/.test(t))o.push(b.textContent+m)})}return o}""")
            if r: bad.append((names[n],r[:3]))
    print('bad',bad); g.locator('#jlL .jp').nth(3).evaluate('e=>e.click()'); time.sleep(.2); print(g.inner_text('#jmYt'),g.locator('#jmB button').count(),g.locator('#jmRg button').all_inner_texts())
    g.locator('#jmRg button').last.click(); g.locator('#jmStL .jp').nth(5).click(); g.wait_for_function("document.getElementById('jmG').textContent==='停止'",timeout=30000)
    seen=[]
    for _ in range(26): time.sleep(.5); seen.append(g.inner_text('#jmI').split('／')[0]+'@'+g.inner_text('#jmVo'))
    print('loop2',list(dict.fromkeys(seen))); g.locator('#jmStL .jl button').first.click(); g.click('#jmG'); print(g.inner_text('#jmStN'),'|',g.inner_text('#jmTdD'))
    print('seg',g.inner_text('#sgB .sgc b'),g.locator('#sgB .sgm button').count()); print('book',g.locator('#bkB .jl').count(),g.locator('#bkO .jl').count(),g.inner_text('#bkB h2')); print('w',g.evaluate('document.documentElement.scrollWidth'),'ERR',er); b.close()
s.terminate()
sys.exit(1 if er else 0)
