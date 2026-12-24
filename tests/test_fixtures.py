import csv
import io
import json
from pathlib import Path
import unittest
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote

ROOT = Path(__file__).resolve().parents[1]
FIX = ROOT / 'fixtures' / 'csv'

class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        for key in ('href', 'src'):
            if key in attrs:
                self.links.append(attrs[key])

class FixtureTests(unittest.TestCase):
    def test_every_encoded_csv_matches_expected(self):
        manifest = json.loads((FIX / 'manifest.json').read_text())
        self.assertEqual(len(manifest), 15)
        self.assertEqual(len({f['id'] for f in manifest}), 15)
        codecs = {'utf-8-bom': 'utf-8-sig', 'utf-16le': 'utf-16', 'cp949': 'cp949',
                  'cp932': 'cp932', 'windows-1256': 'cp1256'}
        for f in manifest:
            with self.subTest(f=f['id']):
                text = (FIX / f['source']).read_bytes().decode(codecs[f['encoding']])
                rows = list(csv.reader(io.StringIO(text, newline=''), delimiter=f['delimiter']))
                self.assertEqual(rows, json.loads((FIX / f['expected']).read_text()))

    def test_static_links_resolve_under_subpath(self):
        for page in [ROOT / 'index.html', ROOT / 'ime/index.html', ROOT / 'csv/index.html', *(ROOT / 'guides').glob('*/index.html')]:
            parser = Links()
            parser.feed(page.read_text())
            for link in parser.links:
                if link.startswith('#') or urlsplit(link).scheme:
                    continue
                target = (page.parent / unquote(urlsplit(link).path)).resolve()
                with self.subTest(page=page, link=link):
                    self.assertTrue(target.is_relative_to(ROOT))
                    self.assertTrue(target.exists(), str(target))

if __name__ == '__main__':
    unittest.main()
