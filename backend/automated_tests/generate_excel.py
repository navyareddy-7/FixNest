import json, os, sys
from pathlib import Path
from datetime import datetime

try:
    import openpyxl
    from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
    from openpyxl.utils import get_column_letter
except ImportError:
    print("[!] openpyxl not installed. Run:  pip install openpyxl")
    sys.exit(1)

TESTS_DIR  = Path(__file__).parent
REPORT_IN  = TESTS_DIR / "report.json"
REPORT_OUT = TESTS_DIR / "dast_report.xlsx"

COLOURS = {
    "critical": "C0392B",
    "high":     "E74C3C",
    "medium":   "E67E22",
    "low":      "F1C40F",
    "info":     "27AE60",
    "header":   "2C3E50",
    "alt_row":  "EBF5FB",
    "white":    "FFFFFF",
    "pass":     "27AE60",
    "fail":     "C0392B",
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
        cell.font      = font(bold=True, color=COLOURS["white"], size=12)
        cell.fill      = fill(COLOURS["header"])
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border    = thin_border()

def write_data_row(ws, row_data: list, row: int, shade: bool = False):
    for col, val in enumerate(row_data, 1):
        cell = ws.cell(row=row, column=col, value=val)
        cell.alignment = Alignment(vertical="top", wrap_text=True)
        cell.border    = thin_border()
        if shade:
            cell.fill = fill(COLOURS["alt_row"])
        
        # Color Outcome column
        if col == 3: # Outcome column
            if val == "PASS":
                cell.font = font(bold=True, color=COLOURS["pass"])
            elif val == "FAIL":
                cell.font = font(bold=True, color=COLOURS["fail"])
                
        # Color Severity column
        if col == 5:
            sev_color = COLOURS.get(str(val).lower(), "000000")
            cell.font = font(bold=True, color=sev_color)

def build_summary_sheet(wb, records: list):
    ws = wb.active
    ws.title = "Summary"
    ws.sheet_view.showGridLines = False

    total_tests = len(records)
    failed = len([r for r in records if r.get("finding")])
    passed = total_tests - failed
    pass_rate = round(passed / total_tests * 100, 1) if total_tests > 0 else 0
    status = "SUCCESS" if failed == 0 else "FAILURE"

    write_header_row(ws, ["Metric", "Value"], row=1)
    
    metrics = [
        ("Total Tests Executed", total_tests),
        ("Total Passed", passed),
        ("Total Failed", failed),
        ("Pass Rate (%)", f"{pass_rate}%"),
        ("Execution Status", status)
    ]

    for i, (metric, value) in enumerate(metrics, 2):
        ws.cell(row=i, column=1, value=metric).font = font(bold=True)
        ws.cell(row=i, column=1).border = thin_border()
        ws.cell(row=i, column=2, value=value).border = thin_border()
        if metric == "Execution Status":
            ws.cell(row=i, column=2).font = font(bold=True, color=COLOURS["pass"] if status == "SUCCESS" else COLOURS["fail"])

    set_col_width(ws, 1, 25)
    set_col_width(ws, 2, 20)

def build_all_results_sheet(wb, records: list):
    ws = wb.create_sheet("All Test Results")
    ws.sheet_view.showGridLines = False
    
    headers = ["Test Name", "Test Scenario", "Outcome", "Duration (s)"]
    write_header_row(ws, headers)

    for i, r in enumerate(records, 2):
        vp_num = i - 1
        endpoint = r.get("endpoint", "")
        method = r.get("method", "")
        cat_raw = r.get("test_category", "Security Check")
        category = cat_raw.replace("_", " ").title()

        # Extract Module
        module = "General"
        if endpoint.startswith("/"):
            parts = [p for p in endpoint.split("/") if p]
            if parts:
                if parts[0] == "api" and len(parts) > 1:
                    module = parts[1].capitalize()
                else:
                    module = parts[0].capitalize()
        elif endpoint.startswith("FILE:"):
            module = "System"

        # Construct Action string
        if method == "STATIC":
            action = f"read sensitive file {endpoint.replace('FILE:', '')}"
        else:
            action = f"execute {method} request on {endpoint}"

        # Construct Test Name and Scenario according to requested format
        test_name = f"Security — E2E [{module}]: Verify {action} (Verify Point #{vp_num})"
        test_scenario = f"Testing {category} when user attempts to {action} within the {module} module."

        outcome = "FAIL" if r.get("finding") else "PASS"
        duration = r.get("response_time_ms", 0) / 1000.0

        row_data = [test_name, test_scenario, outcome, duration]
        write_data_row(ws, row_data, i, shade=(i % 2 == 0))

    widths = [40, 70, 15, 15]
    for col, w in enumerate(widths, 1):
        set_col_width(ws, col, w)
    
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = f"A1:{get_column_letter(len(headers))}1"

def main():
    if not REPORT_IN.exists():
        print(f"[!] Report not found: {REPORT_IN}")
        sys.exit(1)

    with open(REPORT_IN) as f:
        records = json.load(f)

    print(f"[*] Loaded {len(records)} records from report.json")

    wb = openpyxl.Workbook()
    build_summary_sheet(wb, records)
    build_all_results_sheet(wb, records)

    wb.save(REPORT_OUT)
    print(f"[+] Excel report written -> {REPORT_OUT}")

if __name__ == "__main__":
    main()
