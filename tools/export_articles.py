#!/usr/bin/env python3
"""Снимок раздела «Статьи» с локального WordPress (:8801) в статический макет.

Запуск из корня макета:  python3 tools/export_articles.py
Результат: stati/index.html, stati/<slug>/index.html, stati/img/*,
плюс wp-style.css / wp-common.js / wp-catalog.js (копии ассетов темы).
"""
import os, re, shutil, urllib.request

BASE = 'http://localhost:8801'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
THEME = os.path.expanduser('~/Claude/zenplast-wp/wp-content/themes/zenplast/assets')
OUT = os.path.join(ROOT, 'stati')
IMG = os.path.join(OUT, 'img')


def get(url):
    with urllib.request.urlopen(url, timeout=30) as r:
        return r.read()


def page_links(html):
    return sorted(set(re.findall(BASE + r'/stati/([a-z0-9-]+)/"', html)) - {'feed'})


def rewrite(html, depth):
    up = '../' * depth                     # путь от страницы до корня макета
    # JSON внутри <script> экранирует слэши — приводим к обычному виду
    html = html.replace('\\/', '/')
    html = re.sub(r'<script type="speculationrules">.*?</script>\n?', '', html, flags=re.S)
    # корневые ссылки вида /products/... -> полные, дальше их перепишут общие правила
    html = re.sub(r'(href|src)="/(?!/)', r'\1="' + BASE + '/', html)
    # служебные теги WP, которым нечего делать в статике
    html = re.sub(r'<link[^>]+(wp-json|oembed|/feed/|xmlrpc|EditURI|wlwmanifest|shortlink)[^>]*>\n?', '', html)
    html = re.sub(r'<meta name="generator"[^>]*>\n?', '', html)

    # ассеты темы -> копии в корне макета
    T = BASE + '/wp-content/themes/zenplast/assets/'
    html = re.sub(re.escape(T) + r'style\.css(\?[^"]*)?', up + 'wp-style.css', html)
    html = re.sub(re.escape(T) + r'common\.js(\?[^"]*)?', up + 'wp-common.js', html)
    html = re.sub(re.escape(T) + r'catalog\.js(\?[^"]*)?', up + 'wp-catalog.js', html)
    html = re.sub(re.escape(T) + r'([^"?\s]+)(\?[^"\s]*)?', lambda m: up + m.group(1), html)

    # загрузки WP -> stati/img
    def upl(m):
        name = m.group(1).split('/')[-1]
        dst = os.path.join(IMG, name)
        if not os.path.exists(dst):
            with open(dst, 'wb') as f:
                f.write(get(BASE + '/wp-content/uploads/' + m.group(1)))
        return up + 'stati/img/' + name
    html = re.sub(re.escape(BASE) + r'/wp-content/uploads/([^"\s,?]+)', upl, html)

    # страницы сайта -> страницы макета
    html = re.sub(re.escape(BASE) + r'/stati/([a-z0-9-]+)/', lambda m: up + 'stati/' + m.group(1) + '/', html)
    html = html.replace(BASE + '/stati/', up + 'stati/')
    html = re.sub(re.escape(BASE) + r'/products/([a-z0-9-]+)/', lambda m: up + 'product.html?p=' + m.group(1), html)
    html = re.sub(re.escape(BASE) + r'/product-categories/[a-z0-9-]+/', up + 'index.html#range', html)
    html = html.replace(BASE + '/products/', up + 'index.html#range')
    html = html.replace(BASE + '/proizvodstvo/', up + 'factory.html')
    html = html.replace(BASE + '/vakansii/', up + 'jobs.html')
    html = html.replace(BASE + '/politika-konfidencialnosti/', up + 'politika/')
    html = html.replace(BASE + '/#', up + 'index.html#')
    html = html.replace(T, up)                       # ZP_CFG.assets
    html = html.replace(BASE + '/wp-json/zp/v1/lead', '')  # в статике заявки не отправляются
    html = html.replace(BASE + '/"', up + 'index.html"')
    left = sorted(set(re.findall(r'localhost:8801[^"\s<]*', html)))
    if left:
        print('  ! осталось:', left)
    return html


def main():
    if os.path.isdir(OUT):
        shutil.rmtree(OUT)
    os.makedirs(IMG)
    for src, dst in [('style.css', 'wp-style.css'), ('common.js', 'wp-common.js'), ('catalog.js', 'wp-catalog.js')]:
        shutil.copy(os.path.join(THEME, src), os.path.join(ROOT, dst))

    idx = get(BASE + '/stati/').decode()
    slugs = page_links(idx)
    with open(os.path.join(OUT, 'index.html'), 'w') as f:
        f.write(rewrite(idx, 1))
    print('stati/index.html')
    for s in slugs:
        os.makedirs(os.path.join(OUT, s))
        html = get(f'{BASE}/stati/{s}/').decode()
        with open(os.path.join(OUT, s, 'index.html'), 'w') as f:
            f.write(rewrite(html, 2))
        print(f'stati/{s}/index.html')
    # политика конфиденциальности -> politika/index.html
    pol = os.path.join(ROOT, 'politika')
    os.makedirs(pol, exist_ok=True)
    with open(os.path.join(pol, 'index.html'), 'w') as f:
        f.write(rewrite(get(BASE + '/politika-konfidencialnosti/').decode(), 1))
    print('politika/index.html')


if __name__ == '__main__':
    main()
