import glob
import json
import os
import re
import urllib.error
import urllib.request

INPUT_DIR = r"C:\Users\heyla\.gemini\antigravity\brain\a25d14b4-7ea3-4474-ab6f-ed3db402ba38\browser_sandbox\outputs"
OUT_DIR = r"C:\Users\heyla\.gemini\antigravity\scratch\receitas-da-benelga\public\images\benelga"

TARGETS = {
    "claudia-avatar.jpg": "938152527_2983931485318128_5989075799636533636_n.avif",
    "cover-banner.jpg": "762779890_1568807894620865_5713002235206232168_n.jpg",
    "rabanadas-1.jpg": "981436014_1705558777612442_2097248444131753556_n.jpg",
    "rabanadas-2.jpg": "975166428_1705558837612436_6414555523437911944_n.jpg",
    "rabanadas-3.jpg": "966372864_1705558880945765_4217188431263543274_n.jpg",
    "claudia-natal.jpg": "963173551_1703197347848585_3002474688482739229_n.jpg",
    "asas-frango-1.jpg": "916952168_1667910251377295_2483856445366350597_n.jpg",
    "asas-frango-2.jpg": "916811349_1667910291377291_8425952657863531664_n.jpg",
    "asas-frango-3.jpg": "916844073_1667910341377286_8559656189515751293_n.jpg",
    "dourada-banana-1.jpg": "814368399_1607649314070056_5860098567934101011_n.jpg",
    "dourada-banana-2.jpg": "813785763_1607649360736718_309153009211985776_n.jpg",
    "dourada-banana-3.jpg": "813923224_1607649407403380_7286738396379113390_n.jpg",
    "peixe-marinado-1.jpg": "776776737_1579879136847074_29390210229730457_n.jpg",
    "francesinha-1.jpg": "760232691_1567961314705523_5539577749845133776_n.jpg",
    "molho-caseiro-1.jpg": "737249636_1543187957182859_5268803657311819321_n.jpg",
    "porco-feijao-1.jpg": "730321004_1538040504364271_5031927100307472816_n.jpg",
    "claudia-regresso.jpg": "939706132_1703505617817758_3630784514875604281_n.avif",
    "tempero-caseiro.jpg": "886949222_1653114076190246_7188377439978960969_n.avif",
    "polvo-batata.jpg": "890353800_1655428895958764_3754343750936864432_n.avif",
    "pascoa-2025.jpg": "891703586_1655908932577427_3850812962852504429_n.avif",
    "gallery-jun23.jpg": "939709513_1703465397821780_6856260703798425476_n.avif",
    "gallery-jun17.jpg": "939818092_1703484017819918_744927452700080296_n.avif",
    "gallery-nov14.jpg": "887033010_1653111856190468_5341094387674763527_n.avif",
    "gallery-may03.jpg": "894976693_1655888139246173_3870936295667102414_n.avif",
    "gallery-apr24.jpg": "895619228_1655897329245254_6052767474738962382_n.avif",
    "gallery-apr17.jpg": "897177514_1655910629243924_8021100258946983489_n.avif",
    "gallery-mar29.jpg": "896294007_1655949195906734_9051381543004602904_n.avif",
    "gallery-feb23.jpg": "939028136_1703953954439591_4028133157487023592_n.avif",
    "gallery-jan13.jpg": "895979953_1656222209212766_3360660871205503504_n.avif",
    "gallery-dec06.jpg": "889288051_1656349319200055_775640022018861165_n.avif",
    "gallery-nov24.jpg": "896435786_1656472065854447_8014827086517555367_n.avif",
    "gallery-nov22.jpg": "969737969_1703956447772675_5910335501407581302_n.avif",
    "gallery-nov21.jpg": "893954251_1656474379187549_597342740277529796_n.avif",
    "gallery-nov20.jpg": "938814162_1703956537772666_4716629645098874396_n.avif",
    "gallery-nov19.jpg": "890551504_1656475032520817_6167030722164920101_n.avif",
    "video-dec10.jpg": "543980229_1706887243364139_5462178846645871630_n.jpg",
}


def url_score(url: str) -> int:
    if "fb50_s320" in url or "s206x206" in url:
        return -100
    m = re.search(r"ctp=s(\d+)x(\d+)", url)
    if m:
        return int(m.group(1)) * int(m.group(2))
    m2 = re.search(r"stp=dst-jpg_tt6", url)
    if m2:
        return 100000
    return 1000


def walk_strings(obj):
    if isinstance(obj, str):
        yield obj
    elif isinstance(obj, dict):
        for v in obj.values():
            yield from walk_strings(v)
    elif isinstance(obj, list):
        for item in obj:
            yield from walk_strings(item)


def collect_urls():
    found = {}
    for path in sorted(glob.glob(os.path.join(INPUT_DIR, "*.json"))):
        try:
            data = json.load(open(path, encoding="utf-8"))
        except Exception:
            continue
        for s in walk_strings(data):
            if not s.startswith("https://scontent"):
                continue
            url = s.replace("&amp;", "&").strip()
            if "t39.1997-6" in url:
                continue
            fname = url.split("?")[0].split("/")[-1]
            if fname not in found or url_score(url) > url_score(found[fname]):
                found[fname] = url
    return found


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    url_map = collect_urls()
    print(f"Indexed {len(url_map)} unique Facebook image filenames.")
    sample_key = next(iter(TARGETS.values()))
    print("Sample URL:", url_map.get(sample_key))

    ok = 0
    failed = []
    for out_name, fb_name in TARGETS.items():
        url = url_map.get(fb_name)
        if not url:
            failed.append((out_name, f"URL not found for {fb_name}"))
            continue
        dest = os.path.join(OUT_DIR, out_name)
        try:
            req = urllib.request.Request(
                url,
                headers={"User-Agent": "Mozilla/5.0"},
            )
            with urllib.request.urlopen(req, timeout=20) as resp:
                data = resp.read()
                ctype = resp.headers.get("Content-Type", "")
            with open(dest, "wb") as f:
                f.write(data)
            size_kb = len(data) / 1024
            print(f"[OK] {out_name:24s} {size_kb:7.1f} KB  ({ctype})")
            ok += 1
        except Exception as exc:
            print(f"[ERR] {out_name}: {exc}")
            failed.append((out_name, str(exc)))

    print(f"\nSummary: {ok}/{len(TARGETS)} downloaded, {len(failed)} failed.")
    if failed:
        for name, err in failed:
            print(f"  FAILED: {name} -> {err}")


if __name__ == "__main__":
    main()
