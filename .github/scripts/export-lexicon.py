"""Regenerate the public JSON and CSV from the published definition pages."""

import csv
import json
from html.parser import HTMLParser
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
SITE = "https://neofauxconceptualism.org/"
REUSE = "You’re welcome to use these words as you would any other dictionary or research term."
DETAILS = {"Etymology": "etymology", "Example sentence": "example", "Notes": "notes"}


class DefinitionParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.word = ""
        self.url = ""
        self.senses = []
        self.sense = None
        self.label = ""
        self.capture = None
        self.blocks = []

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        classes = attrs.get("class", "").split()
        if self.capture:
            if tag in {"br", "li", "p"}:
                self.blocks.append([])
        elif tag == "link" and attrs.get("rel") == "canonical":
            self.url = attrs["href"]
        elif tag == "h1":
            self.start_capture(tag, "word")
        elif tag == "section" and "sense" in classes:
            self.sense = {"number": len(self.senses) + 1}
            self.senses.append(self.sense)
        elif self.sense is not None:
            if tag == "h2" and "part" in classes:
                self.start_capture(tag, "part_of_speech")
            elif tag == "div" and "sense-definition" in classes:
                self.start_capture(tag, "definition")
            elif tag == "dt":
                self.start_capture(tag, "label")
            elif tag == "dd":
                self.start_capture(tag, DETAILS[self.label])

    def handle_endtag(self, tag):
        if self.capture and tag == self.capture[0]:
            _, key = self.capture
            lines = (" ".join("".join(block).split()) for block in self.blocks)
            value = "\n".join(line for line in lines if line)
            if key == "word":
                self.word = value
            elif key == "label":
                self.label = value
            else:
                self.sense[key] = value
            self.capture = None
        elif tag == "section":
            self.sense = None

    def handle_data(self, data):
        if self.capture:
            self.blocks[-1].append(data)

    def start_capture(self, tag, key):
        self.capture = (tag, key)
        self.blocks = [[]]


def read_entry(path):
    parser = DefinitionParser()
    parser.feed(path.read_text(encoding="utf-8"))
    parser.close()
    url = f"{SITE}definition/{path.parent.name}/"
    if not parser.word or parser.url != url or not parser.senses:
        raise ValueError(f"Missing word, canonical URL, or senses in {path}")
    for sense in parser.senses:
        if not all(sense.get(key) for key in ("part_of_speech", "definition")):
            raise ValueError(f"Incomplete sense {sense['number']} in {path}")
    return {"word": parser.word, "source_url": parser.url, "senses": parser.senses}


def main():
    entries = [read_entry(path) for path in (ROOT / "definition").glob("*/index.html")]
    entries.sort(key=lambda entry: (entry["word"].casefold(), entry["source_url"]))
    if not entries:
        raise ValueError("No definition pages found")

    path = ROOT / "lexicon" / "neo-faux-conceptualist-lexicon"
    dataset = {
        "name": "Neo Faux Conceptualist lexicon",
        "source_url": SITE + "definitions/",
        "reuse": REUSE,
        "reuse_url": SITE + "lexicon/#downloads",
        "entries": entries,
    }
    path.with_suffix(".json").write_text(json.dumps(dataset, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    with path.with_suffix(".csv").open("w", encoding="utf-8", newline="") as handle:
        columns = ["word", "sense", "part_of_speech", "definition", "etymology", "example", "notes", "source_url"]
        writer = csv.DictWriter(handle, fieldnames=columns, lineterminator="\n")
        writer.writeheader()
        for entry in entries:
            for sense in entry["senses"]:
                row = {key: value for key, value in sense.items() if key != "number"}
                writer.writerow({**row, "word": entry["word"], "sense": sense["number"], "source_url": entry["source_url"]})


if __name__ == "__main__":
    main()
