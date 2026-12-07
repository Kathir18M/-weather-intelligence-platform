"""Export service for saved weather records (JSON, CSV, XML, Markdown, PDF)."""

import csv
from datetime import date, datetime, timezone
import io
import json
from xml.etree import ElementTree as ET

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.exceptions import InvalidQueryError
from app.models.weather_record import WeatherRecord


def fetch_records_for_export(
    db: Session,
    location_name: str | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
) -> list[WeatherRecord]:
    """Query saved weather records matching optional export filters."""
    if start_date and end_date and start_date > end_date:
        raise InvalidQueryError("start_date must be on or before end_date.")

    filters = []
    if location_name and location_name.strip():
        filters.append(
            WeatherRecord.location_name.ilike(f"%{location_name.strip()}%")
        )
    if start_date is not None:
        filters.append(WeatherRecord.start_date >= start_date)
    if end_date is not None:
        filters.append(WeatherRecord.end_date <= end_date)

    stmt = (
        select(WeatherRecord)
        .where(*filters)
        .order_by(desc(WeatherRecord.created_at), desc(WeatherRecord.id))
    )
    return list(db.execute(stmt).scalars().all())


def _record_to_dict(record: WeatherRecord) -> dict:
    return {
        "id": record.id,
        "location_name": record.location_name,
        "country": record.country,
        "latitude": record.latitude,
        "longitude": record.longitude,
        "start_date": record.start_date.isoformat(),
        "end_date": record.end_date.isoformat(),
        "weather_data": record.weather_data,
        "created_at": record.created_at.isoformat() if record.created_at else None,
        "updated_at": record.updated_at.isoformat() if record.updated_at else None,
    }


def export_records_json(records: list[WeatherRecord]) -> bytes:
    """Serialize weather records to formatted JSON bytes."""
    payload = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "record_count": len(records),
        "records": [_record_to_dict(r) for r in records],
    }
    return json.dumps(payload, indent=2).encode("utf-8")


def export_records_csv(records: list[WeatherRecord]) -> bytes:
    """Serialize weather records to CSV bytes."""
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "id",
            "location_name",
            "country",
            "latitude",
            "longitude",
            "start_date",
            "end_date",
            "temperature_c",
            "weather_description",
            "created_at",
        ]
    )
    for r in records:
        current = (r.weather_data or {}).get("current") or {}
        writer.writerow(
            [
                r.id,
                r.location_name,
                r.country or "",
                r.latitude,
                r.longitude,
                r.start_date.isoformat(),
                r.end_date.isoformat(),
                current.get("temperature", ""),
                current.get("weather_description", ""),
                r.created_at.isoformat() if r.created_at else "",
            ]
        )
    return buf.getvalue().encode("utf-8")


def export_records_xml(records: list[WeatherRecord]) -> bytes:
    """Serialize weather records to readable XML bytes."""
    root = ET.Element("weather_report")
    root.set("generated_at", datetime.now(timezone.utc).isoformat())
    root.set("record_count", str(len(records)))

    records_el = ET.SubElement(root, "records")
    for r in records:
        rec_el = ET.SubElement(records_el, "record", id=str(r.id))
        ET.SubElement(rec_el, "location_name").text = r.location_name
        ET.SubElement(rec_el, "country").text = r.country or ""
        ET.SubElement(rec_el, "latitude").text = str(r.latitude)
        ET.SubElement(rec_el, "longitude").text = str(r.longitude)
        ET.SubElement(rec_el, "start_date").text = r.start_date.isoformat()
        ET.SubElement(rec_el, "end_date").text = r.end_date.isoformat()
        ET.SubElement(rec_el, "weather_data_json").text = json.dumps(r.weather_data or {})
        ET.SubElement(rec_el, "created_at").text = (
            r.created_at.isoformat() if r.created_at else ""
        )

    ET.indent(root, space="  ")
    return ET.tostring(root, encoding="utf-8", xml_declaration=True)


def export_records_markdown(records: list[WeatherRecord]) -> bytes:
    """Serialize weather records to a Markdown report."""
    generated_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
    lines = [
        "# Weather Intelligence Platform — Saved Records Report",
        "",
        f"- **Generated:** {generated_at}",
        f"- **Total Records:** {len(records)}",
        "",
    ]

    if not records:
        lines.append("_No saved weather records matched the export criteria._")
        return "\n".join(lines).encode("utf-8")

    lines.extend(
        [
            "| ID | Location | Country | Coordinates | Date Range | Temp (°C) | Condition |",
            "| --- | --- | --- | --- | --- | --- | --- |",
        ]
    )
    for r in records:
        current = (r.weather_data or {}).get("current") or {}
        temp = current.get("temperature")
        temp_str = f"{temp:.1f}" if isinstance(temp, (int, float)) else "N/A"
        cond = current.get("weather_description") or "N/A"
        lines.append(
            f"| {r.id} | {r.location_name} | {r.country or '-'} | "
            f"{r.latitude:.4f}, {r.longitude:.4f} | "
            f"{r.start_date.isoformat()} to {r.end_date.isoformat()} | "
            f"{temp_str} | {cond} |"
        )
    lines.append("")
    return "\n".join(lines).encode("utf-8")


def export_records_pdf(records: list[WeatherRecord]) -> bytes:
    """Generate a structured PDF report using ReportLab."""
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=letter,
        title="Weather Intelligence Platform Report",
        leftMargin=40,
        rightMargin=40,
        topMargin=44,
        bottomMargin=44,
    )
    styles = getSampleStyleSheet()
    generated_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")

    story = [
        Paragraph("Weather Intelligence Platform — Saved Records Report", styles["Title"]),
        Spacer(1, 6),
        Paragraph(
            f"Generated: {generated_at} &nbsp;|&nbsp; Total Records: {len(records)}",
            styles["Normal"],
        ),
        Spacer(1, 16),
    ]

    if not records:
        story.append(
            Paragraph(
                "No saved weather records matched the export criteria.",
                styles["Italic"],
            )
        )
    else:
        table_data = [
            ["ID", "Location", "Country", "Coords", "Date Range", "Temp", "Condition"]
        ]
        for r in records:
            current = (r.weather_data or {}).get("current") or {}
            temp = current.get("temperature")
            temp_str = f"{temp:.1f}°C" if isinstance(temp, (int, float)) else "N/A"
            cond = str(current.get("weather_description") or "N/A")[:24]
            table_data.append(
                [
                    str(r.id),
                    r.location_name[:22],
                    (r.country or "-")[:14],
                    f"{r.latitude:.2f}, {r.longitude:.2f}",
                    f"{r.start_date.isoformat()}\n{r.end_date.isoformat()}",
                    temp_str,
                    cond,
                ]
            )

        table = Table(table_data, repeatRows=1)
        table.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f172a")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                    ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
                    ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                    ("TOPPADDING", (0, 0), (-1, -1), 6),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                ]
            )
        )
        story.append(table)

    doc.build(story)
    return buf.getvalue()
