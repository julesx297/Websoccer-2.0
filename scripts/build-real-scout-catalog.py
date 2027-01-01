"""Build the small factual scouting catalogue from the published CC0 player CSV.
Usage: python scripts/build-real-scout-catalog.py players.csv 2027-01-01
Do not scrape Transfermarkt or use photos; the snapshot is not a live feed.
"""
import csv, datetime, json, pathlib, re, sys, unicodedata
root=pathlib.Path(__file__).resolve().parents[1]
src=pathlib.Path(sys.argv[1])
today=datetime.date.fromisoformat(sys.argv[2])
def norm(s): return re.sub('[^a-z0-9]','',unicodedata.normalize('NFKD',s.lower()).encode('ascii','ignore').decode())
birth=list(csv.DictReader((root/'data/player-birthdates-2026-12-31.csv').open()))
ids={r['transfermarkt_spieler_id'] for r in birth if r['transfermarkt_spieler_id']}
ids|={r['transfermarkt_spieler_id'] for r in csv.DictReader((root/'data/market-values-2026-12-31.csv').open())}
real=json.loads(re.search(r'^const REAL=(\[.*?\]);',(root/'js/core.js').read_text(),re.M).group(1))
names={norm(r[0]) for r in real}
# Conservative overlap exclusion for aliases: known DOB and a matching full/family-name token.
bybirth={}
for r in birth:
 bybirth.setdefault(r['geburtsdatum'],set()).update(norm(x) for x in r['spieler'].split() if len(norm(x))>=4)
roles={'Goalkeeper':'GK','Centre-Back':'IV','Right-Back':'RV','Left-Back':'LV','Defensive Midfield':'DM','Central Midfield':'ZM','Attacking Midfield':'OM','Left Midfield':'LM','Right Midfield':'RM','Left Winger':'LA','Right Winger':'RA','Centre-Forward':'MS','Second Striker':'HS'}
players={}
for r in csv.DictReader(src.open(encoding='utf-8-sig')):
 try:
  bd=datetime.date.fromisoformat(r['date_of_birth'][:10])
  age=today.year-bd.year-((today.month,today.day)<(bd.month,bd.day));v=int(float(r['market_value_in_eur']))
  role=roles.get(r['sub_position']);pid=r['player_id'];name=r['name'].strip()
  if not (16<=age<=22 and 100000<=v<=5000000 and int(r['last_season'])>=2025 and pid.isdigit() and pid not in ids and norm(name) not in names and role):continue
  if set(norm(x) for x in name.split() if len(norm(x))>=4)&bybirth.get(bd.isoformat(),set()):continue
  players[int(pid)]=[int(pid),name,bd.isoformat(),role,v,r['current_club_name'].strip()]
 except (ValueError,TypeError):pass
rows=[players[k] for k in sorted(players)]
header="/* Factual player subset: dcaribou transfermarkt-datasets / Kaggle player-scores, CC0 metadata, snapshot 2026-07-06 (market values through 2026-06-12). Name, DOB, primary role, reference market value and reference club only. No photographs. Not a live Transfermarkt interface. */\n"
(root/'js/scout-catalog.js').write_text(header+'const SCOUT_CATALOG_DATE="2026-07-06";\nconst SCOUT_REAL_CATALOG='+json.dumps(rows,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
print('Eligible unique scouting players:',len(rows))
