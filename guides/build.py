"""Run python3 guides/build.py after editing a recipe."""
from pathlib import Path
from html import escape as h
import re
root = Path(__file__).resolve().parents[1]
home = root / 'index.html'
base = 'https://idiotlabs.github.io/oss-tools/'
items = [
('csv-encoding','CSV','Test CP949 and Shift JIS CSV imports','csv-locale-lab','csv-import.mjs','npm install -D csv-locale-lab csv-parse papaparse',
'An importer can split every row correctly and still corrupt names. Test the raw bytes before opening the file in a spreadsheet.',
'Start with the <a download href="../../fixtures/csv/cp949-extension.csv">CP949 extension file</a>. The second row must contain 똠 and 한글, separated by a semicolon. Compare with <a href="../../fixtures/csv/cp949-extension.json">the expected cells</a>. Then try <a download href="../../fixtures/csv/cp932-basic.csv">Japanese CP932</a> and look for さくら and 東京.',
'Both parsers should pass 15 fixtures. Replace one parser with your importer and keep the assertions. This test supplies the encoding explicitly. It does not detect encodings.'),
('ime-enter','IME','Stop Enter from sending chat during IME composition','ime-atlas','enter.mjs','npm install -D ime-atlas',
'When someone confirms a Japanese, Korean or Chinese candidate, Enter can also trigger the chat shortcut. Test confirmation and ordinary submission separately.',
'In the <a href="../../ime/">recorder</a>, choose Japanese and Commit. Confirm the requested phrase with Enter and export JSON. Run <code>npx ime-atlas outcome recording.json</code> with your filename. Check where keydown falls relative to compositionend. The recorder shows event order, not whether your app sent a message.',
'Pass an exported commit recording as a second argument with <code>node enter.mjs recording.json</code> to count confirmation events. The synthetic check expects zero sends during conversion and one afterward. Attach the returned handlers to compositionstart, compositionend and keydown on your textarea. Check a real keyboard too. Event order varies and the legacy 229 guard is a fallback.'),
('emoji-backspace','Unicode','Test emoji backspace with Intl.Segmenter','grapheme-edit-cases','backspace.mjs','npm install -D grapheme-edit-cases',
'Deleting a single code point can leave part of an emoji behind. Test both the visible text and the cursor after deletion.',
'Try 👩🏽‍💻 before an exclamation mark. For a grapheme-based editor a single backspace just before the mark should remove the entire emoji. A JavaScript string offset counts UTF-16 units, while a byte-based editor may report UTF-8 offsets.',
'All 13 grapheme backspace cases should pass. Replace backspace with your editor adapter. Use the codepoint profile instead if that is your intended deletion policy.'),
('streaming-markdown','Markdown','Test streaming Markdown against final HTML','streammark-check','markdown.mjs','npm install -D streammark-check marked',
'A stream can finish with broken links even when every individual update looks reasonable. Split a link just before its closing parenthesis.',
'Run the same source through two paths. The first renders each chunk independently and joins the HTML. The second keeps the Markdown source and renders the accumulated text. Only the final output is compared.',
'The first comparison should differ and the buffered one should match. Replace the first adapter with your renderer and assert equality for your regression test. This example does not measure intermediate flicker.'),
('sse-chunks','Python','Test SSE chunk boundaries with HTTPX','sse-splitcheck','sse.py',"python -m pip install 'sse-splitcheck[examples]'",
'An HTTP read can end halfway through a UTF-8 character or between CR and LF. A parser should emit the same events regardless of those cuts.',
'Use a mock transport and a fixed Korean message with an emoji. Test each single byte split and then one-byte delivery against the whole response. No API key or network request is needed after installation.',
'Expect all tested partitions to match. Replace parse_sse with your own async parser. Also test expected event values separately because a consistently wrong parser can still pass this comparison.'),
('korean-search','Dart','Korean initial search and particles in Dart','kohangul','search.dart','dart pub add kohangul',
'Let a Flutter user find 삼국지 by typing ㅅㄱ. Then choose the correct Korean particle when you announce the search result.',
'Run this in a Dart project. Store the example as search.dart at the project root. The filter checks consonant initials. The result sentence uses 이/가 and the destination example exercises the ㄹ exception for 으로/로.',
'Expect 삼국지가 검색되었습니다. and 서울로 이동합니다. In Flutter, run the filter from the search field change handler and display the result count or label in your widget.')]
def put(path,s): path.write_text(s.strip()+'\n')
def insert(path,block,target):
    s=re.sub(r'<!--recipes-->.*?<!--end-recipes-->','',path.read_text(),flags=re.S)
    put(path,s.replace(target,'<!--recipes-->'+block+'<!--end-recipes-->'+target,1))
def links(prefix,selected):
    return '<section class="recipes" id="guides"><h2>Integration guides</h2><div>'+''.join(f'<a href="{prefix}{slug}/"><small>{label}</small>{title} →</a>' for slug,label,title,*_ in selected)+'</div></section>'
insert(home,links('guides/',items),'<section class="note">')
for sub,group in [('csv',items[:1]),('ime',items[1:3])]:
    insert(root/sub/'index.html',links('../guides/',group),'<section class="note">')
header=home.read_text().split('<body>')[1].split('<main')[0].replace('href="./','href="../../').replace(' aria-current="page"','')
footer=home.read_text().split('</main>')[-1].replace('src="./js/', 'src="../../js/')
for slug,label,title,name,file,install,lead,intro,expected in items:
    dest=root/'guides'/slug
    dest.mkdir(exist_ok=True)
    reg=('https://pub.dev/packages/' if name=='kohangul' else 'https://pypi.org/project/' if name=='sse-splitcheck' else 'https://www.npmjs.com/package/')+name
    run=('dart run ' if file.endswith('dart') else 'python ' if file.endswith('py') else 'node ')+file
    src=h((root/'guides'/file).read_text().strip())
    url=base+'guides/'+slug+'/'
    put(dest/'index.html',f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} · Dev Input Lab</title><meta name="description" content="{h(lead)}">
<link rel="canonical" href="{url}"><meta property="og:url" content="{url}"><meta property="og:title" content="{title}">
<link rel="icon" href="../../assets/mark.svg"><link rel="stylesheet" href="../../css/site.css"></head>
<body>{header}<main id="main" class="wrap recipe">
<a href="../../#guides" class="tag">← ALL GUIDES</a>
<h1>{title}</h1><p class="lead">{lead}</p><p>{intro}</p>
<section class="install"><div><span class="tag">01 / INSTALL</span><div class="command"><code>{h(install)}</code>
<button class="copy" data-copy="{h(install)}">Copy</button><span class="copy-status" role="status"></span></div></div></section>
<div class="step"><h2>Run the check</h2><a download href="../{file}">Download {file} ↓</a></div>
<p>Save the file in your project and run <code>{run}</code>.</p>
<pre><code>{src}</code></pre>
<h2>What to expect</h2><p>{expected}</p>
<p class="resources"><a href="{reg}">{name} ↗</a> · <a href="https://github.com/idiotlabs/{name}">GitHub ↗</a></p>
{links('../',[i for i in items if i[0]!=slug])}</main><script type="module" src="../../js/copy.js"></script>{footer}""")
paths=['','csv/','ime/']+['guides/'+i[0]+'/' for i in items]
put(root/'sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join('  <url><loc>'+base+p+'</loc></url>\n' for p in paths)+'</urlset>')
