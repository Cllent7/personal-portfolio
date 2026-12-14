"""Generate the four PDF resumes from their Markdown sources."""

import argparse
import os
import re
from html import escape
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import HRFlowable, Paragraph, SimpleDocTemplate

ROOT = Path(__file__).resolve().parent
NAVY = colors.HexColor("#18334B")
TEXT = colors.HexColor("#202C36")
MUTED = colors.HexColor("#425665")
TEAL = colors.HexColor("#124F72")
RULE = colors.HexColor("#B9CBD7")
INLINE = re.compile(r"(\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*|`([^`]+)`)")


def inline_markup(value):
    parts = []
    previous = 0
    for match in INLINE.finditer(value):
        parts.append(escape(value[previous:match.start()]))
        _, label, url, bold, code = match.groups()
        if label is not None:
            parts.append(
                f'<link href="{escape(url, quote=True)}" color="{TEAL.hexval()}">'
                f'{escape(label)}</link>'
            )
        elif bold is not None:
            parts.append(f"<b>{escape(bold)}</b>")
        else:
            parts.append(escape(code))
        previous = match.end()
    parts.append(escape(value[previous:]))
    return "".join(parts)


def styles():
    base = ParagraphStyle(
        "Base", fontName="Resume", fontSize=9.0, leading=11.5,
        textColor=TEXT, wordWrap="CJK",
    )
    return {
        "name": ParagraphStyle(
            "Name", parent=base, fontName="Resume-Bold", fontSize=27,
            leading=32, textColor=NAVY, spaceAfter=5, keepWithNext=True,
        ),
        "focus": ParagraphStyle(
            "Focus", parent=base, fontSize=10.2, leading=12.5,
            textColor=NAVY, spaceAfter=3, keepWithNext=True,
        ),
        "contact": ParagraphStyle(
            "Contact", parent=base, fontSize=8.1, leading=10,
            textColor=MUTED, spaceAfter=8,
        ),
        "section": ParagraphStyle(
            "Section", parent=base, fontName="Resume-Bold", fontSize=12.2,
            leading=17, textColor=NAVY, spaceBefore=12, spaceAfter=3,
            keepWithNext=True,
        ),
        "entry": ParagraphStyle(
            "Entry", parent=base, fontName="Resume-Bold", fontSize=10.7,
            leading=15.3, spaceBefore=7, spaceAfter=1, keepWithNext=True,
        ),
        "detail": ParagraphStyle(
            "Detail", parent=base, fontSize=8.5, leading=10.5,
            textColor=MUTED, spaceAfter=1.5, keepWithNext=True,
        ),
        "body": ParagraphStyle("Body", parent=base, fontSize=8.5, leading=10.5, spaceAfter=0.7),
        "bullet": ParagraphStyle(
            "Bullet", parent=base, leftIndent=13, bulletIndent=1,
            bulletFontName="Resume", bulletFontSize=8, spaceAfter=2.4,
        ),
    }


def story_from_markdown(markdown, layout):
    story = []
    header_lines = 0
    after_entry = False
    for raw_line in markdown.splitlines():
        line = raw_line.strip()
        if not line:
            continue
        if line.startswith("# "):
            story.append(Paragraph(inline_markup(line[2:]), layout["name"]))
            header_lines = 2
        elif header_lines == 2:
            story.append(Paragraph(inline_markup(line), layout["focus"]))
            header_lines = 1
        elif header_lines == 1:
            story.append(Paragraph(inline_markup(line), layout["contact"]))
            story.append(HRFlowable(width="100%", thickness=0.55, color=RULE))
            header_lines = 0
        elif line.startswith("## "):
            story.append(Paragraph(inline_markup(line[3:]), layout["section"]))
            after_entry = False
        elif line.startswith("### "):
            story.append(Paragraph(inline_markup(line[4:]), layout["entry"]))
            after_entry = True
        elif line.startswith("- "):
            story.append(Paragraph(inline_markup(line[2:]), layout["bullet"], bulletText="•"))
            after_entry = False
        else:
            style = layout["detail"] if after_entry else layout["body"]
            story.append(Paragraph(inline_markup(line), style))
            after_entry = False
    return story


def main():
    system_fonts = Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts"
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--regular", type=Path, default=system_fonts / "msyh.ttc")
    parser.add_argument("--bold", type=Path, default=system_fonts / "msyhbd.ttc")
    args = parser.parse_args()
    for font in (args.regular, args.bold):
        if not font.is_file():
            parser.error(f"Chinese TrueType font not found: {font}")
    pdfmetrics.registerFont(TTFont("Resume", str(args.regular)))
    pdfmetrics.registerFont(TTFont("Resume-Bold", str(args.bold)))
    pdfmetrics.registerFontFamily(
        "Resume", normal="Resume", bold="Resume-Bold",
        italic="Resume", boldItalic="Resume-Bold",
    )

    output = ROOT / "PDF"
    output.mkdir(exist_ok=True)
    layout = styles()
    for source in sorted((ROOT / "Markdown").glob("[0-9][0-9]-*.md")):
        target = output / f"黄涛-{source.stem}.pdf"
        document = SimpleDocTemplate(
            str(target), pagesize=A4, leftMargin=40, rightMargin=40,
            topMargin=31, bottomMargin=30, title=f"黄涛 | {source.stem}",
            author="黄涛",
        )
        document.build(story_from_markdown(source.read_text(encoding="utf-8"), layout))
        print(f"Created {target.name}")


if __name__ == "__main__":
    main()
