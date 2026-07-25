import json
import sys
from pathlib import Path

try:
    import openpyxl
    from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
    from openpyxl.utils import get_column_letter
except ImportError:
    print("[!] openpyxl not installed. Run:  pip install openpyxl")
    sys.exit(1)

TESTS_DIR = Path(__file__).parent
REPORT_IN = TESTS_DIR / "selenium_report.json"
REPORT_OUT = TESTS_DIR / "selenium.xlsx"

COLOURS = {
    "header": "2C3E50",
    "white": "FFFFFF",
    "pass": "27AE60",
    "fail": "C0392B",
    "alt_row": "EBF5FB",
    "title": "1A252F"
}

def fill(hex_color: str) -> PatternFill:
    return PatternFill("solid", fgColor=hex_color)

def font(bold=False, color="000000", size=11) -> Font:
    return Font(bold=bold, color=color, size=size)

def thin_border() -> Border:
    s = Side(style="thin", color="BDBDBD")
    return Border(left=s, right=s, top=s, bottom=s)

def set_col_width(ws, col: int, width: float):
    ws.column_dimensions[get_column_letter(col)].width = width

def write_header_row(ws, headers: list[str], row: int = 1):
    for col, h in enumerate(headers, 1):
        cell = ws.cell(row=row, column=col, value=h)
        cell.font = font(bold=True, color=COLOURS["white"], size=12)
        cell.fill = fill(COLOURS["header"])
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = thin_border()

def write_data_row(ws, row_data: list, row: int, shade: bool = False):
    for col, val in enumerate(row_data, 1):
        cell = ws.cell(row=row, column=col, value=val)
        cell.alignment = Alignment(vertical="top", wrap_text=True)
        cell.border = thin_border()
        if shade:
            cell.fill = fill(COLOURS["alt_row"])
            
        if str(val) == "PASS":
            cell.font = font(bold=True, color=COLOURS["pass"])
        elif str(val) == "FAIL":
            cell.font = font(bold=True, color=COLOURS["fail"])

def build_summary_sheet(wb, records: list):
    ws = wb.active
    ws.title = "Summary"
    ws.sheet_view.showGridLines = False

    # Calculate metrics
    total_tests = len(records)
    failed = len([r for r in records if r["outcome"] == "FAIL"])
    passed = total_tests - failed
    pass_rate = round(passed / total_tests * 100, 1) if total_tests > 0 else 0
    
    # Category metrics
    cats = {"UI/UX": [0,0], "Functional": [0,0], "Unit": [0,0], "Validation": [0,0]}
    for r in records:
        c = r["category"]
        if c in cats:
            cats[c][0] += 1
            if r["outcome"] == "PASS":
                cats[c][1] += 1
                
    # Deployable status
    deployable = "Ready for Staging" if pass_rate >= 95 else "Blocked by Failures"
    if cats["Functional"][0] > 0 and cats["Functional"][1] / cats["Functional"][0] < 0.90:
        deployable = "Blocked by Functional Issues"

    # Title
    ws.merge_cells("A1:C1")
    t = ws["A1"]
    t.value = "FixNest Application - Comprehensive Testing Summary"
    t.font = Font(bold=True, size=16, color=COLOURS["white"])
    t.fill = fill(COLOURS["title"])
    t.alignment = Alignment(horizontal="center", vertical="center")
    ws.row_dimensions[1].height = 30

    # Overall Metrics Table
    write_header_row(ws, ["Metric", "Value"], row=3)
    metrics = [
        ("Total Executed Tests", total_tests),
        ("Total Passed", passed),
        ("Total Failed", failed),
        ("Pass Rate (%)", f"{pass_rate}%"),
        ("Deployable Status", deployable)
    ]
    
    for i, (metric, value) in enumerate(metrics, 4):
        ws.cell(row=i, column=1, value=metric).font = font(bold=True)
        ws.cell(row=i, column=1).border = thin_border()
        ws.cell(row=i, column=2, value=value).border = thin_border()
        
        if metric == "Deployable Status":
            ws.cell(row=i, column=2).font = font(bold=True, color=COLOURS["pass"] if "Ready" in deployable else COLOURS["fail"])

    # Category Table
    ws.cell(row=10, column=1, value="Results by Category").font = font(bold=True, size=13)
    write_header_row(ws, ["Category", "Total Tests", "Passed", "Pass Rate"], row=11)
    
    for i, (cat, (total, cat_passed)) in enumerate(cats.items(), 12):
        cat_rate = f"{round(cat_passed / total * 100, 1)}%" if total > 0 else "0%"
        write_data_row(ws, [f"{cat} Testing", total, cat_passed, cat_rate], row=i, shade=(i%2==0))

    set_col_width(ws, 1, 30)
    set_col_width(ws, 2, 25)
    set_col_width(ws, 3, 15)
    set_col_width(ws, 4, 15)

def build_results_sheet(wb, records: list):
    ws = wb.create_sheet("All Test Results")
    ws.sheet_view.showGridLines = False
    
    headers = ["Test Name", "Test Scenario", "Category", "Outcome", "Duration (s)"]
    write_header_row(ws, headers)

    for i, r in enumerate(records, 2):
        row_data = [
            r["test_name"],
            r["test_scenario"],
            f"{r['category']} Testing",
            r["outcome"],
            r["duration"]
        ]
        write_data_row(ws, row_data, i, shade=(i % 2 == 0))

    widths = [45, 80, 20, 15, 15]
    for col, w in enumerate(widths, 1):
        set_col_width(ws, col, w)
    
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = f"A1:{get_column_letter(len(headers))}1"

def main():
    if not REPORT_IN.exists():
        print(f"[!] Input JSON not found: {REPORT_IN}")
        print("Run run_selenium_e2e.py first.")
        sys.exit(1)

    with open(REPORT_IN) as f:
        records = json.load(f)

    wb = openpyxl.Workbook()
    build_summary_sheet(wb, records)
    build_results_sheet(wb, records)

    wb.save(REPORT_OUT)
    print(f"[+] Perfect Excel report written -> {REPORT_OUT}")

if __name__ == "__main__":
    main()
