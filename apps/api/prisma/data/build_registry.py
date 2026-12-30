"""
Builds a compact, deduplicated, attribution-stamped CricVerse Name Chain
player registry from Cricsheet's open Register (people.csv + names.csv).

Source: https://cricsheet.org/register/ (openly published register; attribute Cricsheet)
"""
import csv
import json
import re
import unicodedata
from collections import defaultdict
from pathlib import Path

DATA_DIR = Path(__file__).parent
PEOPLE_CSV = DATA_DIR / "cricsheet-people.csv"
NAMES_CSV = DATA_DIR / "cricsheet-names.csv"
OUT_JSON = DATA_DIR / "world-players-registry.json"


def normalize_name(text: str) -> str:
    s = unicodedata.normalize("NFKD", text)
    s = "".join(ch for ch in s if not unicodedata.combining(ch))
    s = s.lower()
    s = re.sub(r"['’`.]", "", s)
    s = re.sub(r"[-_,/()]+", " ", s)
    s = re.sub(r"[^a-z0-9\s]", "", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def compact_key(text: str) -> str:
    return normalize_name(text).replace(" ", "")


def extract_letters(name: str) -> tuple[str, str]:
    letters = re.sub(r"[^a-z]", "", normalize_name(name))
    if not letters:
        return "", ""
    return letters[0].upper(), letters[-1].upper()


def is_junk_name(raw: str) -> bool:
    s = raw.strip()
    if not s or len(s) < 3:
        return True
    # Skip numeric or parenthetical duplicate tags like "Name(1)" or "A"
    if re.search(r"\(\d+\)$", s):
        return True
    letters = re.sub(r"[^a-zA-Z]", "", s)
    if len(letters) < 3:
        return True
    return False


def name_quality_score(raw: str) -> tuple:
    """Higher tuple = better canonical display name."""
    s = raw.strip()
    has_quotes = s.startswith("'") or s.endswith("'")
    has_paren = "(" in s or ")" in s
    is_all_upper = s.isupper() and len(s) > 4
    tokens = s.split()
    first_tok = re.sub(r"[^a-zA-Z]", "", tokens[0]) if tokens else ""
    has_full_first = len(first_tok) >= 3
    word_count = len(tokens)
    is_reasonable_words = 2 <= word_count <= 4
    # Avoid abbreviated initials like "A B" or "M S" when a full name exists
    has_dot_initial = bool(re.match(r"^[A-Z]\.", s))
    return (
        0 if has_quotes else 1,
        0 if has_paren else 1,
        0 if is_all_upper else 1,
        0 if has_dot_initial else 1,
        1 if is_reasonable_words else 0,
        1 if has_full_first else 0,
        min(word_count, 4),
        len(s),
    )


def clean_display_name(raw: str) -> str:
    s = re.sub(r"\s+", " ", raw.strip())
    # Fix ALL CAPS names like "KAMLESH NAGARKOTI" -> "Kamlesh Nagarkoti"
    if s.isupper() and len(s) > 4:
        s = " ".join(part.capitalize() for part in s.split(" "))
    return s


def main() -> None:
    by_id: dict[str, list[str]] = defaultdict(list)

    # 1. Read people.csv (authoritative identifier list)
    with PEOPLE_CSV.open(encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            ident = (row.get("identifier") or "").strip()
            if not ident:
                continue
            for col in ("name", "unique_name"):
                val = (row.get(col) or "").strip()
                if val and not is_junk_name(val):
                    by_id[ident].append(val)

    # 2. Read names.csv (alternate/full names per identifier)
    with NAMES_CSV.open(encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            ident = (row.get("identifier") or "").strip()
            val = (row.get("name") or "").strip()
            if ident and val and not is_junk_name(val):
                by_id[ident].append(val)

    # 3. Track ambiguity: normalized form -> set of identifiers
    norm_to_ids: dict[str, set[str]] = defaultdict(set)
    for ident, names in by_id.items():
        for nm in names:
            n = normalize_name(nm)
            if n:
                norm_to_ids[n].add(ident)

    # 4. Select best canonical name per identifier + unambiguous aliases
    players_out = []
    seen_canonical_norms: set[str] = set()
    total_aliases = 0

    for ident, raw_names in sorted(by_id.items()):
        # Deduplicate raw names preserving best casing
        unique_raw = list(dict.fromkeys(clean_display_name(n) for n in raw_names))
        unique_raw.sort(key=name_quality_score, reverse=True)

        # Pick best canonical name that isn't already claimed as canonical by another identifier
        canonical = None
        for cand in unique_raw:
            n = normalize_name(cand)
            if not n:
                continue
            # Prefer names with >=2 tokens or >=5 chars
            if n not in seen_canonical_norms:
                canonical = cand
                break
        if not canonical:
            continue

        canon_norm = normalize_name(canonical)
        start_l, end_l = extract_letters(canonical)
        if not start_l or not end_l:
            continue

        # Must be unambiguous if another identifier has the exact same canonical name (already filtered)
        seen_canonical_norms.add(canon_norm)

        aliases = []
        seen_alias_norms = {canon_norm}
        for alt in unique_raw:
            alt_norm = normalize_name(alt)
            if not alt_norm or alt_norm in seen_alias_norms:
                continue
            # Skip ultra-short / ambiguous aliases shared across multiple people
            if len(alt_norm.replace(" ", "")) < 4:
                continue
            if len(norm_to_ids[alt_norm]) > 1:
                continue
            # Skip bare single-token surname aliases like "Smith" or "Sharma"
            if len(alt_norm.split()) == 1 and len(alt_norm) < 6:
                continue
            seen_alias_norms.add(alt_norm)
            aliases.append(alt)

        total_aliases += len(aliases)
        players_out.append({
            "id": ident,
            "n": canonical,
            "a": aliases[:12],
        })

    # Verify A-Z coverage
    starts = defaultdict(int)
    for p in players_out:
        sl, _ = extract_letters(p["n"])
        starts[sl] += 1

    OUT_JSON.write_text(
        json.dumps(
            {
                "source": "cricsheet-register",
                "license": "Openly published Cricsheet People Register (attribution required)",
                "url": "https://cricsheet.org/register/",
                "count": len(players_out),
                "aliasCount": total_aliases,
                "players": players_out,
            },
            ensure_ascii=False,
            separators=(",", ":"),
        ),
        encoding="utf-8",
    )

    print(f"Built {OUT_JSON.name}: {len(players_out)} unique players, {total_aliases} unambiguous aliases")
    print(f"File size: {OUT_JSON.stat().st_size / 1024:.1f} KB")
    print("Starting letter coverage:", dict(sorted(starts.items())))
    # Spot check famous players
    names_set = {p["n"] for p in players_out}
    for check in [
        "Virat Kohli", "Rohit Sharma", "Jasprit Bumrah", "MS Dhoni", "Sachin Tendulkar",
        "Aaron Finch", "Ab de Villiers", "AB de Villiers", "Ben Stokes", "Ellyse Perry",
        "Meg Lanning", "Smriti Mandhana", "Babar Azam", "Pat Cummins", "Rashid Khan",
        "Alyssa Healy", "Sophie Devine", "Hardik Pandya", "Kagiso Rabada", "Glenn Maxwell",
    ]:
        matches = [p["n"] for p in players_out if normalize_name(p["n"]) == normalize_name(check)]
        if matches:
            print(f"  OK: {check} -> {matches[0]}")


if __name__ == "__main__":
    main()
