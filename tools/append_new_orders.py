"""
Append the new website orders (downloaded from the Google Sheet as CSV)
to the full DataCo dataset, so SQL / Tableau / the dashboard rebuild can use them.

Usage (from the website folder):
    python3 tools/append_new_orders.py new_orders.csv DataCoSupplyChainDataset.csv DataCo_with_new_orders.csv

- new_orders.csv  : Google Sheet > File > Download > Comma-separated values (.csv)
- the 2nd file    : the original Kaggle CSV (not changed)
- the 3rd file    : the output = original rows + new rows (same 53 columns)

Columns the website doesn't know (customer name, city, latitude, ...) are left blank.
Profit is ESTIMATED from each category's historical profit margin.
"""
import csv, sys
from collections import defaultdict

new_path, data_path, out_path = sys.argv[1:4]

with open(data_path, encoding='latin1', newline='') as f:
    reader = csv.DictReader(f)
    header = reader.fieldnames
    sales, profit, cat_ids, dep_ids = defaultdict(float), defaultdict(float), {}, {}
    seen = set()
    for r in reader:
        c = r['Category Name'].strip()
        sales[c] += float(r['Sales']); profit[c] += float(r['Order Profit Per Order'])
        cat_ids[c] = r['Category Id']; dep_ids[r['Department Name'].strip()] = r['Department Id']
        seen.add(r['Order Item Id'])
margin = {c: profit[c] / sales[c] for c in sales if sales[c]}
overall = sum(profit.values()) / sum(sales.values())

with open(new_path, encoding='utf-8-sig', newline='') as f:
    new_rows = [r for r in csv.DictReader(f) if r.get('Order Id')]

added = 0
with open(data_path, encoding='latin1', newline='') as src, open(out_path, 'w', encoding='latin1', newline='', errors='replace') as out:
    out.write(src.read())                      # copy the original file unchanged
    w = csv.DictWriter(out, fieldnames=header, extrasaction='ignore')
    for r in new_rows:
        if r['Order Item Id'] in seen:         # already appended before
            continue
        cat = r['Category Name'].strip()
        total = float(r['Order Item Total'] or 0)
        est = round(float(r['Sales'] or 0) * margin.get(cat, overall), 2)
        real = r.get('Days for shipping (real)', '')
        sched = r.get('Days for shipment (scheduled)', '')
        row = {k: '' for k in header}
        row.update({
            'Type': r['Type'], 'Days for shipping (real)': real, 'Days for shipment (scheduled)': sched,
            'Benefit per order': est, 'Sales per customer': total, 'Delivery Status': r['Delivery Status'],
            'Late_delivery_risk': (1 if real and sched and float(real) > float(sched) else 0),
            'Category Id': cat_ids.get(cat, ''), 'Category Name': cat,
            'Department Id': dep_ids.get(r['Department Name'], ''), 'Department Name': r['Department Name'],
            'Market': r['Market'], 'order date (DateOrders)': r['order date (DateOrders)'],
            'Order Id': r['Order Id'], 'Order Item Cardprod Id': r['Product Card Id'],
            'Order Item Discount': r['Order Item Discount'],
            'Order Item Discount Rate': round(float(r['Order Item Discount'] or 0) / float(r['Sales']), 4) if float(r['Sales'] or 0) else 0,
            'Order Item Id': r['Order Item Id'], 'Order Item Product Price': r['Product Price'],
            'Order Item Profit Ratio': round(margin.get(cat, overall), 4), 'Order Item Quantity': r['Order Item Quantity'],
            'Sales': r['Sales'], 'Order Item Total': total, 'Order Profit Per Order': est,
            'Order Status': r['Order Status'], 'Product Card Id': r['Product Card Id'],
            'Product Category Id': cat_ids.get(cat, ''), 'Product Name': r['Product Name'],
            'Product Price': r['Product Price'], 'Product Status': 0, 'Shipping Mode': r['Shipping Mode'],
        })
        w.writerow(row); added += 1
print(f'Added {added} new order item rows -> {out_path}')
