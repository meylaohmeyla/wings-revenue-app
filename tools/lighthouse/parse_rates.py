#!/usr/bin/env python3
"""Parse the Lighthouse 'Morning Rateshopping Report' xlsx. Use the `..._bookingdotcom_lowest_los1_2guests.xlsx` attachment (lowest rate, all hotels incl. Wings); the bar_ file also works (basis 'flex') into a tracker doc.
usage: parse_rates.py <xlsx> <report_date YYYY-MM-DD> <out.json>
Doc id to use in the tracker db collection `lh`: rs_<report_date>"""
import sys, json, openpyxl
x, rep, out = sys.argv[1:4]
wb = openpyxl.load_workbook(x, data_only=True)
num = lambda v: round(float(v), 2) if isinstance(v, (int, float)) else None
ov = {}
for r in wb['Overview'].iter_rows(min_row=6, values_only=True):
    if hasattr(r[2], 'strftime'):
        ov[r[2].strftime('%Y-%m-%d')] = r
rt = wb['Rates']
hdr = [c for c in next(rt.iter_rows(min_row=5, max_row=5, values_only=True))]
names = [h for h in hdr[5:13] if h]          # Wings + 7 compset hotels
rows = []
for r in rt.iter_rows(min_row=6, values_only=True):
    if not hasattr(r[2], 'strftime'): continue
    d = r[2].strftime('%Y-%m-%d'); o = ov.get(d)
    if not o: continue
    rk = o[9]
    rows.append([d, num(o[3]), num(o[4]), num(o[5]), num(o[7]), num(o[8]), rk if isinstance(rk, str) else None,
                 o[10], o[11], [num(v) for v in r[5:13]]])
# row = [date, own flex rate, median flex compset, median short-term-rental rate, market demand 0-1,
#        short-term-rental OTB occ, Booking.com ranking text, holidays, events, [rates of Wings + 7 compset hotels]]
title = str(wb['Overview']['D1'].value or '')
basis = 'lowest' if 'Lowest' in title else 'flex'
doc = {'rep': rep, 'kind': 'rs', 'basis': basis, 'hotels': names, 'rows': rows}
json.dump(doc, open(out, 'w'), separators=(',', ':'))
print(len(rows), 'days', names)
