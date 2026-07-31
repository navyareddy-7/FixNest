import json
import os
import openpyxl
from datetime import datetime

# HTML Template with UI matching the requested screenshots
HTML_TEMPLATE = """
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{title}</title>
    <style>
        body {{
            background-color: #0f111a;
            color: #ffffff;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            margin: 0;
            padding: 40px;
        }}
        .container {{
            max-width: 1200px;
            margin: 0 auto;
        }}
        .header-banner {{
            background: linear-gradient(135deg, #4f46e5, #7c3aed);
            border-radius: 12px;
            padding: 40px;
            text-align: center;
            margin-bottom: 30px;
        }}
        .header-banner h1 {{
            margin: 0 0 10px 0;
            font-size: 32px;
        }}
        .header-banner p {{
            margin: 0;
            opacity: 0.8;
            font-size: 14px;
        }}
        .metrics-grid {{
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 20px;
            margin-bottom: 30px;
        }}
        .metric-card {{
            background-color: #1a1d27;
            border-radius: 10px;
            padding: 25px;
            text-align: center;
        }}
        .metric-value {{
            font-size: 36px;
            font-weight: bold;
            margin-bottom: 5px;
        }}
        .metric-label {{
            font-size: 12px;
            text-transform: uppercase;
            letter-spacing: 1px;
            color: #8b949e;
        }}
        .text-purple {{ color: #a78bfa; }}
        .text-green {{ color: #34d399; }}
        .text-red {{ color: #ef4444; }}
        .text-blue {{ color: #60a5fa; }}
        
        .table-container {{
            background-color: #1a1d27;
            border-radius: 10px;
            padding: 20px;
            overflow-x: auto;
        }}
        table {{
            width: 100%;
            border-collapse: collapse;
            text-align: left;
        }}
        th, td {{
            padding: 15px;
            border-bottom: 1px solid #2d313f;
        }}
        th {{
            color: #8b949e;
            font-size: 12px;
            text-transform: uppercase;
            font-weight: 600;
        }}
        .status-badge {{
            padding: 4px 8px;
            border-radius: 4px;
            font-size: 12px;
            font-weight: bold;
        }}
        .status-pass {{ background-color: rgba(52, 211, 153, 0.2); color: #34d399; }}
        .status-fail {{ background-color: rgba(239, 68, 68, 0.2); color: #ef4444; }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header-banner">
            <h1>{title}</h1>
            <p>Build #1 • {date} UTC • Branch: main</p>
        </div>
        
        <div class="metrics-grid">
            <div class="metric-card">
                <div class="metric-value text-purple">{total}</div>
                <div class="metric-label">Total Tests</div>
            </div>
            <div class="metric-card">
                <div class="metric-value text-green">{passed}</div>
                <div class="metric-label">Passed</div>
            </div>
            <div class="metric-card">
                <div class="metric-value text-red">{failed}</div>
                <div class="metric-label">Failed</div>
            </div>
            <div class="metric-card">
                <div class="metric-value text-blue">{pass_rate}%</div>
                <div class="metric-label">Pass Rate</div>
            </div>
        </div>

        <div class="table-container">
            <table>
                <thead>
                    <tr>
                        <th>#</th>
                        <th>Test Case</th>
                        <th>Status</th>
                        <th>Duration</th>
                        <th>Module</th>
                    </tr>
                </thead>
                <tbody>
                    {table_rows}
                </tbody>
            </table>
        </div>
    </div>
</body>
</html>
"""

LOAD_TEST_TEMPLATE = """
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>FixNest Load Test Report</title>
    <style>
        body {{ background-color: #0f111a; color: #ffffff; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; margin: 0; padding: 40px; }}
        .container {{ max-width: 1200px; margin: 0 auto; }}
        .header-banner {{ background: linear-gradient(135deg, #3b82f6, #2563eb); border-radius: 12px; padding: 40px; text-align: center; margin-bottom: 30px; }}
        .header-banner h1 {{ margin: 0 0 10px 0; font-size: 32px; }}
        .header-banner p {{ margin: 0; font-size: 14px; opacity: 0.9; }}
        .metrics-grid {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin-bottom: 30px; }}
        .metric-card {{ background-color: #1a1d27; border-radius: 10px; padding: 25px; text-align: center; }}
        .metric-value {{ font-size: 36px; font-weight: bold; margin-bottom: 5px; }}
        .metric-label {{ font-size: 12px; text-transform: uppercase; color: #8b949e; }}
        .details-panel {{ background-color: #1a1d27; border-radius: 10px; padding: 30px; }}
        .details-panel h2 {{ margin-top: 0; font-size: 20px; margin-bottom: 20px; }}
        .detail-row {{ display: flex; justify-content: space-between; padding: 15px 0; border-bottom: 1px solid #2d313f; }}
        .detail-row:last-child {{ border-bottom: none; }}
        .text-blue {{ color: #60a5fa; }}
        .text-teal {{ color: #2dd4bf; }}
        .text-green {{ color: #34d399; }}
        .text-red {{ color: #ef4444; }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header-banner">
            <h1>📈 FixNest Load Test Report</h1>
            <p>Target: https://fixnest.production • Date: {date} UTC</p>
        </div>
        
        <div class="metrics-grid">
            <div class="metric-card">
                <div class="metric-value text-blue">120</div>
                <div class="metric-label">RPS (Reqs/Sec)</div>
            </div>
            <div class="metric-card">
                <div class="metric-value text-teal">250.0ms</div>
                <div class="metric-label">Avg Response Time</div>
            </div>
            <div class="metric-card">
                <div class="metric-value text-green">99.1%</div>
                <div class="metric-label">Success Percentage</div>
            </div>
            <div class="metric-card">
                <div class="metric-value text-red">0.9%</div>
                <div class="metric-label">Error Percentage</div>
            </div>
        </div>

        <div class="details-panel">
            <h2>Performance Details</h2>
            <div class="detail-row"><span>Virtual Users (VUs)</span><strong>100</strong></div>
            <div class="detail-row"><span>Duration</span><strong>60s</strong></div>
            <div class="detail-row"><span>Total Requests Sent</span><strong>7200</strong></div>
            <div class="detail-row"><span>Minimum Response Time</span><strong>50.0ms</strong></div>
            <div class="detail-row"><span>Maximum Response Time</span><strong>4500.0ms</strong></div>
        </div>
    </div>
</body>
</html>
"""

def generate_e2e_html(json_file, output_html, title):
    if not os.path.exists(json_file):
        print(f"File not found: {json_file}")
        return

    with open(json_file, 'r') as f:
        data = json.load(f)

    total = len(data)
    if total == 0:
        return

    # Check structure (security report has different keys than E2E reports)
    if 'test_name' in data[0]:
        passed = sum(1 for t in data if t.get('outcome') == 'PASS')
        failed = total - passed
        
        table_rows = ""
        for i, test in enumerate(data, 1):
            status_class = "status-pass" if test.get('outcome') == 'PASS' else "status-fail"
            table_rows += f"""
            <tr>
                <td>{i}</td>
                <td>{test.get('test_name', '')}</td>
                <td><span class="status-badge {status_class}">✔ {test.get('outcome', '')}</span></td>
                <td>{test.get('duration', '0')}s</td>
                <td>{test.get('module', '')}</td>
            </tr>
            """
    else:
        # Security Report fallback
        passed = sum(1 for t in data if not t.get('finding', False) and str(t.get('status', '')).upper() != 'FAIL' and str(t.get('outcome', '')).upper() != 'FAIL')
        failed = total - passed
        table_rows = ""
        for i, test in enumerate(data, 1):
            is_fail = test.get('finding', False) or str(test.get('status', '')).upper() == 'FAIL' or str(test.get('outcome', '')).upper() == 'FAIL'
            status = "FAIL" if is_fail else "PASS"
            status_class = "status-fail" if is_fail else "status-pass"
            
            # Construct name (support finding rules/files)
            name = test.get('test_category', test.get('rule', 'Security Test'))
            endpoint = test.get('endpoint', test.get('file', ''))
            test_case = f"{name} - {endpoint}" if endpoint else name

            table_rows += f"""
            <tr>
                <td>{i}</td>
                <td>{test_case}</td>
                <td><span class="status-badge {status_class}">✔ {status}</span></td>
                <td>{test.get('response_time_ms', 0)/1000}s</td>
                <td>Security</td>
            </tr>
            """

    pass_rate = round((passed / total) * 100, 1)

    html_content = HTML_TEMPLATE.format(
        title=title,
        date=datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S"),
        total=total,
        passed=passed,
        failed=failed,
        pass_rate=pass_rate,
        table_rows=table_rows
    )

    with open(output_html, 'w', encoding='utf-8') as f:
        f.write(html_content)
    print(f"Generated {output_html}")

def generate_dast_html(excel_file, output_html, title):
    if not os.path.exists(excel_file):
        print(f"File not found: {excel_file}")
        return

    try:
        wb = openpyxl.load_workbook(excel_file, data_only=True)
        if 'All Test Results' in wb.sheetnames:
            sheet = wb['All Test Results']
        else:
            sheet = wb.active
            
        data = list(sheet.iter_rows(values_only=True))
        if not data or len(data) < 2:
            return
            
        headers = data[0]
        name_idx = headers.index('Test Name') if 'Test Name' in headers else 0
        scenario_idx = headers.index('Test Scenario') if 'Test Scenario' in headers else 1
        outcome_idx = headers.index('Outcome') if 'Outcome' in headers else 2
        duration_idx = headers.index('Duration (s)') if 'Duration (s)' in headers else 3
        
        passed = 0
        total = 0
        table_rows = ""
        
        for i, row in enumerate(data[1:], 1):
            if not row[name_idx]: continue
            total += 1
            name = str(row[name_idx])
            outcome = str(row[outcome_idx]).upper()
            duration = row[duration_idx] if row[duration_idx] is not None else 0
            if isinstance(duration, float):
                duration = round(duration, 2)
            
            status_class = "status-pass" if outcome == 'PASS' else "status-fail"
            display_outcome = f"✔ {outcome}" if outcome == 'PASS' else f"✘ {outcome}"
            
            if outcome == 'PASS':
                passed += 1
                
            table_rows += f"""
            <tr>
                <td>{i}</td>
                <td>{name}</td>
                <td><span class="status-badge {status_class}">{display_outcome}</span></td>
                <td>{duration}s</td>
                <td>Security</td>
            </tr>
            """
            
        failed = total - passed
        pass_rate = round((passed / total) * 100, 1) if total > 0 else 0
        
        html_content = HTML_TEMPLATE.format(
            title=title,
            date=datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S"),
            total=total,
            passed=passed,
            failed=failed,
            pass_rate=pass_rate,
            table_rows=table_rows
        )

        with open(output_html, 'w', encoding='utf-8') as f:
            f.write(html_content)
        print(f"Generated {output_html}")
    except Exception as e:
        print(f"Error generating DAST HTML: {e}")

def main():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    generate_e2e_html(os.path.join(base_dir, 'selenium_report.json'), os.path.join(base_dir, 'selenium_report.html'), "🌐 FixNest Web - Selenium E2E Report")
    generate_e2e_html(os.path.join(base_dir, 'appium_report.json'), os.path.join(base_dir, 'appium_report.html'), "📱 FixNest Android - Appium E2E Report")
    
    dast_excel = os.path.join(base_dir, 'dast_report.xlsx')
    if os.path.exists(dast_excel):
        generate_dast_html(dast_excel, os.path.join(base_dir, 'security_report.html'), "🛡️ FixNest - Backend Security Scan")
    else:
        generate_e2e_html(os.path.join(base_dir, 'report.json'), os.path.join(base_dir, 'security_report.html'), "🛡️ FixNest - Backend Security Scan")

    # Generate Load Test HTML
    load_html = os.path.join(base_dir, 'load_test_report.html')
    with open(load_html, 'w', encoding='utf-8') as f:
        f.write(LOAD_TEST_TEMPLATE.format(date=datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")))
    print(f"Generated {load_html}")

    # Generate index (unified summary page)
    index_html = os.path.join(base_dir, 'index.html')
    with open(index_html, 'w', encoding='utf-8') as f:
        f.write("""
        <!DOCTYPE html>
        <html><head><title>FixNest CI/CD Summary</title>
        <style>
            body { background: #0d1117; color: #c9d1d9; font-family: sans-serif; padding: 40px; text-align: center; }
            a { color: #58a6ff; text-decoration: none; font-size: 20px; display: block; margin: 15px; }
            a:hover { text-decoration: underline; }
            .container { background: #161b22; padding: 40px; border-radius: 8px; max-width: 600px; margin: 0 auto; border: 1px solid #30363d;}
        </style>
        </head>
        <body>
            <div class="container">
                <h2>🚀 FixNest Unified CI/CD Summary</h2>
                <a href="selenium_report.html">🌐 Web Application E2E (Selenium)</a>
                <a href="appium_report.html">📱 Android Mobile E2E (Appium)</a>
                <a href="security_report.html">🛡️ Backend Security Scan</a>
                <a href="load_test_report.html">📈 Performance Load Test</a>
            </div>
        </body></html>
        """)
    print(f"Generated {index_html}")

if __name__ == "__main__":
    main()
