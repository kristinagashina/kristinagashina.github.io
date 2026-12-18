import json
from html import escape
from pathlib import Path

root = Path(__file__).parent
d = json.loads((root / 'content.json').read_text())
nav = dict(about='Обо мне', cases='Кейсы', lab='Лаборатория', life='За пределами работы', contact='Контакты')


def items(lines, tag='ul'):
    return f'<{tag}>' + ''.join(f'<li>{escape(x)}</li>' for x in lines) + f'</{tag}>'


def paragraphs(lines):
    return ''.join(items(x[2:].split('\n- ')) if x.startswith('- ') else f'<p>{escape(x)}</p>' for x in lines)


def page(filename, title, description, body):
    base = '' if filename == 'index.html' else 'index.html'
    links = ''.join(f'<a href="{base}#{key}">{label}</a>' for key,label in nav.items())
    (root / filename).write_text(f'''<!doctype html>
<html lang="ru" id="top" data-theme="clay" data-wide><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{escape(title)}</title>
<meta name="description" content="{escape(description)}">
<meta property="og:title" content="{escape(title)}">
<meta property="og:description" content="{escape(description)}">
<meta property="og:type" content="website">
<link rel="icon" type="image/jpeg" href="portrait.jpg">
<link rel="stylesheet" href="style.css"></head>
<body><header><div class="wrap bar">
<a class="brand" href="{base}#top">{escape(d['name'])}</a>
<button aria-expanded="false" aria-controls="menu">Меню</button>
<nav id="menu">{links}</nav><a class="write" href="#contact">Написать мне ↗</a></div></header>
<main>{body}</main>
<footer class="wrap">{escape(d['name'])}<a href="#top">Наверх ↑</a></footer>
<script src="menu.js"></script></body></html>''')


label,title,desc = map(escape,d['hero'])
stats = ''.join(f'<div><strong>{escape(n)}</strong><b>{escape(t)}</b>{escape(note)}</div>' for n,t,note in d['metrics'])
home = f'''<section class="hero wrap"><div><small>{label}</small>
<h1><span>{escape(d['name']).replace(' ', '</span> <span>', 1)}</span></h1>
<p class="intro">{title}</p><p>{desc}</p>
<div class="actions"><a href="#cases">Посмотреть кейсы ↓</a><a href="#contact">Связаться со мной</a></div></div>
<figure><svg class="mask" aria-hidden="true"><defs><clipPath id="portrait" clipPathUnits="objectBoundingBox">
<path d="M.08 .98 Q.01 .79 .12 .47 L0 .48 Q.04 .3 .31 .105 Q.47 -.012 .67 .016 C1 .012 1.03 .07 .96 .33 L.85 .79 Q.81 .98 .62 .99Z"/>
</clipPath></defs></svg><img src="portrait.jpg" width="1001" height="1280" fetchpriority="high" alt="Кристина Гашина в белом жакете"></figure>
<div class="stats">{stats}</div></section>
<section id="about" class="wrap"><small>Экспертиза</small>
<div class="split"><h2>Где создаю ценность.</h2><div>{paragraphs(d['about'])}</div></div><div class="skills">'''
icons = [
    'M4 42H44M9 35V26M19 35V18M29 35V12M39 35V4',
    'M4 10H44M4 24H44M4 38H44M12 4V16M35 18V30M19 32V44',
    'M9 44V36a15 15 0 0 1 30 0V44M31 14a7 7 0 1 1-14 0a7 7 0 1 1 14 0M3 7a7 7 0 0 1 0 14M45 7a7 7 0 0 0 0 14'
]
for i,x in enumerate(d['skills']):
    home += f'''<article><svg viewBox="0 0 48 48" aria-hidden="true"><path d="{icons[i]}"/></svg>
<small>{escape(x['label'])}</small><h3>{escape(x['title'])}</h3>
<p>{escape(x['text'])}</p><details><summary><span class="more">Подробнее</span><span class="less">Свернуть</span></summary>{items(x['items'])}</details></article>'''
home += f'''</div></section><section id="cases"><div class="wrap">
<div class="headline"><h2>{escape(d['casesHeading'])}</h2></div>'''
skills = sorted({skill for case in d['cases'] for skill in case['skills']})
home += '''<div class="skill-filter" hidden>
<div class="selector">
<button class="trigger" type="button" aria-expanded="false" aria-controls="skill-panel">
<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 7H8M12 7H21M3 17H13M17 17H21"/>
<circle cx="10" cy="7" r="2"/><circle cx="15" cy="17" r="2"/></svg><span>Все навыки</span></button>
<div id="skill-panel" hidden>
<div class="filter-label"><b id="skill-title">Фильтр по навыкам</b>
<button class="close-filter" type="button" aria-label="Закрыть фильтр">×</button></div>
<div class="options" role="group" aria-labelledby="skill-title">'''
home += ''.join(f'<label><input type="checkbox" data-skill="{escape(x)}">{escape(x)}</label>' for x in skills)
home += '''</div><div class="filter-label"><button class="reset" type="button" disabled>Сбросить</button>
<button class="done" type="button">Готово</button></div></div></div>
<span role="status"></span><div class="chips"></div></div>'''

symbols = [
    'M3 19V5M3 19H21M6 14L11 9L15 12L21 5M15 5H21V11',
    'M4 4H20V16H11L5 21V16H4Z M8 8H16M8 12H13',
    'M12 2L21 6V12Q21 18 12 22Q3 18 3 12V6Z M8 12L11 15L16 9',
    'M3 5H21V19H3Z M9 5V19M9 12H21',
    'M4 3H20V21H4Z M8 8H16M8 12H16M8 16H13',
    'M3 7H21L18 20H6Z M8 8Q8 -2 16 8'
]


def badge(skill):
    index = next((i for i,words in enumerate([
        ('эконом','аналит','монет','масштаб','инкрем','мотивац'),
        ('чат','диалог','cjm'), ('антифрод','контроль'), ('управл','стратег'),
        ('запуск',), ('чекаут','товар','коммер')
    ]) if any(w in skill.lower() for w in words)), 3)
    return f'<span class="badge"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="{symbols[index]}"/></svg>{escape(skill)}</span>'


grouped = {name: [] for name in d['companies']}
names = {name.casefold(): name for name in grouped}
fields = {'challenge':'Задача', 'contribution':'Мой вклад', 'outcomes':'Результаты', 'experiments':'Пилоты и эксперименты'}
for c in d['cases']:
    name = names[c['company'].casefold()]
    parts = []
    for key, label in fields.items():
        value = c['details'].get(key)
        if value:
            text = items(value) if isinstance(value, list) else paragraphs([value])
            parts.append(f'<div><h5>{label}</h5>{text}</div>')
    values = c['result'].split(' + ')
    labels = c['resultLabel'].split('; ')
    if c['id']=='ozon-support':
        values[0] = 'до '+values[0]
    results = ''.join(f'<span class="result"><b>{escape(value)}</b>{escape(note)}</span>'
                      for value,note in zip(values, labels, strict=True))
    key = escape(c['id'])
    grouped[name].append(f'''<details class="achievement" id="{key}">
<summary><span class="number">{len(grouped[name])+1:02}</span>
<span class="task">{escape(c['title'])}<span class="badges">{''.join(map(badge,c['skills']))}</span></span>
<span class="results">{results}</span><span class="disclose"><span class="more">Подробнее о кейсе</span><span class="less">Свернуть</span></span></summary>
<div class="story">{paragraphs(c['body'])}{''.join(parts)}
</div></details>''')
def switcher(label, entries):
    buttons = ''.join(f'<button type="button" aria-controls="{escape(key)}">{escape(title)}{note}</button>'
                      for key,title,note in entries)
    return f'<div class="tabs" aria-label="{label}" hidden>{buttons}</div>'


company_tabs = []
chapters = []
for i,(name, info) in enumerate(d['companies'].items()):
    key = f'company-{i}'
    logo = Path(info['logo'])
    mark = escape(name)
    if (root / logo).is_file():
        mark = f'<img src="{logo}" alt="{escape(name)}">'
    company_tabs.append((key,info.get('tab',name),''))
    chapters.append(f'''<article class="company" id="{key}">
<div class="identity"><div><small>{escape(info['period'])}</small>
<h3>{escape(info['product'])}</h3><p>{escape(info['scope'])}</p></div>
<div class="logo">{mark}</div></div>
<div class="initiatives">{''.join(grouped[name])}</div>
</article>''')
home += f'''<div class="switch">{switcher('Компании',company_tabs)}
<div>{''.join(chapters)}</div></div></div></section>
<section id="lab"><div class="wrap">
<div class="headline"><h2>Лаборатория</h2><div>{paragraphs(d['labIntro'])}</div></div>
<div class="switch">{switcher('AI-проекты',[(x['id'],x['tab'],'') for x in d['projects']])}<div>'''


def nodes(rows, label):
    buttons = ''.join(f'<button type="button" aria-pressed="false">{escape(title)}</button><p data-label="{escape(title)}">{escape(note)}</p>'
                      for title, note in rows)
    return f'<div class="nodes" role="group" aria-label="{label}">{buttons}</div>'


for x in d['projects']:
    home += f'''<article class="project" id="{escape(x['id'])}"><div class="diagram">'''
    home += nodes(x['nodes'],x['title'])
    home += '<div class="preview"><b></b><div class="explanation" aria-live="polite"></div></div></div>'
    if 'examples' in x:
        for i, example in enumerate(x['examples']):
            home += f'<div class="example"><small>Условный пример</small>'
            for heading, text in zip(('Вопрос','Что анализирует агент','Что выдаёт'),example,strict=True):
                home += f'<div><b>{heading}</b><p>{escape(text)}</p></div>'
            home += '</div>'
    home += f'''<small>{escape(x['status'])}</small><h3>{escape(x['title'])}</h3>'''
    if 'agents' in x:
        home += '<div class="agents">'
        for (title,status),body in zip(x['agents'],x['body'],strict=True):
            home += f'<div><small>{escape(status)}</small><h4>{escape(title)}</h4><p>{escape(body)}</p></div>'
        home += '</div>'
    else:
        home += paragraphs(x['body'])
    home += '</article>'
home += f'''</div></div></div></section>'''


def photo_card(photo):
    src = Path(photo['src'])
    thumb = src.with_name(src.stem+'-540.jpg')
    for path in (src,thumb):
        if not (root / path).is_file():
            raise FileNotFoundError(path)
    return f'''<figure class="{escape(photo['id'])}"><a href="{src}">
<img loading="lazy" src="{src}" srcset="{thumb} 540w, {src} {photo['width']}w"
sizes="(max-width:760px) 90vw, 40vw" width="{photo['width']}" height="{photo['height']}" alt="{escape(photo['alt'])}"></a>
<figcaption>{escape(photo['caption'])}</figcaption></figure>'''


community = d['community']
speaker = next(photo_card(x) for x in d['personalGallery'] if x['featured'])
gallery = ''.join(photo_card(x) for x in d['personalGallery'] if not x['featured'])
count = len(d['courses'])
form = 'профессиональных программ'
if not 11 <= count % 100 <= 14:
    if count % 10 == 1:
        form = 'профессиональная программа'
    elif count % 10 in (2, 3, 4):
        form = 'профессиональные программы'
opened = '' if d['presentation']['coursesCollapsedByDefault'] else ' open'
home += f'''<section id="life" class="wrap"><div class="education"><small>{escape(d['studyLabel'])}</small>
<h2>{escape(d['study'][0])}</h2>{paragraphs(d['study'][1:])}
<details{opened}><summary><span>Дополнительное образование<span class="course-count">{count} {form}</span></span></summary>{items(d['courses'])}</details></div>
<div class="community"><div><h3>{escape(community['title'])}</h3><p>{escape(community['text'])}</p></div>{speaker}</div>
<div class="personal"><h3>{escape(d['personalTitle'])}</h3><div>{paragraphs(d['personal'])}</div></div>
<div class="gallery">{gallery}</div>
<dialog class="viewer" aria-label="Просмотр фотографий">
<img alt=""><div><button aria-label="Предыдущая фотография">←</button>
<span aria-live="polite"></span><button aria-label="Следующая фотография">→</button>
<button aria-label="Закрыть" autofocus>×</button></div></dialog></section>
<section id="contact"><div class="wrap"><small>Контакты</small><h2>Давайте знакомиться.</h2>
<p>{escape(d['contact'])}</p><div class="actions">'''


def contact_link(url, name, icon):
    return f'''<a href="{escape(url)}" target="_blank" rel="noopener noreferrer">
<svg aria-hidden="true" viewBox="0 0 24 24">{icon}</svg>{name}<svg aria-hidden="true" class="arrow" viewBox="0 0 24 24">
<path d="M5 19L19 5M6 5H19V18" fill="none" stroke="currentColor" stroke-width="2"/></svg></a>'''


home += contact_link('https://t.me/'+d['telegram'], 'Telegram',
    '<path fill-rule="evenodd" d="M12 0a12 12 0 1 0 0 24A12 12 0 1 0 12 0M5 11.6l12.6-5.1q1.2-.4 1 .9l-2 10.1q-.2 1.1-1.3.5l-4.9-3.5q-.7-.5 0-1.1l5-4.5q.4-.5-.3-.1l-6.5 4.1q-.6.4-1.4.1L5 12.3q-.7-.3 0-.7"/>')
if d['linkedin']:
    home += contact_link(d['linkedin'], 'LinkedIn',
        '<path fill-rule="evenodd" d="M2 0H22Q24 0 24 2V22Q24 24 22 24H2Q0 24 0 22V2Q0 0 2 0M3.3 9H7V21H3.3ZM5.15 3a2.1 2.1 0 1 0 0 4.2A2.1 2.1 0 1 0 5.15 3M9 9H12.5V10.7C14 7.6 21 7.2 21 13.9V21H17.3V14.6C17.3 11 12.7 11 12.7 14.6V21H9Z"/>')
home += """<a href="Kristina_Gashina_CV.pdf" download type="application/pdf">
<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 3h9l5 5v13H5z M14 3v6h5 M9 13h6 M9 17h4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>Скачать резюме (PDF)
<svg aria-hidden="true" class="arrow" viewBox="0 0 24 24"><path d="M12 3v13m-6-6 6 6 6-6M4 20h16" fill="none" stroke="currentColor" stroke-width="2"/></svg></a>"""
page('index.html',d['name']+' — '+d['hero'][0],d['hero'][0]+' · '+d['hero'][1],home+'</div></div></section>')
