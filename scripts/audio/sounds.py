# WHAT SOUNDS THE SAME IN KOREAN (used by ear-check.py and short-clips.py).
# A Korean spelling does not show every sound: 먹어요 is said [머거요], 감사합니다 [감사함니다], 같이 [가치]. So both texts, the lesson's and what the listening
# model wrote, are first turned into what is SAID, by the standard pronunciation rules below, and then compared sound by sound. Spaces are not heard.
# Compare rule (ours, stated once): ㅐ = ㅔ, ㅒ = ㅖ, ㅙ = ㅚ = ㅞ (one sound for most speakers in Seoul today); 의 after the first syllable = 이, the particle 의 = 에;
# 예 after a consonant = 에 (시계 [시게]), and 예요 after a word = 에요; a plain consonant after a stop is said strong (학교 [학꾜]). A letter alone is its name (ㄱ = 기역, ㅏ = 아).
# What CAN be heard counts: plain, strong and aspirated consonants (가 / 까 / 카), ㅓ / ㅗ, ㅡ / ㅜ, a final consonant. There is no "nearly right".
import re
import unicodedata

LANG = "ko"
LEAD = "듣고 말해 보세요."
# The names help with a sentence; one word alone gets LEAD instead.
NAMES = "한국어 수업이에요. 사나 라시드, 빌랄 라시드, 카림 나세르, 라니아, 리나, 최수진 선생님, 윤 선생님, 유 사장님. 서울, 파키스탄, 요르단, 우르두어, 펀자브어, 할랄, 모스크, 히잡."
L = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"
V = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ"
T = ["", *"ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ"]
NAME = dict(zip("ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎㄲㄸㅃㅆㅉ", "기역 니은 디귿 리을 미음 비읍 시옷 이응 지읒 치읓 키읔 티읕 피읖 히읗 쌍기역 쌍디귿 쌍비읍 쌍시옷 쌍지읒".split()))
TWO = {"ㄳ": "ㄱㅅ", "ㄵ": "ㄴㅈ", "ㄶ": "ㄴㅎ", "ㄺ": "ㄹㄱ", "ㄻ": "ㄹㅁ", "ㄼ": "ㄹㅂ", "ㄽ": "ㄹㅅ", "ㄾ": "ㄹㅌ", "ㄿ": "ㄹㅍ", "ㅀ": "ㄹㅎ", "ㅄ": "ㅂㅅ"}
STOP = {**dict.fromkeys("ㄱㄲㅋㄳㄺ", "ㄱ"), **dict.fromkeys("ㄷㅅㅆㅈㅊㅌㅎ", "ㄷ"), **dict.fromkeys("ㅂㅍㅄㄿ", "ㅂ"), "ㄵ": "ㄴ", "ㄶ": "ㄴ", "ㄼ": "ㄹ", "ㄽ": "ㄹ", "ㄾ": "ㄹ", "ㅀ": "ㄹ", "ㄻ": "ㅁ"}
STRONG, AIR = dict(zip("ㄱㄷㅂㅅㅈ", "ㄲㄸㅃㅆㅉ")), dict(zip("ㄱㄷㅂㅈ", "ㅋㅌㅍㅊ"))
NASAL = {"ㄱ": "ㅇ", "ㄷ": "ㄴ", "ㅂ": "ㅁ"}
ONE = str.maketrans({"ㅐ": "ㅔ", "ㅒ": "ㅖ", "ㅙ": "ㅞ", "ㅚ": "ㅞ"})
SINO = "영일이삼사오육칠팔구"


def number(m):
    "a number that a listener wrote in digits, read the Sino way (500 = 오백); hours and counted things are read the other way and are then not confirmed here"
    n, out = int(m.group().replace(",", "")), ""
    if n == 0:
        return "영"
    for size, name in ((10000, "만"), (1, "")):
        part, n = (n // size, n % size) if size > 1 else (n, 0)
        for d, unit in ((1000, "천"), (100, "백"), (10, "십"), (1, "")):
            k, part = part // d, part % d
            if k:
                out += ("" if k == 1 and unit else SINO[k]) + unit
        if size > 1 and out:
            out = ("" if out == "일" else out) + name
    return out


def said(s):
    "the text as it is said: a list of [first, vowel, last]"
    s = unicodedata.normalize("NFKC" if not re.search("[ㄱ-ㆎ]", s) else "NFC", s)
    s = re.sub(r"(?<!\d)(6|10)(?= ?월)", lambda m: {"6": "유", "10": "시"}[m.group()], s)  # June and October lose a sound: 유월, 시월
    s = re.sub(r"\d[\d,]*", number, s)
    s = re.sub("[ㄱ-ㅎ]", lambda m: NAME.get(m.group(), m.group()), s)
    s = re.sub("[ㅏ-ㅣ]", lambda m: chr(0xAC00 + (11 * 21 + V.index(m.group())) * 28), s)
    words_, syl = s.split(), []
    for w in words_:
        for i, c in enumerate(re.findall("[가-힣]", w)):
            n = ord(c) - 0xAC00
            a, b, f = L[n // 588], V[n % 588 // 28], T[n % 28]
            if c == "의" and i:  # 친구의 = 친구에, 주의 = 주이
                b = "ㅔ?"
            elif b == "ㅢ" and a != "ㅇ":
                b = "ㅣ"
            elif b in "ㅖㅒ" and a not in "ㅇㄹ":
                b = "ㅔ"
            if c == "예" and i and w[w.rfind("예") + 1 :].startswith("요"):  # 사나예요 is said, and often written, 사나에요
                b = "ㅔ"
            syl.append([a, b.translate(ONE), f])
    for x, y in zip(syl, syl[1:]):
        f, a = x[2], y[0]
        if not f:
            continue
        keep, go = TWO.get(f, ("", f)) if f in TWO else ("", f)
        if f in ("ㅎ", "ㄶ", "ㅀ"):  # 좋아요 = 조아요, 괜찮아요 = 괜차나요, 좋다 = 조타
            x[2] = f = {"ㅎ": "", "ㄶ": "ㄴ", "ㅀ": "ㄹ"}[f]
            if a in AIR:
                y[0] = AIR[a]
            elif a == "ㅅ":
                y[0] = "ㅆ"
            elif a == "ㅇ" and f:
                x[2], y[0] = "", f
            elif a == "ㄴ" and not f:
                x[2] = "ㄴ"
            continue
        if a == "ㅇ":
            if go == "ㅇ":
                continue
            if go in "ㄷㅌ" and y[1] == "ㅣ":  # 같이 = 가치
                go = {"ㄷ": "ㅈ", "ㅌ": "ㅊ"}[go]
            x[2], y[0] = keep, ("ㅆ" if f == "ㅄ" else go)
            continue
        s1 = STOP.get(f, f)
        if f == "ㄺ" and a == "ㄱ":
            s1 = "ㄹ"
        if a == "ㅎ" and s1 in NASAL:  # 축하 = 추카, 못해 = 모태
            x[2], y[0] = "", AIR.get("ㅈ" if f in "ㅈㄵ" else s1, s1)
            continue
        if a in "ㄴㅁ" and s1 in NASAL:  # 합니다 = 함니다
            s1 = NASAL[s1]
        elif a == "ㄹ" and s1 != "ㄹ":
            if s1 == "ㄴ":
                s1 = "ㄹ"
            else:
                s1, y[0] = NASAL.get(s1, s1), "ㄴ"
        elif a == "ㄴ" and s1 == "ㄹ":
            y[0] = "ㄹ"
        elif s1 in NASAL or f in ("ㄵ", "ㄼ", "ㄾ"):
            y[0] = STRONG.get(a, a)
        x[2] = s1
    if syl:
        syl[-1][2] = STOP.get(syl[-1][2], syl[-1][2]) if syl[-1][2] != "ㅎ" else ""
    return syl


def words(s):
    return ["".join(x).replace("?", "") for x in said(s)]


def same(want, heard, voice=""):
    if re.search("[A-Za-z一-鿿ぁ-ヺ]", unicodedata.normalize("NFKC", heard)):
        return False
    a, b = said(want), said(heard)
    if len(a) != len(b) or not a:
        return False
    for x, y in zip(a, b):
        if x[0] != y[0] or x[2] != y[2]:
            return False
        v, w = x[1], y[1]
        if v != w and not ("?" in v and w in ("ㅔ", "ㅣ", "ㅢ")) and not ("?" in w and v in ("ㅔ", "ㅣ", "ㅢ")):
            return False
    return True


RULES = [
    ("감사합니다", "감사함니다", True), ("괜찮아요", "괜차나요", True), ("없어요", "업써요", True), ("여덟", "여덜", True), ("먹어요", "머거요", True), ("좋아요", "조아요", True),
    ("식당", "식땅", True), ("맛있어요", "마시써요", True), ("넓어요", "널버요", True), ("많이", "마니", True), ("음악", "으막", True), ("읽어요", "일거요", True), ("같이", "가치", True),
    ("축하해요", "추카해요", True), ("많아요", "마나요", True), ("학교", "학꾜", True), ("옷", "옫", True), ("밖", "박", True), ("잎", "입", True), ("한국말", "한궁말", True), ("연락", "열락", True),
    ("저는 사나예요.", "저는 사나에요", True), ("저는 사나예요.", "저는사나예요", True), ("내", "네", True), ("친구의 가방", "친구에 가방", True), ("의사", "이사", False), ("ㄱ, 기역, 가", "기역 기역 가", True),
    ("ㅏ, 아", "아 아", True), ("물 오백 원.", "물 500원", True), ("삼천 원", "3,000원", True), ("이만 원", "20,000원", True), ("이천이십칠 년", "2027년", True), ("만 원", "10000원", True),
    ("가", "까", False), ("가", "카", False), ("다", "타", False), ("어", "오", False), ("으", "우", False), ("세 시", "네 시", False), ("삼 층", "사 층", False), ("물", "문", False), ("집", "짐", False),
    ("빵을 먹어요.", "빵을 먹었어요", False), ("사나 씨", "하나 씨", False), ("빌랄 씨", "빌라 씨", False), ("안녕하세요.", "안녕하세요?", True), ("비싸요", "비사요", False), ("커요", "켜요", False),
    ("유월 십 일", "6월 10일", True), ("시월 이십구 일", "10월 29일", True), ("유월", "10월", False), ("십육 일", "6일", False), ("시월", "11월", False), ("이월", "12월", False),
    ("좋다", "조타", True), ("못해요", "모태요", True), ("십육", "심뉵", False), ("읽고", "일꼬", False), ("카림", "Karim", False), ("네.", "네", True), ("에", "애", True), ("일요일", "이료일", True),
]
