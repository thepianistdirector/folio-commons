"""Exercise an export of reader.example.json using separate OOXML readers."""
import json
import sys
from io import BytesIO
from zipfile import ZipFile

from docx import Document
from openpyxl import load_workbook
from pptx import Presentation


def resave(value, read):
    data = BytesIO()
    value.save(data)
    data.seek(0)
    return read(data)


def verify(source):
    with ZipFile(source) as files:
        assert files.testzip() is None
        assert len(files.namelist()) == 5
        for info in files.infolist():
            assert info.date_time == (2000, 1, 1, 0, 0, 0)
            if info.filename.endswith(("docx", "xlsx", "pptx")):
                with ZipFile(BytesIO(files.read(info))) as package:
                    assert all(item.date_time == info.date_time for item in package.infolist())
        copy = json.loads(files.read("reader.json"))
        assert copy["rows"] == [{"rent": 12, "income": 25}, {"rent": 10, "income": 22}]
        assert "chart becomes editable text" in files.read("losses.md").decode()
        data = files.read("model.xlsx")
        word = Document(BytesIO(files.read("brief.docx")))
        slides = Presentation(BytesIO(files.read("decision.pptx")))

    sheet = load_workbook(BytesIO(data))
    cached = load_workbook(BytesIO(data), data_only=True)
    assert [cached.active[f"D{i}"].value for i in (2, 3)] == [13, 12]
    formulas = ["=C2-B2", "=C3-B3"]
    assert [sheet.active[f"D{i}"].value for i in (2, 3)] == formulas
    assert sheet.active["B2"].value == 12
    sheet.active["B2"] = 14
    again = resave(sheet, load_workbook)
    assert again.active["B2"].value == 14
    assert [again.active[f"D{i}"].value for i in (2, 3)] == formulas
    assert again.active["A7"].value == "Edition " + copy["edition"]
    # openpyxl preserves formulas but is not a calculation engine.
    assert cached.active["B2"].value == 12

    assert len(slides.slides) == 1
    original = "Margin leader · A"
    corrected = "Check the new rent"
    for parts, document, read, extract in (
        (word.paragraphs, word, Document, lambda doc: doc.paragraphs),
        (slides.slides[0].shapes, slides, Presentation, lambda deck: deck.slides[0].shapes),
    ):
        lines = [part.text for part in parts]
        assert lines[0] == original
        for key in (copy["edition"], "Margin 13", "Margin 12", "Options!D2", "Options!D3", "At 14, B leads"):
            assert any(key in line for line in lines), key
        parts[0].text = corrected
        restored = resave(document, read)
        assert [part.text for part in extract(restored)] == [corrected, *lines[1:]]
    print("Reopened and edited 3/3 files. Found 2/2 initial cached values and retained 2/2 formulas.")


if __name__ == "__main__":
    if not __debug__:
        sys.exit("Run without optimization to enable assertions.")
    verify(sys.argv[1])
