"""Evaluate the CIVICLENS n8n intake pipeline against labeled test images.

Usage:
    1. Place test images referenced in `tests/labels.csv` inside `tests/images/`.
    2. Install dependencies (if not already available):
           pip install httpx matplotlib
       (or run with uv: `uv run --with httpx --with matplotlib python tests/evaluate.py`)
    3. Export the n8n intake webhook URL:
           export N8N_TEST_WEBHOOK="http://localhost:5678/webhook-test/civiclens-intake"
    4. Run the evaluation from the repository root:
           python tests/evaluate.py

Optional CLI flags:
    --labels PATH       Path to labels CSV (default: tests/labels.csv)
    --images-dir PATH   Directory containing test images (default: tests/images)
    --output-dir PATH   Directory for results.csv and confusion.png (default: tests)
    --timeout SECONDS   Per-request HTTP timeout in seconds (default: 60)

CSV schema (`tests/labels.csv`):
    filename,expected_category,expected_department,lat,lng,duplicate_group
    - `duplicate_group` is optional. When multiple rows share a non-empty
      `duplicate_group`, the first occurrence is treated as the original report
      (`expected_duplicate=False`) and subsequent occurrences as duplicates
      (`expected_duplicate=True`).

Outputs:
    - Prints a formatted per-sample table and summary metrics to stdout.
    - Writes `<output-dir>/results.csv` with per-sample predictions and latencies.
    - Writes `<output-dir>/confusion.png` with the category confusion matrix.
"""

from __future__ import annotations

import argparse
import csv
import mimetypes
import os
from pathlib import Path
import sys
import time
from typing import Any

import httpx
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt


TESTS_DIR = Path(__file__).resolve().parent


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Evaluate CIVICLENS n8n intake webhook accuracy and latency."
    )
    parser.add_argument(
        "--labels",
        type=Path,
        default=TESTS_DIR / "labels.csv",
        help="Path to labels CSV file (default: tests/labels.csv)",
    )
    parser.add_argument(
        "--images-dir",
        type=Path,
        default=TESTS_DIR / "images",
        help="Directory containing test images (default: tests/images)",
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=TESTS_DIR,
        help="Directory to write results.csv and confusion.png (default: tests)",
    )
    parser.add_argument(
        "--timeout",
        type=float,
        default=60.0,
        help="HTTP request timeout in seconds (default: 60)",
    )
    return parser.parse_args()


def _norm(value: Any) -> str:
    return str(value or "").strip().lower()


def _parse_bool(value: Any) -> bool:
    if isinstance(value, bool):
        return value
    return str(value or "").strip().lower() in {"1", "true", "yes", "y"}


def load_labels(labels_path: Path) -> list[dict[str, Any]]:
    if not labels_path.exists():
        raise FileNotFoundError(f"Labels file not found: {labels_path}")

    rows: list[dict[str, Any]] = []
    seen_groups: set[str] = set()

    with labels_path.open("r", newline="", encoding="utf-8") as handle:
        reader = csv.DictReader(handle)
        required = {"filename", "expected_category", "expected_department", "lat", "lng"}
        fieldnames = set(reader.fieldnames or [])
        missing = required - fieldnames
        if missing:
            raise ValueError(
                f"Missing required column(s) in {labels_path}: {sorted(missing)}"
            )

        for row in reader:
            filename = (row.get("filename") or "").strip()
            if not filename:
                continue
            dup_group = (row.get("duplicate_group") or "").strip()
            expected_duplicate = False
            if dup_group:
                if dup_group in seen_groups:
                    expected_duplicate = True
                else:
                    seen_groups.add(dup_group)

            rows.append(
                {
                    "filename": filename,
                    "expected_category": (row.get("expected_category") or "").strip(),
                    "expected_department": (row.get("expected_department") or "").strip(),
                    "lat": (row.get("lat") or "").strip(),
                    "lng": (row.get("lng") or "").strip(),
                    "duplicate_group": dup_group,
                    "expected_duplicate": expected_duplicate,
                }
            )

    if not rows:
        raise ValueError(f"No evaluation rows found in {labels_path}")
    return rows


def send_sample(
    client: httpx.Client,
    webhook_url: str,
    image_path: Path,
    lat: str,
    lng: str,
) -> tuple[dict[str, Any], float, int | None, str]:
    if not image_path.exists():
        return {}, 0.0, None, f"Image file not found: {image_path}"

    mime_type, _ = mimetypes.guess_type(image_path.name)
    content_type = mime_type or "application/octet-stream"

    start = time.perf_counter()
    try:
        with image_path.open("rb") as img_file:
            files = {"image": (image_path.name, img_file, content_type)}
            data = {"lat": str(lat), "lng": str(lng)}
            response = client.post(webhook_url, data=data, files=files)
        elapsed_ms = (time.perf_counter() - start) * 1000.0
        if response.status_code >= 400:
            return (
                {},
                elapsed_ms,
                response.status_code,
                f"HTTP {response.status_code}: {response.text[:200]}",
            )
        payload = response.json()
        if not isinstance(payload, dict):
            return (
                {},
                elapsed_ms,
                response.status_code,
                "Response JSON is not an object",
            )
        return payload, elapsed_ms, response.status_code, ""
    except Exception as exc:  # noqa: BLE001
        elapsed_ms = (time.perf_counter() - start) * 1000.0
        return {}, elapsed_ms, None, str(exc)


def compute_metrics(results: list[dict[str, Any]]) -> dict[str, Any]:
    total = len(results)
    successful = [r for r in results if not r["error"]]

    cat_correct = sum(1 for r in successful if r["category_match"])
    dept_correct = sum(1 for r in successful if r["department_match"])

    tp = sum(
        1
        for r in successful
        if r["expected_duplicate"] and r["predicted_duplicate"]
    )
    fp = sum(
        1
        for r in successful
        if not r["expected_duplicate"] and r["predicted_duplicate"]
    )
    fn = sum(
        1
        for r in successful
        if r["expected_duplicate"] and not r["predicted_duplicate"]
    )

    precision = (tp / (tp + fp)) if (tp + fp) > 0 else None
    recall = (tp / (tp + fn)) if (tp + fn) > 0 else None

    latencies = [r["latency_ms"] for r in results if r["latency_ms"] > 0]
    avg_latency_ms = (sum(latencies) / len(latencies)) if latencies else 0.0

    return {
        "total": total,
        "successful": len(successful),
        "errors": total - len(successful),
        "classification_accuracy": (cat_correct / total) if total else 0.0,
        "routing_accuracy": (dept_correct / total) if total else 0.0,
        "dup_tp": tp,
        "dup_fp": fp,
        "dup_fn": fn,
        "dup_precision": precision,
        "dup_recall": recall,
        "avg_latency_ms": avg_latency_ms,
    }


def print_report(results: list[dict[str, Any]], metrics: dict[str, Any]) -> None:
    headers = [
        "File",
        "Exp Cat",
        "Pred Cat",
        "Exp Dept",
        "Pred Dept",
        "Dup (E/P)",
        "Latency",
        "Result",
    ]
    table_rows = []
    for r in results:
        status = "ERR" if r["error"] else ("OK" if (r["category_match"] and r["department_match"]) else "MISS")
        table_rows.append(
            [
                r["filename"],
                r["expected_category"],
                r["predicted_category"] or "-",
                r["expected_department"],
                r["predicted_department"] or "-",
                f"{'Y' if r['expected_duplicate'] else 'N'}/{'Y' if r['predicted_duplicate'] else 'N'}",
                f"{r['latency_ms']:.1f} ms",
                status,
            ]
        )

    widths = [
        max(len(h), *(len(row[i]) for row in table_rows))
        for i, h in enumerate(headers)
    ]

    def fmt_row(cols: list[str]) -> str:
        return " | ".join(col.ljust(widths[i]) for i, col in enumerate(cols))

    sep = "-+-".join("-" * w for w in widths)
    print()
    print(fmt_row(headers))
    print(sep)
    for row in table_rows:
        print(fmt_row(row))

    prec_str = (
        f"{metrics['dup_precision'] * 100:.1f}%"
        if metrics["dup_precision"] is not None
        else "N/A (no predicted duplicates)"
    )
    rec_str = (
        f"{metrics['dup_recall'] * 100:.1f}%"
        if metrics["dup_recall"] is not None
        else "N/A (no expected duplicates)"
    )

    print("\nSummary Metrics")
    print("---------------")
    print(f"Samples evaluated       : {metrics['total']} (ok: {metrics['successful']}, errors: {metrics['errors']})")
    print(f"Classification accuracy : {metrics['classification_accuracy'] * 100:.1f}%")
    print(f"Routing accuracy        : {metrics['routing_accuracy'] * 100:.1f}%")
    print(f"Duplicate precision     : {prec_str} (TP={metrics['dup_tp']}, FP={metrics['dup_fp']})")
    print(f"Duplicate recall        : {rec_str} (TP={metrics['dup_tp']}, FN={metrics['dup_fn']})")
    print(f"Average latency         : {metrics['avg_latency_ms']:.1f} ms")


def save_results_csv(results: list[dict[str, Any]], output_path: Path) -> None:
    fieldnames = [
        "filename",
        "expected_category",
        "predicted_category",
        "category_match",
        "expected_department",
        "predicted_department",
        "department_match",
        "duplicate_group",
        "expected_duplicate",
        "predicted_duplicate",
        "ticket_id",
        "ticket_status",
        "http_status",
        "latency_ms",
        "error",
    ]
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with output_path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=fieldnames)
        writer.writeheader()
        for row in results:
            writer.writerow({key: row.get(key, "") for key in fieldnames})


def save_confusion_matrix(results: list[dict[str, Any]], output_path: Path) -> None:
    expected_vals = [r["expected_category"] or "unknown" for r in results]
    predicted_vals = [r["predicted_category"] or "error/missing" for r in results]
    labels = sorted(set(expected_vals) | set(predicted_vals))
    index = {label: i for i, label in enumerate(labels)}

    matrix = [[0 for _ in labels] for _ in labels]
    for exp, pred in zip(expected_vals, predicted_vals):
        matrix[index[exp]][index[pred]] += 1

    fig, ax = plt.subplots(figsize=(max(6, len(labels) * 1.3), max(5, len(labels) * 1.1)))
    im = ax.imshow(matrix, cmap="Blues", aspect="auto")
    fig.colorbar(im, ax=ax, label="Count")

    ax.set_xticks(range(len(labels)), labels=labels, rotation=30, ha="right")
    ax.set_yticks(range(len(labels)), labels=labels)
    ax.set_xlabel("Predicted Category")
    ax.set_ylabel("Expected Category")
    ax.set_title("CIVICLENS Category Confusion Matrix")

    max_val = max((max(row) for row in matrix), default=0)
    threshold = max_val / 2.0
    for i in range(len(labels)):
        for j in range(len(labels)):
            val = matrix[i][j]
            ax.text(
                j,
                i,
                str(val),
                ha="center",
                va="center",
                color="white" if val > threshold else "black",
                fontweight="bold",
            )

    fig.tight_layout()
    output_path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(output_path, dpi=150)
    plt.close(fig)


def main() -> int:
    args = parse_args()
    webhook_url = os.getenv("N8N_TEST_WEBHOOK", "").strip()
    if not webhook_url:
        print(
            "Error: N8N_TEST_WEBHOOK environment variable is not set.\n"
            "Set it to your n8n intake webhook URL, e.g.:\n"
            "  export N8N_TEST_WEBHOOK=\"http://localhost:5678/webhook-test/civiclens-intake\"",
            file=sys.stderr,
        )
        return 1

    try:
        samples = load_labels(args.labels)
    except Exception as exc:  # noqa: BLE001
        print(f"Error loading labels: {exc}", file=sys.stderr)
        return 1

    results: list[dict[str, Any]] = []
    with httpx.Client(timeout=args.timeout) as client:
        for sample in samples:
            image_path = args.images_dir / sample["filename"]
            payload, latency_ms, http_status, error = send_sample(
                client=client,
                webhook_url=webhook_url,
                image_path=image_path,
                lat=sample["lat"],
                lng=sample["lng"],
            )

            pred_cat = str(
                payload.get("category") or payload.get("predicted_category") or ""
            ).strip()
            pred_dept = str(
                payload.get("department") or payload.get("predicted_department") or ""
            ).strip()
            pred_dup = _parse_bool(payload.get("is_duplicate"))

            cat_match = bool(not error and _norm(pred_cat) == _norm(sample["expected_category"]))
            dept_match = bool(
                not error and _norm(pred_dept) == _norm(sample["expected_department"])
            )

            results.append(
                {
                    "filename": sample["filename"],
                    "expected_category": sample["expected_category"],
                    "predicted_category": pred_cat,
                    "category_match": cat_match,
                    "expected_department": sample["expected_department"],
                    "predicted_department": pred_dept,
                    "department_match": dept_match,
                    "duplicate_group": sample["duplicate_group"],
                    "expected_duplicate": sample["expected_duplicate"],
                    "predicted_duplicate": pred_dup,
                    "ticket_id": payload.get("ticket_id", ""),
                    "ticket_status": payload.get("ticket_status")
                    or payload.get("status")
                    or "",
                    "http_status": http_status or "",
                    "latency_ms": round(latency_ms, 2),
                    "error": error,
                }
            )

    metrics = compute_metrics(results)
    print_report(results, metrics)

    results_csv = args.output_dir / "results.csv"
    confusion_png = args.output_dir / "confusion.png"
    save_results_csv(results, results_csv)
    save_confusion_matrix(results, confusion_png)
    print(f"\nSaved results to {results_csv}")
    print(f"Saved confusion matrix to {confusion_png}")

    return 0 if metrics["errors"] == 0 else 2


if __name__ == "__main__":
    raise SystemExit(main())
