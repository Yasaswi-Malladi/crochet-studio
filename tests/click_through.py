"""Clicks through every line of every project and opens every lesson.

    pip install playwright && playwright install chromium
    python3 build.py && python3 tests/click_through.py

Optional: CHROME=/path/to/chrome, THREE=/path/to/three.min.js (to run offline).
"""
import os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'index.html')
WALK = """()=>{const $=i=>document.getElementById(i);let n=0;const bad=[];
while($('bn').textContent!='Finished'&&n<400){n++;const t=$('nr').textContent+'|'+$('nd').textContent+$('nx').textContent+$('nn').textContent;
if(/undefined|NaN|null/.test(t))bad.push(t);$('bn').click()}return[n,$('nr').textContent,bad]}"""
problems = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    page = b.new_page(viewport={'width': 390, 'height': 800})
    page.set_default_timeout(300000)
    page.on('pageerror', lambda e: problems.append(str(e)))
    if os.environ.get('THREE'):
        page.route('**/three.min.js', lambda r: r.fulfill(path=os.environ['THREE'], content_type='text/javascript'))
        page.route('**/fonts.g*/**', lambda r: r.abort())
    page.goto(URL + '#projects'); page.wait_for_timeout(1500)
    for pid in page.evaluate("PROJECTS.map(p=>p.id)"):
        page.evaluate(f"location.hash='build-{pid}'"); page.wait_for_timeout(500)
        n, end, bad = page.evaluate(WALK)
        print(f'{pid}: {n} clicks, {end}', flush=True)
        if end != 'All done!' or bad: problems.append(f'{pid}: {end} {bad}')
    # paste the example pattern, save it, build it to the end, then delete it
    page.evaluate("location.hash='paste'"); page.wait_for_timeout(300)
    page.click('#pex'); page.wait_for_timeout(1500)
    if 'adds up' not in page.inner_text('#psum'): problems.append('paste: ' + page.inner_text('#psum'))
    page.click('#psg'); page.wait_for_timeout(800)
    n, end, bad = page.evaluate(WALK)
    print(f'pasted example: {n} clicks, {end}', flush=True)
    if end != 'All done!' or bad: problems.append(f'pasted example: {end} {bad}')
    page.click('#m-design'); page.wait_for_timeout(500); page.click('[data-ad]'); page.click('[data-ad]'); page.wait_for_timeout(300)
    if page.evaluate('PROJECTS.some(p=>p.own)'): problems.append('pasted example was not deleted')
    # a pattern with short rows, pasted: nothing flagged, and three pieces bend
    page.evaluate("location.hash='paste'"); page.wait_for_timeout(300)
    page.fill('#ptx', open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'patterns', 'bent.txt'), encoding='utf-8').read())
    page.click('#pgo'); page.wait_for_timeout(2500)
    if 'adds up' not in page.inner_text('#psum'): problems.append('short rows: ' + page.inner_text('#psum'))
    # a 3D file becomes a pattern, is saved, and can be built
    page.evaluate("location.hash='model'"); page.wait_for_timeout(300); page.click('#mex')
    page.wait_for_function("/^Done/.test(document.getElementById('msay').textContent)||document.getElementById('msay').className=='err'", timeout=90000)
    if 'Done' not in page.inner_text('#msay') or 'Beak' not in page.inner_text('#mlist'): problems.append('3D file: ' + page.inner_text('#msay'))
    page.click('#msv'); page.wait_for_timeout(1500)
    if page.inner_text('#pt') != 'Duckling' or not page.query_selector_all('#lines button'): problems.append('3D file: not saved')
    # the calculators at the ends of their sliders
    page.evaluate("location.hash='shapes'"); page.wait_for_selector('#calc h3')
    for k in 'cbo': page.click(f'[data-see={k}]')
    out = page.evaluate('''async()=>{const bad=[],w=t=>new Promise(r=>setTimeout(r,t));
      for(const b of document.querySelectorAll('#k-t button')){b.click();for(const end of['min','max'])for(const r of document.querySelectorAll('#calc input')){const v=r.value;r.value=r[end];r.dispatchEvent(new Event('input',{bubbles:true}));if(/undefined|NaN|Infinity/.test(document.getElementById('calc').textContent))bad.push(r.id+' '+end);await w(900);r.value=v;r.dispatchEvent(new Event('input',{bubbles:true}))}}return bad}''')
    print('calculators checked', flush=True)
    if out: problems.append(f'calculators: {out}')
    ids = page.evaluate("LESSONS.map(l=>l.id)")
    for lid in ids:
        page.evaluate(f"location.hash='learn-{lid}'"); page.wait_for_timeout(150)
        ok = page.evaluate("""()=>{const s=document.getElementById('scr');for(let v=0;v<=1000;v+=50){s.value=v;s.dispatchEvent(new Event('input'))}
        const c=document.getElementById('lcv'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let k=0;for(let i=3;i<d.length;i+=4)k+=d[i]>0;
        return k>2000&&!/undefined|NaN/.test(document.getElementById('v-learn').innerText)}""")
        if not ok: problems.append('lesson ' + lid)
    print(len(ids), 'lessons checked')
    if page.evaluate('document.documentElement.scrollWidth') > 390: problems.append('page is wider than the phone screen')
    b.close()
print('Problems:', problems or 'none')
sys.exit(1 if problems else 0)
