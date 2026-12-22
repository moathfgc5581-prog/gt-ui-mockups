#!/usr/bin/env python3
"""
fetch-crm.py — يسحب العقود + الدفعات الفعلية من الـCRM ويكتب src/crm_export.json

ما في بيانات مكتوبة باليد. إذا فشل الاستعلام → يفشل صراحة.
يُشغّل من جلسة فيها أدوات golden-touch-crm.
"""
import json, os, sys
from datetime import datetime, timezone, timedelta

DUBAI = timezone(timedelta(hours=4))
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "src", "crm_export.json")

USAGE = """
الاستخدام (من جلسة فيها أدوات CRM):

  fetch-crm.py --from-json <ملف ناتج crm_list_records contracts>

أو:
  1. ناد crm_list_records(entityType="contracts", limit=50)
  2. احفظ الناتج بـ/tmp/contracts.json
  3. شغّل: python3 scripts/fetch-crm.py --from-json /tmp/contracts.json
  4. بعدها لكل contractId: crm_get_event_financial_summary(eventId)
     وحدّث حقل collected بـ--merge-collected <ملف>

الملف الناتج يُقرأ بـbuild.py.
"""

def from_contracts(rec):
    """يحوّل ناتج crm_list_records (contracts) لصيغة موحّدة."""
    out = []
    for c in rec.get("records", []):
        out.append({
            "id": c["id"],
            "contractNumber": c["contractNumber"],
            "clientName": c["clientName"],
            "clientPhone": c.get("clientPhone") or "",
            "eventDate": c["eventDate"][:10],
            "eventLocation": c.get("eventLocation") or "",
            "eventCity": c.get("eventCity") or "",
            "eventType": c.get("eventType") or "wedding",
            "totalAmount": c["totalAmount"],
            "downPayment": c["downPayment"],
            "remainingAmount": c["remainingAmount"],
            "status": c.get("status"),
            "collected": 0.0,          # ينعبّى بـ--merge-collected
            "collectedSource": None,
        })
    return out


def main():
    now = datetime.now(DUBAI)
    args = sys.argv[1:]

    if "--from-json" in args:
        path = args[args.index("--from-json") + 1]
        rec = json.load(open(path, encoding="utf-8"))
        contracts = from_contracts(rec)
        export = {
            "fetchedAt": now.isoformat(),
            "fetchedAtLocal": now.strftime("%d/%m/%Y، %H:%M"),
            "source": f"crm_list_records(contracts) · {rec.get('total','?')} عقد",
            "contracts": contracts,
        }
        json.dump(export, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        print(f"✓ {len(contracts)} عقد → {OUT}")
        print("  ⚠️ collected = 0 — شغّل --merge-collected للدفعات الفعلية")
        return

    if "--merge-collected" in args:
        path = args[args.index("--merge-collected") + 1]
        sums = json.load(open(path, encoding="utf-8"))   # {"<contractId>": {"collected": 123, "eventId": "..."}}
        export = json.load(open(OUT, encoding="utf-8"))
        n = 0
        for c in export["contracts"]:
            s = sums.get(c["id"])
            if s:
                c["collected"] = float(s.get("collected", 0))
                c["collectedSource"] = f"crm_get_event_financial_summary · {now.strftime('%d/%m %H:%M')}"
                if s.get("eventLinkedCosts") is not None:
                    c["eventLinkedCosts"] = float(s["eventLinkedCosts"])
                n += 1
        export["fetchedAt"] = now.isoformat()
        export["fetchedAtLocal"] = now.strftime("%d/%m/%Y، %H:%M")
        json.dump(export, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        print(f"✓ دُمجت الدفعات لـ{n} عقد")
        missing = [c["clientName"] for c in export["contracts"] if c["collectedSource"] is None]
        if missing:
            print(f"  ⚠️ {len(missing)} عقد بلا دفعات مؤكدة: {', '.join(missing[:5])}")
        return

    print(USAGE)
    sys.exit(1)


if __name__ == "__main__":
    main()
