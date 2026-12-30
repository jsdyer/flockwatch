"""Archive changing CFIA premises records, preserving the first capture of each version."""
from datetime import datetime, date, timezone
from hashlib import sha256
from html import unescape
import json
from pathlib import Path
import re
from time import sleep
from urllib.request import Request, urlopen

ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'web/data'
URL='https://inspection.canada.ca/en/animal-health/terrestrial-animals/diseases/reportable/avian-influenza/latest-bird-flu-situation/investigations-and-orders'


def text(s):
    return ' '.join(unescape(re.sub('<[^>]+>', ' ', s)).split())


def validate_zone_order(zone,order):
    # CFIA publishes both fields as pending before assigning an order.
    # Do not infer a zone, an active order or a release from this pair.
    if (zone,order)==('To be determined','To be determined'):
        return
    if not re.fullmatch(r'(?:N/A|PCZ[- ](?:FV)?\d+[A-Z]?)',zone) or not re.fullmatch(r'(?:N/A|Active|Released|Revoked)(?: PCZ[- ][\w-]+ Revoked)?',order):
        raise ValueError('Unknown zone/status '+zone+' '+order)


def parse(s):
    modified=re.search(r'<meta name="dcterms.modified"[^>]*content="([0-9-]+)"',s)
    if not modified:
        raise ValueError('Source edition unavailable')
    issued=date.fromisoformat(modified[1]).isoformat()
    table=s.split('id="dataset-filter"',1)[1].split('</table>',1)[0]
    rows={}
    for row in re.findall(r'<tr\b[^>]*>(.*?)</tr>',table,re.S):
        if '<td' not in row:
            continue
        cells=re.findall(r'<t[dh]\b[^>]*>(.*?)</t[dh]>',row,re.S)
        if len(cells)!=7:
            raise ValueError('Changed column count')
        # CFIA's hidden table sort key sometimes differs from the printed date.
        dt=datetime.strptime(text(cells[0]),'%B %d, %Y').date().isoformat()
        place,location=re.split('<br[^>]*>',cells[1],maxsplit=1)
        public_id=text(re.sub(r'<(sup|span)\b[^>]*>.*?</\1>','',place,flags=re.S)).strip('* ')
        code=re.fullmatch(r'([A-Z]{2}-IP)\s*(\d+)',public_id)
        if not code:
            raise ValueError('Unexpected premises key '+public_id)
        key=code[1]+str(int(code[2]))
        if key in rows or not text(location) or dt>issued:
            raise ValueError('Duplicate or invalid entry '+public_id)
        province,kind,woah,zone,order=map(text,cells[2:])
        validate_zone_order(zone,order)
        q='Released' if '*' in cells[1] else 'Under quarantine' if 'quarantine' in place else 'Unspecified'
        if not all([province,kind,woah]):
            raise ValueError('Missing classification')
        rows[key]=dict(id=public_id,date=dt,province=province,place=text(re.sub(r'<sup[^>]*>.*?</sup>','',location,flags=re.S)),type=kind.lower(),
                       classification=woah.lower(),zone=zone,status=order,quarantine=q)
    if len(rows)<700 or table.count('<td')!=len(rows)*6:
        raise ValueError('Incomplete premises table')
    return issued,rows


def record(archive,issued,rows,stamp,digest):
    if archive['editions'] and archive['editions'][-1]['modified']>issued:
        raise ValueError('CFIA edition moved backwards')
    if set(archive['records'])-set(rows):
        raise ValueError('Missing previous premises IDs. Review possible withdrawals first.')
    changes=0
    for key,row in sorted(rows.items()):
        versions=archive['records'].setdefault(key,[])
        if not versions or any(versions[-1].get(k)!=v for k,v in row.items()):
            versions.append(dict(row,captured=stamp))
            changes+=1
    if changes or not archive['editions'] or archive['editions'][-1]['modified']!=issued:
        archive['editions'].append(dict(captured=stamp,modified=issued,rows=len(rows),changed=changes,sha256=digest))
    return changes


def save(path,value):
    tmp=path.with_suffix('.tmp')
    tmp.write_text(json.dumps(value,ensure_ascii=False,separators=(',',':'))+'\n')
    tmp.replace(path)


def refresh():
    for i in range(3):
        try:
            with urlopen(Request(URL,headers={'User-Agent':'CoolCode Flock Watch (+https://coolcode.ca/flockwatch/)'}),timeout=60) as response:
                raw=response.read()
            break
        except OSError:
            if i==2:
                raise
            sleep(4*(i+1))
    issued,rows=parse(raw.decode('utf-8-sig'))
    stamp=datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    DATA.mkdir(exist_ok=True)
    path=DATA/'archive.json'
    archive=json.loads(path.read_text()) if path.exists() else dict(source=URL,editions=[],records={})
    digest=sha256(raw).hexdigest()
    changed=record(archive,issued,rows,stamp,digest)
    save(path,archive)
    status=dict(checked_at=stamp,modified=issued,latest_detection=max(row['date'] for row in rows.values()),
                rows=len(rows),changed=changed,sha256=digest)
    save(DATA/'status.json',status)
    print(status)


if __name__=='__main__':
    refresh()
