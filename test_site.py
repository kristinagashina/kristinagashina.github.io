from html.parser import HTMLParser
from pathlib import Path
import unittest


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.links = []
        self.ids = []
        self.text = path.read_text()
        self.feed(self.text)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if 'id' in attrs:
            self.ids.append(attrs['id'])
        for key in ('href', 'src'):
            if key in attrs:
                self.links.append(attrs[key])


root = Path(__file__).parent
pages = [root / 'index.html']


class SiteTest(unittest.TestCase):
    def test_pages(self):
        self.assertTrue((root / '.nojekyll').is_file())
        self.assertIn('<link rel="icon" type="image/jpeg" href="portrait.jpg">', pages[0].read_text())

    def test_links(self):
        for path in pages:
            for link in Page(path).links:
                if link.startswith('https://'):
                    continue
                file, _, anchor = link.partition('#')
                target = path.parent / file if file else path
                self.assertTrue(target.is_file(), link)
                if anchor:
                    self.assertEqual(Page(target).ids.count(anchor), 1, link)

    def test_resume_download(self):
        pdf = root / 'Kristina_Gashina_CV.pdf'
        self.assertTrue(pdf.read_bytes().startswith(b'%PDF-'))
        self.assertIn(f'href="{pdf.name}" download type="application/pdf"', pages[0].read_text())

    def test_contacts(self):
        for path in pages:
            links = Page(path).links
            self.assertIn('https://t.me/Garison4ik90', links)
            self.assertIn('https://www.linkedin.com/in/kristina-gashina/', links)

    def test_content(self):
        home = Page(root / 'index.html')
        self.assertEqual(home.text.count('13+'), 1)
        self.assertEqual(home.text.count('<section'), 6)
        self.assertEqual(home.text.count('class="project"'), 3)

    def test_company_groups(self):
        cards = Page(root / 'index.html').text.split('<article class="company" id=')[1:]
        self.assertEqual(len(cards), 4)
        for card, (name, count) in zip(cards, [('Т-Банк', 3), ('ЦУМ', 2), ('Ozon', 1), ('Билайн', 1)]):
            intro, results = card.split('</article>')[0].split('<div class="initiatives">')
            self.assertNotIn(f'<h3>{name}</h3>', intro)
            self.assertIn(f'alt="{name}"', intro)
            self.assertNotIn('<ellipse',intro)
            self.assertIn('<li>', results)
            self.assertNotIn('href="case-', results)
            self.assertEqual(results.count('<h5>Результаты</h5>'), count)
            self.assertEqual(results.count('<summary><span class="number">'), count)
            self.assertEqual(results.count('class="result"'), count + (name == 'Ozon'))

    def test_import(self):
        import json
        from html import escape
        data = json.loads((root / 'content.json').read_text())
        text = Page(root / 'index.html').text
        for case in data['cases']:
            for line in [case['title'], *case['resultLabel'].split('; '), *case['result'].split(' + '), *case['body']]:
                self.assertIn(escape(line), text)
            for value in case['details'].values():
                for line in value if isinstance(value, list) else [value]:
                    self.assertIn(escape(line), text)

    def test_gallery_and_tabs(self):
        for path in pages:
            page = Page(path)
            self.assertEqual(len(page.ids),len(set(page.ids)))
            self.assertEqual(page.text.count('aria-controls='),9)
            self.assertIn('skill-filter',page.text)
            for name in ('speaker','surf','street','hiking','snowboard'):
                self.assertIn(f'images/personal/{name}.jpg',page.links)
                self.assertTrue((path.parent / f'images/personal/{name}-540.jpg').is_file())
            self.assertNotIn('temples.jpg',page.text)
            import json
            from html import escape
            data = json.loads((root / 'content.json').read_text())
            self.assertIn(escape(data['community']['text']), page.text)
            for paragraph in data['personal']:
                self.assertIn(f'<p>{escape(paragraph)}</p>', page.text)

    def test_v4_content(self):
        import json
        data = json.loads((root / 'content.json').read_text())
        page = Page(root / 'index.html')
        for text in ['SENIOR / LEAD PRODUCT MANAGER', 'Дополнительное образование',
                     'Фильтр по навыкам', '>Telegram<', '>LinkedIn<']:
            self.assertIn(text, page.text)
        from html import escape
        self.assertNotIn('Предыдущее обучение', page.text)
        block = page.text.split('<div class="education">')[1].split('</div>')[0]
        self.assertIn('<details><summary>', block)
        self.assertIn(f">{len(data['courses'])} профессиональных программ<", block)
        self.assertIn(''.join(f'<li>{escape(c)}</li>' for c in data['courses']), block)
        for text in ['Условный пример' , 'Telegram @', 'Продукты, которые росли', 'Параллельно прохожу', '03 кейса']:
            self.assertNotIn(text, page.text)
        self.assertEqual(page.text.count('Подробнее о кейсе'),7)
        self.assertEqual(page.text.count(data['labIntro'][0]),1)
        self.assertEqual([x[0] for x in data['metrics']],['13+ лет','До 30','Топ-3','+58%'])
        for case in data['cases']:
            company = next(v for k,v in data['companies'].items() if k.lower()==case['company'].lower())
            self.assertTrue(2<=len(case['skills'])<=5)
            self.assertTrue(set(case['skills'])<=set(company['skills']))
            for skill in case['skills']:
                self.assertEqual(page.text.count(f'data-skill="{skill}"'),1)

    def test_local_logos(self):
        import xml.etree.ElementTree as ET
        for brand in ['tbank','tsum','ozon','beeline']:
            path = Path('assets/logos') / (brand+'.svg')
            svg = (root / path).read_bytes()
            self.assertEqual(Page(root/'index.html').links.count(str(path)),1)
            for el in ET.fromstring(svg).iter():
                self.assertNotIn(el.tag.split('}')[-1].lower(),['script','foreignobject'])
                for attr,value in el.attrib.items():
                    self.assertFalse(attr.lower().startswith('on'))
                    if attr.endswith('href'):
                        self.assertTrue(value.startswith('#'))
            self.assertNotRegex(svg.lower(),rb'javascript:|@import|url\([^#]')

    def test_publication_files(self):
        import json
        site = root
        data = json.loads((root / 'content.json').read_text())
        expected = {'Kristina_Gashina_CV.pdf','index.html','menu.js','style.css','portrait.jpg'}
        expected.update(c['logo'] for c in data['companies'].values())
        for photo in data['personalGallery']:
            expected.update([photo['src'],photo['src'].replace('.jpg','-540.jpg')])
        actual = {str(p.relative_to(site)) for p in site.rglob('*')
                  if p.is_file() and p.suffix in {'.html','.css','.js','.jpg','.svg','.pdf'}
                  and 'screenshots' not in p.parts}
        self.assertEqual(expected, actual)
