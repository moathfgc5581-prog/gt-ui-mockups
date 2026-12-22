#!/usr/bin/env python3
"""
build-snapshot.py — يبني snapshot.json من استعلامات CRM حية.
كل رقم هنا مأخوذ من crm_get_event_financial_summary / crm_get_business_summary / crm_list_expenses
ولا رقم مخترع. أسماء العملاء تُستبدل بأسماء وهمية للعرض.
"""
import json, sys
from datetime import datetime, timezone, timedelta

DUBAI = timezone(timedelta(hours=4))

# ── الأعراس الحية: من crm_get_event_financial_summary (استعلام 22/12/2026 04:19-04:22)
# كل صف: (eventId, اسم وهمي, تاريخ, مدينة, مكان, عدد, revenue, collected, totalCosts, eventLinkedCosts)
EVENTS = [
    ("af93f8d4-3ee1-428e-8d6e-86442cde865e", "حميد المري",       "2026-12-26", "دبي",     "مزرعة في دبي",              150, 30000.00, 12000.00, 0.00,    0.00),
    ("031e69d6-545e-4654-b780-085a90ee0266", "يزن أبو عيد",      "2026-12-26", "دبي",     "H Hotel",                   250, 33862.50, 13545.00, 1365.00, 1365.00),
    ("25f4ea4b-5021-4cf0-a9de-dd5ccce3388f", "زكريا بسماجي",     "2026-12-26", "أبوظبي",  "روزانا الريم",              100, 8000.00,  2400.00,  1000.00, 1000.00),
    ("137ef6f2-b5c5-41dd-a2d4-504794651654", "محمد عبد الكريم أهلي", "2026-12-29", "دبي", "Hideaway Oasis",            70,  27000.00, 13500.00, 0.00,    0.00),
    ("2107b9e0-2cc2-4720-8b03-c69234aa2aa3", "أحمد رامي العمري",  "2027-01-01", "أبوظبي",  "دانة العين",                250, 50000.00, 20000.00, 0.00,    0.00),
    ("3e1a3c0a-59cd-4c31-9ac6-050a8022c6fc", "خليفة الشحي",      "2027-01-08", "أبوظبي",  "استراحة الربدان",           80,  24000.00, 9600.00,  0.00,    0.00),
    ("49b05fd4-1119-4962-9da6-d883d6898fce", "أكبر خان",         "2027-01-08", "أبوظبي",  "فيرمونت باب البحر",         200, 27000.00, 10800.00, 0.00,    0.00),
    ("5697907a-00e6-4ee5-bea0-5793bea4d881", "منصور الغافري",    "2027-01-09", "أبوظبي",  "ماريوت الفرسان",            100, 25000.00, 10000.00, 0.00,    0.00),
    ("6f3b3d12-3d94-4f11-86cc-a17029635a7e", "عادل الحمادي",     "2027-03-11", "الشارقة", "نادي سيدات الشارقة",        150, 30000.00, 5000.00,  0.00,    0.00),
    ("c73ebd8f-fca5-42dd-a221-b2487f9e6d54", "أحمد البدواوي",    "2026-12-12", "دبي",     "بيت في دبي",                100, 20250.00, 19300.00, 6837.47, 6965.39),
]

# ── المصاريف: من crm_list_expenses (استعلام 22/12/2026 04:22) — أول 50 صف
EXPENSES = [
    ("04cdb1de", "2026-12-21", 520.98,  "lighting_equipment",              "capital",      None,         "AliExpress — أغطية إضاءة"),
    ("44481bd8", "2026-12-20", 199.00,  "electric_candles",                "capital",      None,         "نون — شمع LED"),
    ("d866e113", "2026-12-20", 199.00,  "electric_candles",                "capital",      None,         "نون — شمع LED"),
    ("7e70f71d", "2026-12-20", 199.00,  "electric_candles",                "capital",      None,         "نون — شمع LED"),
    ("30a5b90b", "2026-12-20", 199.00,  "electric_candles",                "capital",      None,         "نون — شمع LED"),
    ("5ee11fe1", "2026-12-19", 1611.75, "fresh_flowers",                   "event_linked", "شيرين ومصطفى", "ورد طبيعي"),
    ("4165c667", "2026-12-19", 445.00,  "fresh_flowers",                   "event_linked", "سيف السويدي",  "ورد بدون فاتورة"),
    ("db2a97b2", "2026-12-19", 60.00,   "staff_food",                      "event_linked", "سيف السويدي",  "فطور الطاقم"),
    ("7c26a46e", "2026-12-19", 125.00,  "staff_food",                      "event_linked", "سيف السويدي",  "غداء الطاقم"),
    ("1d5bb8db", "2026-12-19", 148.20,  "staff_food",                      "event_linked", "شيرين ومصطفى", "غداء الطاقم"),
    ("5350b050", "2026-12-19", 600.00,  "kosha",                           "capital",      None,         "تصنيع كوشة CNC"),
    ("2da87ed7", "2026-12-19", 300.00,  "vehicle_fuel_diesel",             "overhead",     None,         "ديزل ADNOC"),
    ("d525f884", "2026-12-18", 800.00,  "coordinator",                     "event_linked", "أنس بحنيني",   "منسّق"),
    ("1fa4f299", "2026-12-18", 225.00,  "staff_food",                      "event_linked", "أنس بحنيني",   "أكل الطاقم"),
    ("37ae754b", "2026-12-18", 300.00,  "vehicle_fuel_diesel",             "overhead",     None,         "ديزل ENOC"),
    ("332ace01", "2026-12-18", 300.00,  "vehicle_fuel_diesel",             "overhead",     None,         "ديزل إمارات"),
    ("938a1446", "2026-12-17", 129.15,  "workshop_consumables_small_tools","overhead",     None,         "حكيمي — مستهلكات"),
    ("e0407a03", "2026-12-17", 6.30,    "workshop_consumables_small_tools","overhead",     None,         "حكيمي — مستهلكات"),
    ("696b0c02", "2026-12-17", 21.00,   "workshop_consumables_small_tools","overhead",     None,         "حكيمي — مستهلكات"),
    ("c106a2b2", "2026-12-17", 2500.00, "hospitality_guest_services",      "event_linked", "أنس بحنيني",   "ضيافة بدون فاتورة"),
    ("0b021243", "2026-12-17", 60.90,   "workshop_consumables_small_tools","overhead",     None,         "قطعة غيار"),
    ("f0e3c460", "2026-12-17", 1737.75, "inventory_artificial_flowers",    "capital",      None,         "ورد صناعي — مخزون"),
    ("953df00d", "2026-12-17", 525.00,  "event_materials_consumables",     "event_linked", "أنس بحنيني",   "سجاد Bravol 1/3"),
    ("8beed08b", "2026-12-17", 525.00,  "event_materials_consumables",     "event_linked", "سيف السويدي",  "سجاد Bravol 2/3"),
    ("a81ee325", "2026-12-17", 525.00,  "event_consumables_other",         "other",        None,         "سجاد Bravol 3/3"),
    ("e39e2924", "2026-12-17", 1200.00, "workshop_consumables_small_tools","overhead",     None,         "مشتريات حسن"),
    ("08eb04fe", "2026-12-17", 120.00,  "mirror_plates",                   "capital",      None,         "مرآة ذهبية H263324"),
    ("30a3bc40", "2026-12-17", 220.00,  "mirror_plates",                   "capital",      None,         "مرآة فضية H263327"),
    ("8c884738", "2026-12-16", 1317.75, "reusable_decor",                  "capital",      None,         "ستاندات وصناديق"),
    ("5f060833", "2026-12-16", 37.91,   "workshop_consumables_small_tools","overhead",     None,         "مسامير"),
    ("d9f07ce1", "2026-12-16", 41.02,   "software_subscriptions",          "overhead",     None,         "اشتراك برنامج"),
    ("48027b47", "2026-12-15", 4500.00, "outsource_kosha",                 "event_linked", "كلبا 2025",    "كوشة خارجية"),
    ("ba7dd505", "2026-12-15", 2310.00, "mdf",                             "other",        None,         "42 لوح MDF"),
    ("8640418e", "2026-12-15", 1500.00, "plywood",                         "other",        None,         "10 ألواح خشب"),
    ("3fd58af5", "2026-12-15", 1400.00, "wood",                            "other",        None,         "70 عارضة خشب"),
    ("48397801", "2026-12-15", 2.00,    "bank_transaction_fees",           "overhead",     None,         "عمولة سحب"),
    ("1a17af3b", "2026-12-15", 126.92,  "software_subscriptions",          "overhead",     None,         "OpenRouter"),
    ("e918a8af", "2026-12-15", 86.00,   "staff_food_welfare",              "overhead",     None,         "أكل الطاقم"),
    ("218b6810", "2026-12-15", 73.45,   "software_subscriptions",          "overhead",     None,         "اشتراك"),
    ("ead98449", "2026-12-15", 5000.00, "external_pickup",                 "event_linked", None,         "إسماعيل بيك أب"),
    ("e5440731", "2026-12-14", 126.92,  "software_subscriptions",          "overhead",     None,         "OpenRouter"),
    ("71219a45", "2026-12-14", 110.00,  "reusable_decor",                  "capital",      None,         "ستاندات x2"),
    ("46dd003c", "2026-12-13", 1700.00, "dj",                              "event_linked", "ماريوت 11/12", "DJ أنور"),
    ("37f625e9", "2026-12-13", 27.67,   "staff_food",                      "event_linked", "أحمد البدواوي","أكل طاقم 1/3"),
    ("6a7f7c48", "2026-12-13", 27.67,   "staff_food",                      "event_linked", None,         "أكل طاقم 1/3"),
    ("93b444de", "2026-12-13", 27.66,   "staff_food",                      "event_linked", None,         "أكل طاقم 1/3"),
    ("f10bbec5", "2026-12-13", 500.00,  "overhead_salary_advances",        "other",        None,         "سلفة مرتضى"),
    ("4ac06757", "2026-12-13", 410.33,  "software_subscriptions",          "overhead",     None,         "Claude Ultra"),
]

CATEGORY_AR = {
    "lighting_equipment": "إضاءة",
    "electric_candles": "شمع كهربائي",
    "fresh_flowers": "ورد طبيعي",
    "staff_food": "أكل الطاقم",
    "staff_food_welfare": "أكل الطاقم",
    "kosha": "كوشة",
    "outsource_kosha": "كوشة خارجية",
    "vehicle_fuel_diesel": "ديزل",
    "coordinator": "منسّق",
    "workshop_consumables_small_tools": "مستهلكات ورشة",
    "hospitality_guest_services": "ضيافة",
    "inventory_artificial_flowers": "ورد صناعي",
    "event_materials_consumables": "مواد فعالية",
    "event_consumables_other": "مواد فعالية",
    "mirror_plates": "مرايا",
    "reusable_decor": "ديكور قابل للإعادة",
    "software_subscriptions": "اشتراكات",
    "mdf": "MDF",
    "plywood": "خشب معاكس",
    "wood": "خشب",
    "bank_transaction_fees": "عمولات بنك",
    "external_pickup": "بيك أب خارجي",
    "dj": "DJ",
    "overhead_salary_advances": "سلف رواتب",
}

# ── الملخص العام: من crm_get_business_summary (استعلام 22/12/2026 04:21)
SUMMARY = {
    "events": {"total": 178},
    "leads": {"total": 1497},
    "quotations": {"total": 163, "totalAmount": 4031953.18, "acceptedAmount": 2021129.73, "expiredCount": 73},
    "contracts": {"total": 118, "totalAmount": 2789388.38, "downPayment": 1104609.37, "remaining": 1684779.01},
    "invoices": {"total": 114, "totalAmount": 2229159.75, "paid": 2006917.03, "pending": 165168.50,
                 "paidCount": 84, "partialCount": 12},
    "credits": {"total": 2071402.81, "count": 207, "bankTransfer": 1779199.58, "paymentLink": 144197.98,
                "cheque": 93504, "cash": 54501.25},
    "expenses": {"totalRows": 1876},
}

def build():
    now = datetime.now(DUBAI)

    events = []
    for (eid, name, date, city, loc, att, rev, coll, costs, linked) in EVENTS:
        pct = (coll / rev * 100) if rev else 0
        events.append({
            "id": eid,
            "name": name,
            "date": date,
            "city": city,
            "location": loc,
            "attendees": att,
            "revenue": rev,
            "collected": coll,
            "outstanding": round(rev - coll, 2),
            "collectionPct": round(pct, 1),
            "totalCosts": costs,
            "eventLinkedCosts": linked,
            "costsLinked": costs > 0,
            "margin": round(rev - costs, 2) if costs > 0 else None,
            "status": "قيد التجهيز" if pct < 50 else ("قريباً" if pct < 80 else "مكتمل التحصيل"),
        })

    expenses = []
    for (eid, date, amt, cat, typ, ev, desc) in EXPENSES:
        expenses.append({
            "id": eid,
            "date": date,
            "amount": amt,
            "category": cat,
            "categoryAr": CATEGORY_AR.get(cat, cat),
            "type": typ,
            "event": ev,
            "description": desc,
        })

    tot_rev = sum(e["revenue"] for e in events)
    tot_coll = sum(e["collected"] for e in events)
    tot_out = sum(e["outstanding"] for e in events)

    # شريط «اليوم» — مشتق من البيانات، مو مخترع
    upcoming = sorted([e for e in events if e["date"] >= now.strftime("%Y-%m-%d")], key=lambda x: x["date"])
    today = []
    for e in upcoming[:3]:
        d = datetime.strptime(e["date"], "%Y-%m-%d").replace(tzinfo=DUBAI)
        days = (d - now).days
        if e["outstanding"] > 0:
            today.append({
                "kind": "outstanding",
                "eventId": e["id"],
                "text": f"{e['name']} · بعد {days} يوم · ناقصك {e['outstanding']:,.0f}",
                "amount": e["outstanding"],
            })
    unlinked = [e for e in events if not e["costsLinked"]]
    if unlinked:
        today.append({
            "kind": "costs_unlinked",
            "text": f"{len(unlinked)} عرس بدون مصاريف مربوطة — الهامش غير محسوب",
            "count": len(unlinked),
        })

    snap = {
        "generatedAt": now.astimezone(timezone.utc).isoformat(),
        "generatedAtLocal": now.strftime("%d/%m/%Y، %H:%M"),
        "source": "Golden Touch CRM — استعلام حي",
        "sourceTools": [
            "crm_get_business_summary",
            "crm_get_event_financial_summary ×10",
            "crm_list_expenses (50 من 1876)",
        ],
        "note": "أرقام حقيقية من الـCRM · أسماء العملاء مستبدلة بأسماء وهمية",
        "summary": SUMMARY,
        "totals": {
            "liveEvents": len(events),
            "revenue": round(tot_rev, 2),
            "collected": round(tot_coll, 2),
            "outstanding": round(tot_out, 2),
            "collectionPct": round(tot_coll / tot_rev * 100, 1) if tot_rev else 0,
        },
        "today": today,
        "events": events,
        "expenses": expenses,
    }
    return snap

if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "src/snapshot.json"
    snap = build()
    with open(out, "w", encoding="utf-8") as f:
        json.dump(snap, f, ensure_ascii=False, indent=2)
    print(f"✓ {out}")
    print(f"  {len(snap['events'])} أعراس · {len(snap['expenses'])} مصروف")
    print(f"  إيراد {snap['totals']['revenue']:,.0f} · محصّل {snap['totals']['collected']:,.0f} · ناقص {snap['totals']['outstanding']:,.0f}")
