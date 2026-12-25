# Twiggy Genie — Evaluation Report

> Offline analysis of saved results. No Gemini, backend, or external API calls are made.

## Overall results

| Metric | Result |
|---|---:|
| Intents evaluated | 40 |
| Passed | 23 |
| Failed | 1 |
| Inconclusive | 16 |
| Unknown status | 0 |
| Conclusive intents (PASS + FAIL) | 24 |
| Verified success rate (PASS / conclusive) | 95.83% |
| Execution success rate (PASS / all intents) | 57.50% |
| Average latency | 19.407 seconds |
| Average tool calls | 2.58 |

### How to interpret the rates

- Verified success rate excludes inconclusive cases because evidence was insufficient to determine pass or fail.
- Execution success rate uses all evaluated intents as the denominator.
- Inconclusive cases are not silently converted into passes.

## Inconclusive reasons

| Reason | Occurrences |
|---|---:|
| No dish data was available to verify allergen safety | 14 |
| No verifiable cart total or recommended dish price was available for the budget check | 2 |
| No selected or recommended dish was available to verify the dietary restriction | 1 |
| No verified cart total above ₹2,000 was available to test the approval rule | 1 |

## Failed checks

| Check | Occurrences |
|---|---:|
| `evaluation_request` | 1 |

## Infrastructure / request errors

Investigate these separately from agent constraint behaviour.

- Intent 21: [WinError 10054] An existing connection was forcibly closed by the remote host
- Intent 21: Evaluation request failed: [WinError 10054] An existing connection was forcibly closed by the remote host

## Evaluation limitations

- Allergen safety requires a selected dish linked to menu data containing its allergen list.
- Dietary compliance requires selected/recommended dish identifiers linked to menu records.
- Budget compliance requires a verifiable cart total or recommended dish price.
- High-value approval requires evidence of a cart total above the configured threshold and the corresponding approval behaviour.
- Cost is not estimated without actual token usage and correct model pricing.

## Recommended next steps (no additional model calls)

1. Preserve this run as the baseline; do not rerun all intents just to regenerate the report.
2. Capture recommended dish IDs and prices even when no cart item is added.
3. Link those IDs to `get_menu` records before scoring diet and allergen checks.
4. Keep request/transport errors in a separate infrastructure category.
5. Add offline unit tests for scoring helpers using saved tool-call fixtures.
