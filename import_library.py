"""将两个汇总文档按居中的题目拆分，仅写入 instance，保留 Word 的顺序。"""
import re
import sys
from zipfile import ZipFile
from xml.etree import ElementTree as ET
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent
W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
R = '{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id'


def blocks(file):
    with ZipFile(file) as doc:
        root = ET.fromstring(doc.read('word/document.xml'))
        rels = {x.get('Id'): x.get('Target') for x in ET.fromstring(doc.read('word/_rels/document.xml.rels'))}
    for el in root.find(W+'body'):
        def content(node):
            return ''.join(t.text or '' for t in node.iter(W+'t')).strip()
        if el.tag == W+'tbl':
            rows = [[' '.join(content(p) for p in c.findall(W+'p')).replace('|','&#124;')
                     for c in r.findall(W+'tc')] for r in el.findall(W+'tr')]
            rows.insert(1, ['---']*len(rows[0]))
            yield False, '\n'.join('| '+' | '.join(r)+' |' for r in rows)
            continue
        if el.tag != W+'p' or not content(el):
            continue
        line = content(el)
        def prop(key):
            p = el.find(W+'pPr/'+W+key)
            return p.get(W+'val') if p is not None else ''
        title = prop('jc') == 'center' and '讨论提要与成稿取舍' not in line
        link = el.find(W+'hyperlink')
        url = rels.get(link.get(R)) if link is not None else None
        field = ''.join(x.text or '' for x in el.iter(W+'instrText'))
        found = re.search(r'HYPERLINK\s+"?([^\s"]+)', field)
        if found:
            url = found[1]
        if url and urlparse(url).scheme in ('https','http'):
            line = f'[{line}]({url})'
        elif title:
            line = '# '+line
        elif re.match(r'^(?:[一二三四五六七八九十]+　|参考文献$)',line):
            line='## '+line
        elif '讨论提要与成稿取舍' in line:
            line='## '+line
        elif prop('outlineLvl') in ('1','2','3'):
            line = '#' * (int(prop('outlineLvl') or 1)+1) + ' '+line
        elif line.startswith('•'):
            line = '- '+line[1:].strip()
        elif any(r.find(W+'rPr/'+W+'b') is not None and r.find(W+'rPr/'+W+'b').get(W+'val')!='0' for r in el.findall(W+'r')):
            for r in el.findall(W+'r'):
                b = r.find(W+'rPr/'+W+'b')
                t = content(r)
                if b is not None and b.get(W+'val')!='0' and t:
                    line = line.replace(t,'**'+t+'**',1)
        yield title,line


def convert(source, destination):
    output = {}
    for kind,filename in [('素材库','头脑风暴'), ('观点库','AI论点')]:
        topics = []
        for start,block in blocks(source/(filename+'.docx')):
            if start:
                topics.append([])
            topics[-1].append(block)
        output[kind] = topics
    if not output['素材库'] or len(output['素材库']) != len(output['观点库']):
        raise ValueError('两份文档的主题数不一致，请核对居中标题')
    for kind,topics in output.items():
        folder = destination/kind
        folder.mkdir(parents=True,exist_ok=True)
        for i,parts in enumerate(topics,1):
            path = folder/f'{i:02}.md'
            path.write_text('\n\n'.join(parts)+'\n',encoding='utf-8')
            print(kind,path.name,parts[0],len(parts))


if __name__=='__main__':
    convert(Path(sys.argv[1]), ROOT/'instance'/'小看001')
