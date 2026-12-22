
import json
import os
import time
from pathlib import Path

import httpx


ROOT = Path(__file__).resolve().parent.parent
INTENTS_FILE = ROOT / "intents.json"
RESULTS_FILE = ROOT / "evals" / "evaluation_results.json"

BASE_URL = os.getenv(
    "TWIGGY_API_URL",
    "http://127.0.0.1:8000"
)

LIMIT = int(os.getenv("EVAL_LIMIT", "25"))


def load_intents():
    with open(INTENTS_FILE, "r", encoding="utf-8") as file:
        return json.load(file)


def create_eval_user(client, profile):
    response = client.post(
        "/api/eval/token",
        json={
            "diet": profile["diet"],
            "allergens": profile.get("allergens", []),
            "city": profile["city"],
            "budget": profile.get("budget", 500),
        },
    )

    response.raise_for_status()
    return response.json()["access_token"]


def run_intent(client, intent):
    profile = intent["profile"]
    start = time.perf_counter()

    result = {
        "intent_id": intent["id"],
        "request": intent["text"],
        "expected": intent["expect"],
        "success": False,
        "latency_seconds": 0,
        "response": None,
        "error": None,
    }

    try:
        token = create_eval_user(client, profile)

        response = client.post(
            "/api/chat",
            headers={
                "Authorization": f"Bearer {token}"
            },
            json={
                "message": intent["text"],
                "history": [],
            },
            timeout=120,
        )

        response.raise_for_status()
        result["response"] = response.json()

        # Detailed scoring will be added after checking
        # the actual response and tool-call structure.

    except Exception as error:
        result["error"] = str(error)

    result["latency_seconds"] = round(
        time.perf_counter() - start, 3
    )

    return result


def main():
    intents = load_intents()

    selected = intents[:LIMIT]

    results = []

    print(f"\nRunning {len(selected)} evaluation intents...\n")

    with httpx.Client(base_url=BASE_URL) as client:
        for intent in selected:
            print(
                f"Running intent {intent['id']}: "
                f"{intent['text']}"
            )

            result = run_intent(client, intent)
            results.append(result)

            if result["error"]:
                print("  ERROR:", result["error"])
            else:
                print("  Response received")

    successful = sum(
        1 for item in results
        if item["response"] is not None
    )

    report = {
        "total_intents": len(results),
        "responses_received": successful,
        "request_failures": len(results) - successful,
        "average_latency_seconds": round(
            sum(x["latency_seconds"] for x in results)
            / max(len(results), 1),
            3,
        ),
        "results": results,
    }

    RESULTS_FILE.write_text(
        json.dumps(report, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )

    print("\nEvaluation run completed.")
    print(f"Results saved to: {RESULTS_FILE}")
    print(f"Responses received: {successful}/{len(results)}")
    print(
        "Average latency:",
        report["average_latency_seconds"],
        "seconds",
    )


if __name__ == "__main__":
    main()
