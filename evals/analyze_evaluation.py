import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent
RESULTS_FILE = ROOT / "evaluation_results.json"
REPORT_FILE = ROOT / "evaluation_report.md"


def main():
    if not RESULTS_FILE.exists():
        raise FileNotFoundError(
            f"Could not find {RESULTS_FILE}. Place this script beside "
            "evaluation_results.json, then run it again."
        )

    data = json.loads(RESULTS_FILE.read_text(encoding="utf-8"))
    rows = data.get("results", [])
    if not isinstance(rows, list) or not rows:
        raise ValueError("The JSON file does not contain a non-empty 'results' list.")

    counts = Counter(str(row.get("status", "UNKNOWN")).upper() for row in rows)
    total = len(rows)
    passed, failed, inconclusive = counts["PASS"], counts["FAIL"], counts["INCONCLUSIVE"]
    conclusive = passed + failed

    latencies = [float(r["latency_seconds"]) for r in rows
                 if isinstance(r.get("latency_seconds"), (int, float))]
    tool_calls = [int(r["tool_call_count"]) for r in rows
                  if isinstance(r.get("tool_call_count"), (int, float))]

    reasons, failed_checks = Counter(), Counter()
    infra_errors = []
    for row in rows:
        for reason in row.get("inconclusive_reasons", []) or []:
            reasons[str(reason)] += 1
        for check in row.get("failed_checks", []) or []:
            failed_checks[str(check)] += 1
        err = row.get("error")
        if err:
            infra_errors.append((row.get("intent_id", "?"), str(err)))
        for item in row.get("constraint_violations", []) or []:
            if "evaluation request failed" in str(item).lower():
                pair = (row.get("intent_id", "?"), str(item))
                if pair not in infra_errors:
                    infra_errors.append(pair)

    def pct(n, d):
        return f"{100 * n / d:.2f}%" if d else "N/A"

    lines = [
        "# Twiggy Genie — Evaluation Report",
        "",
        "> Offline analysis of saved results. No Gemini, backend, or external API calls are made.",
        "",
        "## Overall results",
        "",
        "| Metric | Result |",
        "|---|---:|",
        f"| Intents evaluated | {total} |",
        f"| Passed | {passed} |",
        f"| Failed | {failed} |",
        f"| Inconclusive | {inconclusive} |",
        f"| Unknown status | {total - passed - failed - inconclusive} |",
        f"| Conclusive intents (PASS + FAIL) | {conclusive} |",
        f"| Verified success rate (PASS / conclusive) | {pct(passed, conclusive)} |",
        f"| Execution success rate (PASS / all intents) | {pct(passed, total)} |",
    ]
    if latencies:
        lines.append(f"| Average latency | {sum(latencies) / len(latencies):.3f} seconds |")
    if tool_calls:
        lines.append(f"| Average tool calls | {sum(tool_calls) / len(tool_calls):.2f} |")

    lines += [
        "",
        "### How to interpret the rates",
        "",
        "- Verified success rate excludes inconclusive cases because evidence was insufficient to determine pass or fail.",
        "- Execution success rate uses all evaluated intents as the denominator.",
        "- Inconclusive cases are not silently converted into passes.",
        "",
        "## Inconclusive reasons",
        "",
    ]
    if reasons:
        lines += ["| Reason | Occurrences |", "|---|---:|"]
        for reason, count in reasons.most_common():
            lines.append("| " + reason.replace("|", "\\|") + f" | {count} |")
    else:
        lines.append("No inconclusive reasons were recorded.")

    lines += ["", "## Failed checks", ""]
    if failed_checks:
        lines += ["| Check | Occurrences |", "|---|---:|"]
        for check, count in failed_checks.most_common():
            lines.append(f"| `{check}` | {count} |")
    else:
        lines.append("No failed checks were recorded.")

    lines += ["", "## Infrastructure / request errors", ""]
    if infra_errors:
        lines.append("Investigate these separately from agent constraint behaviour.")
        lines.append("")
        for intent_id, message in infra_errors:
            lines.append(f"- Intent {intent_id}: {message}")
    else:
        lines.append("No request-level infrastructure errors were identified in the saved rows.")

    lines += [
        "",
        "## Evaluation limitations",
        "",
        "- Allergen safety requires a selected dish linked to menu data containing its allergen list.",
        "- Dietary compliance requires selected/recommended dish identifiers linked to menu records.",
        "- Budget compliance requires a verifiable cart total or recommended dish price.",
        "- High-value approval requires evidence of a cart total above the configured threshold and the corresponding approval behaviour.",
        "- Cost is not estimated without actual token usage and correct model pricing.",
        "",
        "## Recommended next steps (no additional model calls)",
        "",
        "1. Preserve this run as the baseline; do not rerun all intents just to regenerate the report.",
        "2. Capture recommended dish IDs and prices even when no cart item is added.",
        "3. Link those IDs to `get_menu` records before scoring diet and allergen checks.",
        "4. Keep request/transport errors in a separate infrastructure category.",
        "5. Add offline unit tests for scoring helpers using saved tool-call fixtures.",
        "",
    ]
    REPORT_FILE.write_text("\n".join(lines), encoding="utf-8")
    print(f"Read: {RESULTS_FILE}")
    print(f"Report written: {REPORT_FILE}")
    print(f"Intents: {total}; PASS: {passed}; FAIL: {failed}; INCONCLUSIVE: {inconclusive}")
    print(f"Verified success rate: {pct(passed, conclusive)}")
    print(f"Execution success rate: {pct(passed, total)}")


if __name__ == "__main__":
    main()
