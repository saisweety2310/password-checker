from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from io import BytesIO
from datetime import datetime
import json

from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch

from app.database import db
from app.routers.auth import get_current_user
from typing import Optional

router = APIRouter(prefix="/reports", tags=["PDF Report Generator"])

def build_pdf_report(scan: dict, user: Optional[dict]) -> BytesIO:
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer, 
        pagesize=letter,
        rightMargin=54, leftMargin=54, topMargin=54, bottomMargin=54
    )
    
    styles = getSampleStyleSheet()
    
    # Custom styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=24,
        textColor=colors.HexColor('#0F172A'), # Charcoal / Dark Slate
        spaceAfter=15
    )
    
    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        textColor=colors.HexColor('#64748B'),
        spaceAfter=25
    )
    
    section_style = ParagraphStyle(
        'SectionHeader',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=14,
        textColor=colors.HexColor('#1E293B'),
        spaceBefore=15,
        spaceAfter=10
    )
    
    body_style = ParagraphStyle(
        'BodyTextCustom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10.5,
        textColor=colors.HexColor('#334155'),
        leading=14,
        spaceAfter=10
    )
    
    badge_style_high = ParagraphStyle(
        'BadgeHigh',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=11,
        textColor=colors.HexColor('#EF4444'), # Red
    )
    
    badge_style_med = ParagraphStyle(
        'BadgeMed',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=11,
        textColor=colors.HexColor('#F59E0B'), # Amber
    )
    
    badge_style_low = ParagraphStyle(
        'BadgeLow',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=11,
        textColor=colors.HexColor('#10B981'), # Emerald
    )

    story = []
    
    # Document Header
    story.append(Paragraph("CYBERSHIELD AI", title_style))
    story.append(Paragraph(f"Official Security Audit Assessment Report — Generated on {datetime.utcnow().strftime('%B %d, %Y at %H:%M UTC')}", subtitle_style))
    
    # Divider Line
    d_table = Table([[""]], colWidths=[doc.width])
    d_table.setStyle(TableStyle([
        ('LINEBELOW', (0,0), (-1,-1), 2, colors.HexColor('#3B82F6')), # Neon blue divider
        ('BOTTOMPADDING', (0,0), (-1,-1), 0),
        ('TOPPADDING', (0,0), (-1,-1), 0),
    ]))
    story.append(d_table)
    story.append(Spacer(1, 20))
    
    # Scan Metadata Block
    user_name = user.get("username", "Anonymous User") if user else "Anonymous User"
    user_role = user.get("role", "Public Guest") if user else "Public Guest"
    scan_id = scan.get("id")
    scan_type = scan.get("scan_type", "").upper()
    scan_date = scan.get("timestamp", "").replace("T", " ")[:19]
    
    meta_data = [
        [Paragraph("<b>Target User:</b>", body_style), Paragraph(user_name, body_style),
         Paragraph("<b>Scan Method:</b>", body_style), Paragraph(scan_type, body_style)],
        [Paragraph("<b>Auth Role:</b>", body_style), Paragraph(user_role, body_style),
         Paragraph("<b>Audit Date:</b>", body_style), Paragraph(scan_date, body_style)],
        [Paragraph("<b>Assessment ID:</b>", body_style), Paragraph(scan_id, body_style),
         Paragraph("<b>Status:</b>", body_style), Paragraph("Completed", body_style)]
    ]
    
    meta_table = Table(meta_data, colWidths=[1.2*inch, 2*inch, 1.2*inch, 2.3*inch])
    meta_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#F8FAFC')),
        ('PADDING', (0,0), (-1,-1), 8),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#E2E8F0')),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
    ]))
    story.append(meta_table)
    story.append(Spacer(1, 20))
    
    # Threat & Score Assessment Summary
    story.append(Paragraph("Security Assessment Summary", section_style))
    
    threat_level = scan.get("threat_level", "LOW")
    score = scan.get("score", 0)
    
    if threat_level in ["HIGH", "CRITICAL"]:
        badge = Paragraph(f"<b>CRITICAL RISK ALERT: {threat_level} ({score}%)</b>", badge_style_high)
        bg_color = colors.HexColor('#FEF2F2') # Soft Red
    elif threat_level == "MEDIUM":
        badge = Paragraph(f"<b>WARNING ALERT: {threat_level} ({score}%)</b>", badge_style_med)
        bg_color = colors.HexColor('#FFFBEB') # Soft Amber
    else:
        badge = Paragraph(f"<b>SAFE/LOW RISK: {threat_level} ({score}%)</b>", badge_style_low)
        bg_color = colors.HexColor('#ECFDF5') # Soft Emerald
        
    score_data = [
        [Paragraph("<b>Risk Metric:</b>", body_style), badge],
        [Paragraph("<b>Scan Summary:</b>", body_style), Paragraph(scan.get("input_summary", "N/A"), body_style)]
    ]
    
    score_table = Table(score_data, colWidths=[1.5*inch, 5.2*inch])
    score_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), bg_color),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E1')),
        ('PADDING', (0,0), (-1,-1), 10),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ]))
    story.append(score_table)
    story.append(Spacer(1, 20))
    
    # Vulnerabilities / Indicators Found
    story.append(Paragraph("Vulnerabilities / Anomalies Detected", section_style))
    reasons = scan.get("reasons", [])
    
    if reasons:
        reasons_list = []
        for r in reasons:
            reasons_list.append([Paragraph(f"• {r}", body_style)])
        reasons_table = Table(reasons_list, colWidths=[6.7*inch])
        reasons_table.setStyle(TableStyle([
            ('BOTTOMPADDING', (0,0), (-1,-1), 2),
            ('TOPPADDING', (0,0), (-1,-1), 2),
        ]))
        story.append(reasons_table)
    else:
        story.append(Paragraph("No major anomalies detected during heuristic scan.", body_style))
        
    story.append(Spacer(1, 20))
    
    # Detailed AI Explanations & Remediation Steps
    story.append(Paragraph("AI-Generated Threat Analysis & Recommendations", section_style))
    
    ai_text = scan.get("ai_explanation", "No analysis context provided.")
    # Replace markdown hashes/bolding with standard report lab bold tags
    # Keep it simple for parsing
    formatted_ai = ai_text.replace("\n", "<br/>").replace("### ", "<b>").replace("#### ", "<b>").replace("## ", "<b>").replace("**", "<b>").replace("*", "• ")
    story.append(Paragraph(formatted_ai, body_style))
    
    story.append(Spacer(1, 20))
    
    # Footer Notice
    story.append(Paragraph("<i>Disclaimer: CyberShield AI reports are advisory. Always consult double verification channels before deploying hotfixes.</i>", subtitle_style))
    
    # Build Document
    doc.build(story)
    buffer.seek(0)
    return buffer

@router.get("/download/{scan_id}")
async def download_scan_report(
    scan_id: str,
    current_user: Optional[dict] = Depends(get_current_user)
):
    # Fetch scan record
    scan = await db.find_one("scans", {"id": scan_id})
    if not scan:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, 
            detail="Scan record not found."
        )
        
    # Check permissions: if scan has user_id, ensure it matches current user
    # If scan user_id is null, it's public and anybody can download it
    if scan.get("user_id"):
        if not current_user or current_user["id"] != scan["user_id"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied. You do not own this scan report."
            )
            
    # Generate the report bytes
    pdf_buffer = build_pdf_report(scan, current_user)
    
    filename = f"cybershield_report_{scan['scan_type']}_{scan_id[:8]}.pdf"
    
    return StreamingResponse(
        pdf_buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )
