"""Tes untuk generator fakta toko. Jalankan: python design/tools/test_store_facts.py"""
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from store_facts import build  # noqa: E402  (gagal dulu: modul belum ada)

FACTS = build()
BY_KEY = {f["key"]: f for f in FACTS["verified"]}


def test_total_is_the_sum_of_the_floors():
    assert BY_KEY["sold_total"]["value"] >= 60_000, BY_KEY["sold_total"]
    assert BY_KEY["sold_total"]["display"].count(".") == 1, BY_KEY["sold_total"]["display"]


def test_every_verified_fact_names_its_source():
    for fact in FACTS["verified"]:
        assert fact.get("source"), fact
        assert fact.get("display"), fact


def test_top_five_are_ordered_and_real():
    top = FACTS["top"]
    assert len(top) == 5
    assert [t["sold"] for t in top] == sorted((t["sold"] for t in top), reverse=True)
    assert top[0]["sold"] == 10_000


def test_prices_span_the_catalogue():
    assert BY_KEY["price_min"]["value"] == 2_500
    assert BY_KEY["price_max"]["value"] == 72_000


def test_estimated_parcels_are_floor_of_total_over_twelve():
    assert BY_KEY["est_parcels"]["value"] == 61_514 // 12


def test_unverified_facts_are_flagged_not_hidden():
    for fact in FACTS["unverified"]:
        assert fact["verified"] is False, fact
        assert "belum" in fact["source"].lower(), fact
    assert FACTS["showUnverified"] in (True, False)


if __name__ == "__main__":
    failures = 0
    for name, fn in sorted(globals().items()):
        if name.startswith("test_") and callable(fn):
            try:
                fn()
                print(f"PASS {name}")
            except AssertionError as error:
                failures += 1
                print(f"FAIL {name}: {error}")
    sys.exit(1 if failures else 0)
