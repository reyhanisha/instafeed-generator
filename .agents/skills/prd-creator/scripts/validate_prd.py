#!/usr/bin/env python3
"""
PRD Validation Tool
Validates Product Requirement Documents against Antigravity architectural, design,
and execution-readiness standards.
"""

import sys
import os
import re
import argparse
import json

REQUIRED_SECTIONS = [
    ("Executive Summary & Problem Statement", [r"#+\s*(1\b|Executive Summary|Problem Statement)"]),
    ("Target Users & Personas", [r"#+\s*(2\b|Target Users|Personas|Actors)"]),
    ("Functional Requirements & User Journeys", [r"#+\s*(3\b|Functional Requirements|User Journeys|Features)"]),
    ("UI/UX & Design Specifications", [r"#+\s*(4\b|UI/UX|Design Specification|Design System)"]),
    ("Technical Architecture & Spikes", [r"#+\s*(5\b|Technical Architecture|System Design|Technical Spike)"]),
    ("Edge Cases, Security & Non-Functional", [r"#+\s*(6\b|Edge Cases|Security|Non-Functional Requirements)"]),
    ("Execution Plan & Verification Hooks", [r"#+\s*(7\b|Execution Plan|Verification Hooks|Definition of Done)"]),
]

DESIGN_INTEGRATION_CHECKS = [
    ("Design System / Token Specification", r"(ui-ux-pro-max|tokens|color-paper|palette|font-family|typography)"),
    ("Anti-Slop / Macrostructure Specification", r"(hallmark|macrostructure|bento|workbench|marquee|stat-led|editorial|modern-minimal)"),
    ("Interactive Component States (8 States)", r"(hover|focus|active|disabled|loading|error|success)"),
]

EXECUTION_INTEGRATION_CHECKS = [
    ("Verification Commands (run_command)", r"(run_command|verification command|exit code 0|php artisan test|npm test)"),
    ("Model Routing & Subagent Allocation", r"(deep-reasoner|fast-worker|gatekeeper|gemini pro|model:\s*['\"]?(pro|flash)['\"]?)"),
    ("Plan / Goal Execution Traceability", r"(\/plan|\/teamwork|\/goal|blast radius|rollback)"),
]

def analyze_prd(file_path):
    if not os.path.exists(file_path):
        print(f"Error: File not found: {file_path}", file=sys.stderr)
        return False, 0, ["File does not exist."]

    with open(file_path, "r", encoding="utf-8") as f:
        content = f.read()

    issues = []
    score = 100

    # 1. Section presence check
    for name, patterns in REQUIRED_SECTIONS:
        found = False
        for pat in patterns:
            if re.search(pat, content, re.IGNORECASE):
                found = True
                break
        if not found:
            issues.append(f"Missing required section: '{name}'")
            score -= 10

    # 2. Design integration check (/ui-ux-pro-max & /hallmark)
    for name, pattern in DESIGN_INTEGRATION_CHECKS:
        if not re.search(pattern, content, re.IGNORECASE):
            issues.append(f"Incomplete Design Integration: Missing {name}")
            score -= 5

    # 3. Execution integration check (/plan, /teamwork, /boost, /goal)
    for name, pattern in EXECUTION_INTEGRATION_CHECKS:
        if not re.search(pattern, content, re.IGNORECASE):
            issues.append(f"Incomplete Execution Integration: Missing {name}")
            score -= 5

    # 4. Anti-Pattern / Slop Check
    slop_metrics = re.findall(r"(trusted by \d+k\+|10x faster|\+?\d{2,3}%\s+conversion)", content, re.IGNORECASE)
    if slop_metrics:
        issues.append(f"Found fabricated generic metric slop: {slop_metrics[:2]}")
        score -= 5

    passed = score >= 75 and len([i for i in issues if "Missing required section" in i]) == 0
    return passed, max(0, score), issues

def main():
    parser = argparse.ArgumentParser(description="Validate Antigravity PRD Quality & Readiness")
    parser.add_argument("file", help="Path to PRD markdown file")
    parser.add_argument("--json", action="store_true", help="Output results in JSON format")
    args = parser.parse_args()

    passed, score, issues = analyze_prd(args.file)

    if args.json:
        result = {
            "file": args.file,
            "passed": passed,
            "score": score,
            "issues": issues,
            "status": "READY_FOR_PLAN" if passed else "REVISION_REQUIRED"
        }
        print(json.dumps(result, indent=2))
    else:
        print(f"\n==========================================")
        print(f" Antigravity PRD Validation Report")
        print(f" Target: {args.file}")
        print(f" Score:  {score}/100 - Status: {'[PASS] READY' if passed else '[FAIL] NEEDS REVISION'}")
        print(f"==========================================")
        if issues:
            print("\nIssues Identified:")
            for idx, issue in enumerate(issues, 1):
                print(f"  {idx}. {issue}")
        else:
            print("\nAll structural, architectural, design, and execution checks passed!")
        print("==========================================\n")

    sys.exit(0 if passed else 1)

if __name__ == "__main__":
    main()
