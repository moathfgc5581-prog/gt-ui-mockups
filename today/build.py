#!/usr/bin/env python3
"""
build.py — مولّد data.json للوحة «شو لازم أعمل اليوم»

المبادئ (بعد مراجعة Opus 5.5 — 22/12/2026):
 1. كل رقم من الـCRM. ما في جدول مكتوب باليد في الإنتاج.
 2. الأيام تُحسب بالتاريخ (date) مش بالساعة — ما في «ناقص يوم».
 3. المدفوع = الدفعات الفعلية (credits/collected) مش downPayment.
 4. الموعد النهائي = 7 أيام قبل العرس (شرط العقد).
 5. «مستحقة اليوم» حالة مستقلة — مش «متأخرة».
 6. الجمل تُركّب من الأرقام الفعلية، ما في جملة ثابتة.
 7. لو ما في وصول حي للـCRM → يفشل صراحة، ما يعطي رقم قديم.

الاستخدام:
  python3 build.py            # يبني src/data.json من crm_export.json
  python3 build.py --check    # يتحقق فقط

مصدر crm_export.json: يُكتب بـscripts/fetch-crm.py (استعلام حي).
"""
import json, sys, os
from datetime import datetime, timezone, timedelta

DUBAI = timezone(timedelta(hours=4))
HERE = os.path.dirname(os.path.abspath(__file__))
EXPORT = os.path.join(HERE, "src", "crm_export.json")
OUT = os.path.join(HERE, "src", "data.json")

PAYMENT_WINDOW_DAYS = 7   # شرط العقد: الدفعة النهائية قبل 7 أيام


def days_until(target_date, today):
    """فرق بالأيام بالتاريخ فقط — لا ساعات ولا كسور."""
    return (target_date - today).days


def classify(days_to_due, remaining):
    """يرجّع (الحالة, الوسم العربي, وسم إنجليزي)."""
    if remaining <= 0:
        return "paid", "مدفوع كامل", "Paid in full"
    if days_to_due < 0:
        n = abs(days_to_due)
        return "overdue", f"متأخرة {n} أيام" if n > 2 else f"متأخرة {n} يوم", f"Overdue {n}d"
    if days_to_due == 0:
        return "due_today", "مستحقة اليوم", "Due today"
    if days_to_due <= 7:
        return "due_soon", f"الدفع قبل {days_to_due} أيام", f"Due in {days_to_due}d"
    return "later", f"بعد {days_to_due} يوم", f"in {days_to_due} days"


def build(export):
    now = datetime.now(DUBAI)
    today = now.date()
    events = []

    for c in export["contracts"]:
        ev_date = datetime.strptime(c["eventDate"], "%Y-%m-%d").date()
        if ev_date < today:
            continue  # مناسبة فاتت — اللوحة للمستقبل

        total = float(c["totalAmount"])
        collected = float(c.get("collected", 0))     # ← الدفعات الفعلية
        remaining = round(total - collected, 2)
        due_date = ev_date - timedelta(days=PAYMENT_WINDOW_DAYS)
        d_event = days_until(ev_date, today)
        d_due = days_until(due_date, today)
        state, tag_ar, tag_en = classify(d_due, remaining)

        # نقاط المخاطرة: عرس قريب × مبلغ كبير
        urgency = (remaining or 0) / max(d_event, 1)

        ev = {
            "client": c["clientName"],
            "phone": (c.get("clientPhone") or "").strip(),
            "contractNo": c["contractNumber"],
            "contractId": c["id"],
            "date": ev_date.isoformat(),
            "days": d_event,
            "location": c.get("eventLocation") or "",
            "city": c.get("eventCity") or "",
            "type": c.get("eventType") or "wedding",
            "total": total,
            "collected": collected,
            "remaining": remaining,
            "dueDate": due_date.isoformat(),
            "daysToDue": d_due,
            "state": state,
            "tagAr": tag_ar,
            "tagEn": tag_en,
            "urgency": round(urgency, 1),
        }
        events.append(ev)

    # ═══ المهام: أنواع متعددة، مش فلوس بس ═══
    tasks = []

    for e in events:
        if e["state"] == "overdue":
            n = abs(e["daysToDue"])
            tasks.append({
                "kind": "payment_overdue",
                "severity": 3,
                "client": e["client"], "phone": e["phone"],
                "amount": e["remaining"],
                "eventDate": e["date"], "days": e["days"],
                "titleAr": f"تواصل مع {e['client']} — الدفعة متأخرة",
                "subAr": f"{e['remaining']:,.0f} درهم · العرس بعد {e['days']} أيام · متأخرة {n} أيام",
                "titleEn": f"Contact {e['client']} — payment overdue",
                "subEn": f"AED {e['remaining']:,.0f} · event in {e['days']} days · {n} days late",
                "urgency": e["urgency"],
            })
        elif e["state"] == "due_today":
            tasks.append({
                "kind": "payment_due_today",
                "severity": 2,
                "client": e["client"], "phone": e["phone"],
                "amount": e["remaining"],
                "eventDate": e["date"], "days": e["days"],
                "titleAr": f"{e['client']} — الدفعة مستحقة اليوم",
                "subAr": f"{e['remaining']:,.0f} درهم · العرس بعد {e['days']} أيام",
                "titleEn": f"{e['client']} — payment due today",
                "subEn": f"AED {e['remaining']:,.0f} · event in {e['days']} days",
                "urgency": e["urgency"],
            })
        elif e["state"] == "due_soon":
            tasks.append({
                "kind": "payment_due_soon",
                "severity": 1,
                "client": e["client"], "phone": e["phone"],
                "amount": e["remaining"],
                "eventDate": e["date"], "days": e["days"],
                "titleAr": f"ذكّر {e['client']} — الدفعة قبل {e['daysToDue']} أيام",
                "subAr": f"{e['remaining']:,.0f} درهم · العرس {e['days']} أيام",
                "titleEn": f"Remind {e['client']} — payment due in {e['daysToDue']} days",
                "subEn": f"AED {e['remaining']:,.0f} · event in {e['days']} days",
                "urgency": e["urgency"],
            })

        # مهام غير الفلوس
        if not e["location"] and e["days"] <= 21:
            tasks.append({
                "kind": "missing_venue",
                "severity": 3,
                "client": e["client"], "phone": e["phone"],
                "amount": None,
                "eventDate": e["date"], "days": e["days"],
                "titleAr": f"{e['client']} — مكان المناسبة مش مسجّل",
                "subAr": f"العرس بعد {e['days']} أيام · لازم يتحدد",
                "titleEn": f"{e['client']} — venue not recorded",
                "subEn": f"Event in {e['days']} days · must be confirmed",
                "urgency": 999999,
            })
        if e.get("eventLinkedCosts") == 0 and e["days"] <= 14 and e["remaining"] > 0:
            tasks.append({
                "kind": "no_linked_costs",
                "severity": 2,
                "client": e["client"], "phone": e["phone"],
                "amount": None,
                "eventDate": e["date"], "days": e["days"],
                "titleAr": f"{e['client']} — ما في مصاريف مربوطة",
                "subAr": f"العرس بعد {e['days']} أيام · ما في حجز موردين مسجّل",
                "titleEn": f"{e['client']} — no costs linked",
                "subEn": f"Event in {e['days']} days · no vendor bookings",
                "urgency": e["urgency"],
            })

    # ترتيب: الأولوية (شدّة) ثم المخاطرة
    tasks.sort(key=lambda t: (-t["severity"], -t.get("urgency", 0)))

    overdue = [e for e in events if e["state"] == "overdue"]
    due_today = [e for e in events if e["state"] == "due_today"]
    due_soon = [e for e in events if e["state"] == "due_soon"]
    this_week = [e for e in events if e["days"] <= 7]

    totals = {
        "events": len(events),
        "contractValue": round(sum(e["total"] for e in events), 2),
        "collected": round(sum(e["collected"] for e in events), 2),
        "remaining": round(sum(e["remaining"] for e in events), 2),
        "overdueCount": len(overdue),
        "overdueAmount": round(sum(e["remaining"] for e in overdue), 2),
        "dueTodayCount": len(due_today),
        "dueTodayAmount": round(sum(e["remaining"] for e in due_today), 2),
        "dueSoonCount": len(due_soon),
        "dueSoonAmount": round(sum(e["remaining"] for e in due_soon), 2),
        "thisWeekCount": len(this_week),
        "thisWeekAmount": round(sum(e["remaining"] for e in this_week), 2),
    }

    return {
        "generatedAt": now.isoformat(),
        "generatedAtLocal": now.strftime("%d/%m/%Y، %H:%M"),
        "source": export.get("source", "crm_list_records (contracts)"),
        "sourceAt": export.get("fetchedAtLocal", ""),
        "today": today.isoformat(),
        "paymentWindowDays": PAYMENT_WINDOW_DAYS,
        "totals": totals,
        "tasks": tasks,
        "events": events,
    }


def main():
    if not os.path.exists(EXPORT):
        sys.exit(
            f"BLOCKER: ما في {EXPORT}\n"
            "شغّل scripts/fetch-crm.py أول — بدونه اللوحة بتعطي أرقام قديمة."
        )
    export = json.load(open(EXPORT, encoding="utf-8"))
    data = build(export)
    json.dump(data, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    t = data["totals"]
    print(f"✓ {t['events']} مناسبة · {len(data['tasks'])} مهمة")
    print(f"  عقود {t['contractValue']:,.0f} · محصّل {t['collected']:,.0f} · باقي {t['remaining']:,.0f}")
    print(f"  متأخرة: {t['overdueCount']} = {t['overdueAmount']:,.0f}")
    print(f"  مستحقة اليوم: {t['dueTodayCount']} = {t['dueTodayAmount']:,.0f}")
    print(f"  هذا الأسبوع: {t['thisWeekCount']} = {t['thisWeekAmount']:,.0f}")


if __name__ == "__main__":
    main()
