from pathlib import Path
import requests,datetime as dt, concurrent.futures as cf,json,time
ROOT=Path(__file__).parent
CACHE=ROOT/'raw'
CACHE.mkdir(exist_ok=True)
BASE='https://www.bi.go.id/hargapangan/WebSite/TabelHarga/'
TODAY=dt.date.today()
codes=[16,3,11,12,10,7,8,17,21]
def fetch(item):
 c,y=item
 end=min(TODAY,dt.date(y,12,31))
 f=CACHE/f'{c}-{y}-{end}.json'
 if f.exists():return
 for retry in range(3):
  try:
   time.sleep(4)
   r=requests.get(BASE+'GetGridDataKomoditas',params=dict(price_type_id=1,comcat_id='com_'+str(c),showKota='false',showPasar='false',tipe_laporan=1,start_date=f'{y}-01-01',end_date=str(end)),timeout=110)
   rows=r.json()['data']
   assert len(rows)>20 and len(rows[0])>3,(len(rows),len(rows[0]))
   f.write_bytes(r.content);print(f.name,len(rows),len(rows[0]),flush=True);return
  except Exception as e:print(str(e)[:90],c,y,flush=True);time.sleep(25)
 raise ValueError(item)
if __name__=='__main__':
 with cf.ThreadPoolExecutor(1) as pool:list(pool.map(fetch,[(c,y) for y in range(TODAY.year,TODAY.year-2,-1) for c in codes]))
