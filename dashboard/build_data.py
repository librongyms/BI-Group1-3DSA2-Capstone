import csv,json,datetime,pathlib,sys
out=pathlib.Path(__file__).resolve().parent
lists={k:[] for k in ['market','mode','status','category']};lookup={k:{} for k in lists}
def code(k,v):
 if v not in lookup[k]:lookup[k][v]=len(lists[k]);lists[k].append(v)
 return lookup[k][v]
num=lambda v:float(v) if v not in ('',None) else None  # website orders have no actual days until shipped
rows=[];orders=set();late=set();sales=profit=0
with open(sys.argv[1],encoding='latin1',newline='') as f:
 for r in csv.DictReader(f):
  d=datetime.datetime.strptime(r['order date (DateOrders)'],'%m/%d/%Y %H:%M').strftime('%Y-%m-%d')
  s=round(float(r['Sales'])*100);p=round(float(r['Order Profit Per Order'])*100)
  oid=int(r['Order Id']);orders.add(oid)
  if r['Delivery Status']=='Late delivery':late.add(oid)
  rows.append([oid,int(r['Order Item Id']),d,code('market',r['Market']),code('mode',r['Shipping Mode']),code('status',r['Delivery Status']),code('category',r['Category Name']),s,p,num(r['Days for shipping (real)']),num(r['Days for shipment (scheduled)']),num(r['Order Item Discount Rate']) or 0,r['Order Status'],r['Order Customer Id']]);sales+=s;profit+=p
payload={'lookup':lists,'rows':rows}
(out/'data.js').write_text('window.DATACO_DATA='+json.dumps(payload,separators=(',',':'))+';',encoding='utf-8')
stats={'items':len(rows),'orders':len(orders),'late_orders':len(late),'sales':sales/100,'profit':profit/100,'late_rate':len(late)/len(orders),'first_date':min(r[2] for r in rows),'last_date':max(r[2] for r in rows)}
print(json.dumps(stats,indent=2));(out/'validation.json').write_text(json.dumps(stats,indent=2))
