#!/usr/bin/env python3
"""Build guru-soal.pdf and guru-soal.docx from guru-soal.html.

Run from 241-apps:  python3 docs/manual/build.py

guru-soal.html is the single source. PDF is printed by headless Chrome. DOCX is built
natively from the same HTML because LibreOffice's HTML import drops page breaks,
splits callout boxes, and links images by file path instead of embedding them.
"""
import subprocess
from html.parser import HTMLParser
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ROW_HEIGHT_RULE
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_TAB_ALIGNMENT, WD_TAB_LEADER
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

HERE = Path(__file__).parent
SOURCE = HERE / "guru-soal.html"
FONT = "Noto Sans"

NAVY = RGBColor(0x1D, 0x3D, 0x76)
INK = RGBColor(0x03, 0x07, 0x12)
MUTED = RGBColor(0x6A, 0x72, 0x82)
DANGER = RGBColor(0xA9, 0x23, 0x21)
WHITE = RGBColor(0xF9, 0xFA, 0xFB)

FILL_NAVY = "1D3D76"
FILL_HEAD = "F1F4F9"
FILL_NOTE = "F9FAFC"
FILL_WARN = "FDF6F6"
FILL_MISSING = "FCFBF7"
BORDER_GREY = "E5E7EB"

VOID = {"br", "img", "hr", "meta", "link", "input"}


class Node:
    def __init__(self, tag, attrs, parent=None):
        self.tag = tag
        self.attrs = dict(attrs)
        self.children = []
        self.parent = parent

    def find_all(self, tag, cls=None):
        out = []
        for child in self.children:
            if isinstance(child, Node):
                if child.tag == tag and (cls is None or cls in child.attrs.get("class", "").split()):
                    out.append(child)
                out.extend(child.find_all(tag, cls))
        return out

    def find(self, tag, cls=None):
        found = self.find_all(tag, cls)
        return found[0] if found else None

    def text(self):
        return "".join(c if isinstance(c, str) else c.text() for c in self.children).strip()

    def lines(self):
        """Text split at <br>, so a heading written on two lines stays two lines."""
        out = [""]
        for child in self.children:
            if isinstance(child, str):
                out[-1] += child
            elif child.tag == "br":
                out.append("")
            else:
                out[-1] += child.text()
        return [line.strip() for line in out if line.strip()]


class Tree(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = Node("#root", [])
        self.stack = [self.root]

    def handle_starttag(self, tag, attrs):
        node = Node(tag, attrs, self.stack[-1])
        self.stack[-1].children.append(node)
        if tag not in VOID:
            self.stack.append(node)

    def handle_startendtag(self, tag, attrs):
        self.stack[-1].children.append(Node(tag, attrs, self.stack[-1]))

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, 0, -1):
            if self.stack[i].tag == tag:
                del self.stack[i:]
                return

    def handle_data(self, data):
        self.stack[-1].children.append(data)


# --- low-level docx helpers -------------------------------------------------

def shade(cell, fill):
    pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), fill)
    pr.append(shd)


def cell_borders(cell, sides, color=BORDER_GREY, size=4, style="single"):
    pr = cell._tc.get_or_add_tcPr()
    borders = OxmlElement("w:tcBorders")
    for side in sides:
        el = OxmlElement(f"w:{side}")
        el.set(qn("w:val"), style)
        el.set(qn("w:sz"), str(size))
        el.set(qn("w:color"), color)
        borders.append(el)
    pr.append(borders)


def table_borders(table, color=BORDER_GREY, size=4):
    tbl_pr = table._tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for side in ("top", "left", "bottom", "right", "insideH", "insideV"):
        el = OxmlElement(f"w:{side}")
        el.set(qn("w:val"), "single")
        el.set(qn("w:sz"), str(size))
        el.set(qn("w:color"), color)
        borders.append(el)
    tbl_pr.append(borders)


def no_split(table):
    for row in table.rows:
        tr_pr = row._tr.get_or_add_trPr()
        el = OxmlElement("w:cantSplit")
        tr_pr.append(el)



def zero_cell_margins(table):
    tbl_pr = table._tbl.tblPr
    mar = OxmlElement("w:tblCellMar")
    for side in ("top", "left", "bottom", "right"):
        el = OxmlElement(f"w:{side}")
        el.set(qn("w:w"), "0")
        el.set(qn("w:type"), "dxa")
        mar.append(el)
    tbl_pr.append(mar)


def full_width(table, cm=21.0):
    """Pin a table to an exact width; Word otherwise shrinks it to its content."""
    table.autofit = False
    tbl_pr = table._tbl.tblPr
    for el in tbl_pr.findall(qn("w:tblW")):
        tbl_pr.remove(el)
    width = OxmlElement("w:tblW")
    width.set(qn("w:type"), "dxa")
    width.set(qn("w:w"), str(int(cm * 567)))
    tbl_pr.append(width)
    layout = OxmlElement("w:tblLayout")
    layout.set(qn("w:type"), "fixed")
    tbl_pr.append(layout)
    for column in table.columns:
        column.width = Cm(cm / len(table.columns))


def no_borders(table):
    tbl_pr = table._tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for side in ("top", "left", "bottom", "right", "insideH", "insideV"):
        el = OxmlElement(f"w:{side}")
        el.set(qn("w:val"), "none")
        el.set(qn("w:sz"), "0")
        borders.append(el)
    tbl_pr.append(borders)


def para_bottom_rule(paragraph, color="A99D69", size=12):
    pr = paragraph._p.get_or_add_pPr()
    p_bdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), str(size))
    bottom.set(qn("w:space"), "4")
    bottom.set(qn("w:color"), color)
    p_bdr.append(bottom)
    pr.append(p_bdr)


def keep_with_next(paragraph):
    pr = paragraph._p.get_or_add_pPr()
    el = OxmlElement("w:keepNext")
    pr.append(el)


# --- inline runs ------------------------------------------------------------

def add_runs(paragraph, node, bold=False, italic=False, size=None, color=None):
    for child in node.children:
        if isinstance(child, str):
            text = " ".join(child.split())
            if not text:
                continue
            if paragraph.text and not paragraph.text.endswith((" ", "(")) and text[0] not in ".,;:)":
                text = " " + text
            run = paragraph.add_run(text)
            run.bold = bold or None
            run.italic = italic or None
            if size:
                run.font.size = Pt(size)
            if color:
                run.font.color.rgb = color
        elif child.tag == "br":
            paragraph.add_run().add_break()
        elif child.tag in ("strong", "b"):
            if paragraph.text and not paragraph.text.endswith((" ", "(")):
                paragraph.add_run(" ")
            add_runs(paragraph, child, True, italic, size, color)
        elif child.tag in ("em", "i"):
            if paragraph.text and not paragraph.text.endswith((" ", "(")):
                paragraph.add_run(" ")
            add_runs(paragraph, child, bold, True, size, color)
        elif child.tag in ("sub", "sup", "mark"):
            add_runs(paragraph, child, bold, italic, size, color)
        elif child.tag == "small":
            add_runs(paragraph, child, bold, italic, 8.5, MUTED)
        elif child.tag == "span" and "badge" in child.attrs.get("class", ""):
            add_runs(paragraph, child, True, italic, 8.5, NAVY)
        elif child.tag in ("span", "u", "a"):
            add_runs(paragraph, child, bold, italic, size, color)
        elif child.tag == "code":
            text = child.text()
            if paragraph.text and not paragraph.text.endswith((" ", "(")) and text[:1] not in ".,;:)":
                text = " " + text
            run = paragraph.add_run(text)
            run.font.name = "Liberation Mono"
            run.font.size = Pt(9)


def add_inline(paragraph, node, size=None, color=None):
    add_runs(paragraph, node, size=size, color=color)


# --- block rendering --------------------------------------------------------

def heading(doc, text, level, page_break=False):
    p = doc.add_paragraph()
    if page_break:
        p.paragraph_format.page_break_before = True
    p.paragraph_format.space_before = Pt(16 if level == 2 else 10)
    p.paragraph_format.space_after = Pt(6)
    run = p.add_run(text)
    run.bold = True
    run.font.size = Pt(14 if level == 2 else 11.5)
    run.font.color.rgb = NAVY
    if level == 2:
        para_bottom_rule(p)
    keep_with_next(p)
    return p


def body_paragraph(doc, node):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(6)
    add_inline(p, node, size=10.5, color=INK)
    return p


def list_block(doc, node, ordered):
    items = [c for c in node.children if isinstance(c, Node) and c.tag == "li"]
    together = ordered and len(items) <= 6
    for index, item in enumerate(items, 1):
        p = doc.add_paragraph()
        p.paragraph_format.left_indent = Cm(0.75)
        p.paragraph_format.first_line_indent = Cm(-0.75)
        p.paragraph_format.space_after = Pt(3)
        marker = p.add_run(f"{index}.  " if ordered else "•  ")
        marker.bold = ordered
        marker.font.color.rgb = NAVY if ordered else INK
        page = item.find("span", "pg")
        for child in item.children:
            if isinstance(child, Node) and "pg" in child.attrs.get("class", "").split():
                continue
            wrapper = Node("span", [], item)
            wrapper.children = [child]
            add_inline(p, wrapper, size=10.5, color=INK)
        if page is not None and page.text():
            # sections[0] is the full-bleed cover; use the body section's content width.
            section = doc.sections[-1]
            width = section.page_width - section.left_margin - section.right_margin
            p.paragraph_format.tab_stops.add_tab_stop(
                width, WD_TAB_ALIGNMENT.RIGHT, WD_TAB_LEADER.DOTS
            )
            run = p.add_run("\t" + page.text())
            run.font.color.rgb = MUTED
            run.font.size = Pt(10)
        if together and index < len(items):
            keep_with_next(p)


def keep_table_together(table):
    rows = table.rows
    for row in rows[:-1]:
        for cell in row.cells:
            for paragraph in cell.paragraphs:
                keep_with_next(paragraph)


def table_block(doc, node):
    rows = [r for r in node.find_all("tr")]
    if not rows:
        return
    cols = max(len([c for c in r.children if isinstance(c, Node) and c.tag in ("td", "th")]) for r in rows)
    table = doc.add_table(rows=len(rows), cols=cols)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table_borders(table)
    for r_index, row in enumerate(rows):
        cells = [c for c in row.children if isinstance(c, Node) and c.tag in ("td", "th")]
        for c_index in range(cols):
            cell = table.cell(r_index, c_index)
            cell.paragraphs[0].paragraph_format.space_after = Pt(0)
            if c_index >= len(cells):
                continue
            source = cells[c_index]
            is_head = source.tag == "th"
            add_inline(cell.paragraphs[0], source, size=9.5, color=NAVY if is_head else INK)
            for run in cell.paragraphs[0].runs:
                if is_head:
                    run.bold = True
            if is_head:
                shade(cell, FILL_HEAD)
                tr_pr = table.rows[r_index]._tr.get_or_add_trPr()
                if not tr_pr.findall(qn("w:tblHeader")):
                    tr_pr.append(OxmlElement("w:tblHeader"))
    if len(rows) <= 8:
        keep_table_together(table)
    doc.add_paragraph().paragraph_format.space_after = Pt(2)


def callout(doc, node, kind):
    table = doc.add_table(rows=1, cols=1)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    no_borders(table)
    cell = table.cell(0, 0)
    shade(cell, FILL_WARN if kind == "warn" else FILL_NOTE)
    cell_borders(cell, ["left"], color="A92321" if kind == "warn" else FILL_NAVY, size=18)
    p = cell.paragraphs[0]
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(4)
    add_inline(p, node, size=9.5, color=INK)
    doc.add_paragraph().paragraph_format.space_after = Pt(2)


def missing_shot(doc, node):
    table = doc.add_table(rows=1, cols=1)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    no_borders(table)
    cell = table.cell(0, 0)
    shade(cell, FILL_MISSING)
    cell_borders(cell, ["top", "left", "bottom", "right"], color="A99D69", size=8, style="dashed")
    strong = node.find("strong")
    lines = [node.text()]
    p = cell.paragraphs[0]
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(2)
    run = p.add_run(strong.text() if strong else "Tangkapan layar menyusul")
    run.bold = True
    run.font.size = Pt(9.5)
    run.font.color.rgb = NAVY
    rest = lines[0].replace(strong.text(), "").strip() if strong else ""
    if rest:
        p2 = cell.add_paragraph()
        p2.paragraph_format.space_after = Pt(4)
        r2 = p2.add_run(rest)
        r2.font.size = Pt(8.5)
        r2.font.color.rgb = MUTED
    doc.add_paragraph().paragraph_format.space_after = Pt(2)


# Screenshot widths in the DOCX, by the class the HTML figure carries.
FIGURE_WIDTH = {"narrow": 9.5, "dialog": 9.0, "menu": 6.5}


def render_pre(doc, node):
    """A verbatim block: one paragraph, monospace, shaded, line breaks preserved."""
    table = doc.add_table(rows=1, cols=1)
    no_borders(table)
    full_width(table, 17.4)
    cell = table.cell(0, 0)
    shade(cell, FILL_NOTE)
    cell_borders(cell, ["top", "left", "bottom", "right"], color=BORDER_GREY, size=4)
    lines = node.text().splitlines()
    for index, line in enumerate(lines):
        para = cell.paragraphs[0] if index == 0 else cell.add_paragraph()
        para.paragraph_format.space_before = Pt(4 if index == 0 else 0)
        para.paragraph_format.space_after = Pt(4 if index == len(lines) - 1 else 0)
        run = para.add_run(line)
        run.font.name = "Liberation Mono"
        run.font.size = Pt(8.5)
    doc.add_paragraph().paragraph_format.space_after = Pt(2)


def figure(doc, node, width_cm=None, container=None):
    img = node.find("img")
    caption = node.find("figcaption")
    host = container if container is not None else doc
    classes = node.attrs.get("class", "").split()
    if width_cm is None:
        width_cm = next(
            (FIGURE_WIDTH[name] for name in classes if name in FIGURE_WIDTH), 15.5
        )
        if img is not None and img.attrs.get("src"):
            path = HERE / img.attrs["src"]
            if path.exists():
                from PIL import Image

                with Image.open(path) as probe:
                    aspect = probe.width / probe.height
                # A wide, short crop stays legible only at full width.
                if aspect > 3.2:
                    width_cm = 15.5
    if img and img.attrs.get("src"):
        path = HERE / img.attrs["src"]
        if path.exists():
            p = host.add_paragraph() if container is None else container.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p.paragraph_format.space_before = Pt(6)
            p.paragraph_format.space_after = Pt(2)
            p.add_run().add_picture(str(path), width=Cm(width_cm))
            keep_with_next(p)
    if caption is not None:
        p = host.add_paragraph() if container is None else container.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER if container is None else WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.space_after = Pt(10)
        add_inline(p, caption, size=8.5, color=MUTED)


def two_column_figures(doc, node):
    figures = node.find_all("figure")
    if not figures:
        return
    table = doc.add_table(rows=1, cols=len(figures))
    no_borders(table)
    for index, fig in enumerate(figures):
        cell = table.cell(0, index)
        figure(doc, fig, width_cm=7.4, container=cell)
    doc.add_paragraph().paragraph_format.space_after = Pt(2)


def render_section(doc, section, break_before):
    if "cover" in section.attrs.get("class", ""):
        render_cover(doc, section)
        return

    # Only the TOC starts a new page; other chapters flow so short ones don't leave
    # half-empty pages. Headings carry keep-with-next.
    pending_break = break_before
    for child in section.children:
        if not isinstance(child, Node):
            continue
        cls = child.attrs.get("class", "").split()
        forced_break = "page-break-before: always" in child.attrs.get("style", "")
        if child.tag == "h2":
            heading(doc, child.text(), 2, page_break=pending_break or forced_break)
            pending_break = False
        elif child.tag == "h3":
            heading(doc, child.text(), 3, page_break=forced_break)
        elif child.tag == "p":
            body_paragraph(doc, child)
        elif child.tag == "ul":
            list_block(doc, child, ordered=False)
        elif child.tag == "ol":
            list_block(doc, child, ordered=True)
        elif child.tag == "table":
            # Keep the lead-in paragraph on the same page as its table.
            if doc.paragraphs:
                keep_with_next(doc.paragraphs[-1])
            table_block(doc, child)
        elif child.tag == "pre":
            render_pre(doc, child)
        elif child.tag == "figure":
            if doc.paragraphs:
                keep_with_next(doc.paragraphs[-1])
            figure(doc, child)
        elif child.tag == "div" and "note" in cls:
            callout(doc, child, "note")
        elif child.tag == "div" and "warn" in cls:
            callout(doc, child, "warn")
        elif child.tag == "div" and "shot-missing" in cls:
            missing_shot(doc, child)
        elif child.tag == "div" and "two-col" in cls:
            two_column_figures(doc, child)


def render_cover(doc, section):
    """The cover is page 1 of the PDF, inserted at full page size.

    Rebuilding the same layout from Word tables never matched the PDF closely enough,
    and a cover is not something a reader edits.
    """
    image = HERE / "brand" / "cover.png"
    if not image.exists():
        return
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(0)
    p.paragraph_format.line_spacing = 1.0
    p.add_run().add_picture(str(image), width=Cm(21.0), height=Cm(29.7))


def render_cover_steps(host, node):
    rows = node.find_all("tr")
    table = host.add_table(rows=len(rows), cols=2)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    for index, row in enumerate(rows):
        cells = [c for c in row.children if isinstance(c, Node) and c.tag == "td"]
        for column, source in enumerate(cells[:2]):
            cell = table.cell(index, column)
            shade(cell, FILL_NAVY)
            cell_borders(cell, ["top"], color="3A5A8F", size=4)
            para = cell.paragraphs[0]
            para.paragraph_format.space_before = Pt(3)
            para.paragraph_format.space_after = Pt(3)
            add_inline(para, source, size=9, color=RGBColor(0xC9, 0xBE, 0x8C) if column == 0 else RGBColor(0xE4, 0xE9, 0xF3))
            if column == 0:
                for run in para.runs:
                    run.bold = True


def render_cover_meta(doc, child):
    meta_table = child.find("table")
    if meta_table is None:
        return
    rows = meta_table.find_all("tr")
    table = doc.add_table(rows=len(rows), cols=2)
    table.alignment = WD_TABLE_ALIGNMENT.LEFT
    for index, row in enumerate(rows):
        cells = [c for c in row.children if isinstance(c, Node) and c.tag == "td"]
        if len(cells) < 2:
            continue
        left = table.cell(index, 0).paragraphs[0]
        left.paragraph_format.space_after = Pt(2)
        run = left.add_run(cells[0].text())
        run.font.size = Pt(9.5)
        run.font.color.rgb = MUTED
        right = table.cell(index, 1).paragraphs[0]
        right.paragraph_format.space_after = Pt(2)
        add_inline(right, cells[1], size=9.5, color=INK)


# --- build steps ------------------------------------------------------------

CHAPTERS = [
    "Masuk dan mengenal menu",
    "Membuat paket soal",
    "Menulis soal di editor",
    "Lima jenis soal dan kuncinya",
    "Rumus dan gambar",
    "Menyimpan soal",
    "Mengimpor soal dari Excel atau Word",
    "Menyalin soal dari paket lain",
    "Mengajukan paket untuk disetujui",
    "Meninjau dan mengembalikan paket",
    "Status paket dan aturannya",
    "Ralat kunci setelah paket terjadwal",
    "Jika ada kendala",
]


def print_pdf(out: Path, source: Path = SOURCE) -> None:
    subprocess.run(
        [
            "google-chrome", "--headless", "--disable-gpu", "--no-sandbox",
            "--no-pdf-header-footer", f"--print-to-pdf={out}", str(source),
        ],
        check=True,
        capture_output=True,
    )


def chapter_pages(pdf: Path) -> dict[int, int]:
    """Page number where each numbered chapter heading starts, read back from the PDF."""
    import re

    text = subprocess.run(
        ["pdftotext", "-layout", str(pdf), "-"], check=True, capture_output=True, text=True
    ).stdout
    found: dict[int, int] = {}
    for page_no, page in enumerate(text.split("\f"), 1):
        if page_no < 3:
            continue
        for number, title in enumerate(CHAPTERS, 1):
            if number in found:
                continue
            # The TOC line ends in dots plus a page number; a chapter heading does not.
            if re.search(rf"^\s*{number}\.\s+{re.escape(title)}\s*$", page, re.M):
                found[number] = page_no
    return found


def write_toc_numbers(pages: dict[int, int]) -> str:
    """Put the page number of each chapter into the TOC, then return the new HTML."""
    html = SOURCE.read_text()
    start = html.index('<ol class="chapters">')
    end = html.index("</ol>", start)
    items = "".join(
        f'    <li>{title}<span class="pg">{pages.get(number, "")}</span></li>\n'
        for number, title in enumerate(CHAPTERS, 1)
    )
    return html[:start] + f'<ol class="chapters">\n{items}  ' + html[end:]


def build_pdf():
    out = HERE / "guru-soal.pdf"
    print_pdf(out)
    pages = chapter_pages(out)
    html = write_toc_numbers(pages)
    SOURCE.write_text(html)
    print_pdf(out)
    extract_cover(out)
    return pages


def extract_cover(pdf: Path) -> None:
    """Page 1 of the PDF is the cover. DOCX reuses it so both files look the same."""
    subprocess.run(
        ["pdftoppm", "-r", "200", "-png", "-f", "1", "-l", "1", str(pdf), str(HERE / "brand" / "cover")],
        check=True, capture_output=True,
    )
    for name in ("cover-1.png", "cover-01.png"):
        produced = HERE / "brand" / name
        if produced.exists():
            produced.replace(HERE / "brand" / "cover.png")
            return


def docx_page_map() -> dict[int, int]:
    """Chapter start pages as LibreOffice lays out the DOCX (they differ from the PDF)."""
    import tempfile

    with tempfile.TemporaryDirectory() as tmp:
        tmp_pdf = Path(tmp) / "guru-soal.pdf"
        subprocess.run(
            ["soffice", "--headless", "--convert-to", "pdf", "--outdir", tmp,
             str(HERE / "guru-soal.docx")],
            check=True, capture_output=True,
        )
        return chapter_pages(tmp_pdf)


def build_docx(pages: dict[int, int]):
    tree = Tree()
    tree.feed(write_toc_numbers(pages))

    doc = Document()
    section = doc.sections[0]

    normal = doc.styles["Normal"]
    normal.font.name = FONT
    normal.font.size = Pt(10.5)
    normal.element.rPr.rFonts.set(qn("w:eastAsia"), FONT)

    sections = tree.root.find_all("section")
    cover = sections[0]
    rest = sections[1:]

    # The cover is full bleed: its own section with no margins and no header or footer.
    full_bleed(section)
    render_section(doc, cover, break_before=False)

    body_section = doc.add_section(WD_SECTION.NEW_PAGE)
    page_setup(body_section)
    add_running_header(body_section)
    add_running_footer(body_section)

    break_before = False
    for sec in rest:
        render_section(doc, sec, break_before)
        # The table of contents owns a page; chapters flow.
        break_before = "toc" in sec.attrs.get("class", "").split()

    for table in doc.tables:
        no_split(table)

    doc.save(HERE / "guru-soal.docx")


def page_setup(section):
    section.page_width = Cm(21)
    section.page_height = Cm(29.7)
    section.left_margin = Cm(1.8)
    section.right_margin = Cm(1.8)
    section.top_margin = Cm(3.0)
    section.header_distance = Cm(1.5)
    section.bottom_margin = Cm(2.2)


def full_bleed(section):
    section.page_width = Cm(21)
    section.page_height = Cm(29.7)
    section.left_margin = Cm(0)
    section.right_margin = Cm(0)
    section.top_margin = Cm(0)
    section.bottom_margin = Cm(0)
    section.header_distance = Cm(0)
    section.footer_distance = Cm(0)


def add_running_header(section):
    """Text header: school name left, manual and app right, one rule under both.

    An inline logo is clipped by LibreOffice whenever the header is shorter than the
    image, and the clipping is silent. Text cannot be clipped, so the DOCX header
    carries the school name instead of the wordmark; the PDF has the wordmark.
    """
    header = section.header
    header.is_linked_to_previous = False
    para = header.paragraphs[0]
    para.paragraph_format.space_before = Pt(0)
    para.paragraph_format.space_after = Pt(4)
    para.paragraph_format.tab_stops.add_tab_stop(Cm(17.4), WD_TAB_ALIGNMENT.RIGHT)

    name = para.add_run("MTs Persis 241 Al-Ikhlash")
    name.bold = True
    name.font.size = Pt(8.5)
    name.font.color.rgb = NAVY

    rest = para.add_run("\tManual Guru · Membuat Soal Ujian · Istiqra")
    rest.font.size = Pt(7.5)
    rest.font.color.rgb = MUTED

    rule = header.add_paragraph()
    rule.paragraph_format.space_before = Pt(0)
    rule.paragraph_format.space_after = Pt(0)
    rule.paragraph_format.line_spacing = Pt(2)
    para_bottom_rule(rule, size=6)


def add_running_footer(section):
    footer = section.footer
    footer.is_linked_to_previous = False
    table = footer.add_table(rows=1, cols=2, width=Cm(17.4))
    no_borders(table)
    full_width(table, 17.4)
    left = table.cell(0, 0)
    left.width = Cm(11)
    run = left.paragraphs[0].add_run("MTs Persis 241 Al-Ikhlash · Tahun Ajaran 2026/2027")
    run.font.size = Pt(7.5)
    run.font.color.rgb = MUTED

    right = table.cell(0, 1)
    right.width = Cm(6.4)
    para = right.paragraphs[0]
    para.alignment = WD_ALIGN_PARAGRAPH.RIGHT

    def field(instr):
        run = para.add_run()
        begin = OxmlElement("w:fldChar")
        begin.set(qn("w:fldCharType"), "begin")
        instr_el = OxmlElement("w:instrText")
        instr_el.set(qn("xml:space"), "preserve")
        instr_el.text = f" {instr} "
        separate = OxmlElement("w:fldChar")
        separate.set(qn("w:fldCharType"), "separate")
        text = OxmlElement("w:t")
        text.text = "1"
        end_char = OxmlElement("w:fldChar")
        end_char.set(qn("w:fldCharType"), "end")
        for el in (begin, instr_el, separate, text, end_char):
            run._r.append(el)
        run.font.size = Pt(7.5)
        run.font.color.rgb = MUTED

    field("PAGE")
    mid = para.add_run(" dari ")
    mid.font.size = Pt(7.5)
    mid.font.color.rgb = MUTED
    field("NUMPAGES")


def blank_first_page(section):
    section.different_first_page_header_footer = True
    first = section.first_page_header
    first.is_linked_to_previous = False
    first.paragraphs[0].text = ""
    first_footer = section.first_page_footer
    first_footer.is_linked_to_previous = False
    first_footer.paragraphs[0].text = ""


if __name__ == "__main__":
    build_pdf()
    # Two passes: the DOCX needs its own page numbers, and adding them can shift a page.
    build_docx({})
    build_docx(docx_page_map())
    print("built:", HERE / "guru-soal.pdf", HERE / "guru-soal.docx")
