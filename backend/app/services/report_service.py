import os
import csv
import json
from datetime import datetime
from pathlib import Path
from typing import Dict, Any, List

from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle

from backend.app.config import REPORT_DIR

class ReportService:
    @staticmethod
    def generate_csv_report(filename_prefix: str, headers: List[str], rows: List[List[Any]]) -> str:
        """Saves a structured tabular report to a CSV file."""
        timestamp = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
        filename = f"{filename_prefix}_{timestamp}.csv"
        file_path = os.path.join(REPORT_DIR, filename)

        with open(file_path, mode="w", newline="", encoding="utf-8") as f:
            writer = csv.writer(f)
            writer.writerow(headers)
            for r in rows:
                writer.writerow(r)

        return filename

    @staticmethod
    def generate_pdf_report(
        filename_prefix: str,
        title: str,
        sections: List[Dict[str, Any]]
    ) -> str:
        """
        Builds an executive PDF report with clean typography and tables using ReportLab.
        """
        timestamp = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
        filename = f"{filename_prefix}_{timestamp}.pdf"
        file_path = os.path.join(REPORT_DIR, filename)

        doc = SimpleDocTemplate(
            file_path,
            pagesize=letter,
            rightMargin=36,
            leftMargin=36,
            topMargin=36,
            bottomMargin=36
        )
        story = []
        styles = getSampleStyleSheet()

        title_style = ParagraphStyle(
            'ReportTitle',
            parent=styles['Heading1'],
            fontSize=20,
            leading=24,
            textColor=colors.HexColor('#166534'),
            spaceAfter=6
        )
        subtitle_style = ParagraphStyle(
            'ReportSubtitle',
            parent=styles['Normal'],
            fontSize=10,
            textColor=colors.HexColor('#4b5563'),
            spaceAfter=15
        )
        h2_style = ParagraphStyle(
            'SectionH2',
            parent=styles['Heading2'],
            fontSize=13,
            leading=16,
            textColor=colors.HexColor('#15803d'),
            spaceBefore=12,
            spaceAfter=6
        )
        body_style = ParagraphStyle(
            'Body',
            parent=styles['Normal'],
            fontSize=9,
            leading=13,
            textColor=colors.HexColor('#1f2937')
        )

        # Header Title
        story.append(Paragraph("ICOP – Intelligent Carbon Optimization Platform", title_style))
        story.append(Paragraph(f"Official Engineering Report: <b>{title}</b> | Generated: {datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')}", subtitle_style))
        story.append(Spacer(1, 10))

        for sec in sections:
            story.append(Paragraph(sec.get("heading", "Summary"), h2_style))
            if "text" in sec and sec["text"]:
                story.append(Paragraph(sec["text"], body_style))
                story.append(Spacer(1, 6))

            if "table_data" in sec and sec["table_data"]:
                data = sec["table_data"]
                t = Table(data, hAlign='LEFT')
                t.setStyle(TableStyle([
                    ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#f0fdf4')),
                    ('TEXTCOLOR', (0, 0), (-1, 0), colors.HexColor('#166534')),
                    ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                    ('FONTSIZE', (0, 0), (-1, -1), 8),
                    ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
                    ('TOPPADDING', (0, 0), (-1, -1), 4),
                    ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e5e7eb')),
                    ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#f9fafb')])
                ]))
                story.append(t)
                story.append(Spacer(1, 10))

        doc.build(story)
        return filename

