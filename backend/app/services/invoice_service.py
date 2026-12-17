"""Role 3 — PDF Invoice & QR Code Generator.

Builds downloadable A4 EGP invoices via ReportLab with PlayGrid EG branding,
shipping/payment metadata, itemized line table, promo discount summary, and an
embedded QR code encoding the order's timeline verification URL.
"""

import io

import qrcode
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas
from reportlab.platypus import Table, TableStyle

from app.schemas.checkout import InvoiceDataResponse


def _generate_qr_buffer(payload: str) -> io.BytesIO:
    """Render a crisp QR code PNG into an in-memory BytesIO buffer."""
    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=8,
        border=2,
    )
    qr.add_data(payload)
    qr.make(fit=True)
    img = qr.make_image(fill_color="#090d16", back_color="white")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    return buf


def build_order_invoice_pdf(invoice: InvoiceDataResponse) -> bytes:
    """Generate a branded PlayGrid EG EGP PDF invoice with embedded verification QR code."""
    buffer = io.BytesIO()
    width, height = A4
    margin = 18 * mm
    c = canvas.Canvas(buffer, pagesize=A4)
    c.setTitle(f"PlayGrid EG Invoice - {invoice.order_number}")

    # Header banner
    header_height = 34 * mm
    c.setFillColor(colors.HexColor("#090d16"))
    c.rect(0, height - header_height, width, header_height, stroke=0, fill=1)

    c.setFillColor(colors.HexColor("#06b6d4"))
    c.rect(0, height - header_height, width, 2.2 * mm, stroke=0, fill=1)

    c.setFillColor(colors.white)
    c.setFont("Helvetica-Bold", 20)
    c.drawString(margin, height - 15 * mm, "PLAYGRID EG")
    c.setFont("Helvetica", 9.5)
    c.setFillColor(colors.HexColor("#94a3b8"))
    c.drawString(margin, height - 21 * mm, "Gaming Commerce & Hardware Verification Ecosystem (v2)")
    c.drawString(margin, height - 26 * mm, "Cairo, Egypt  |  support@playgrid.eg")

    # Right header: invoice title & order number
    c.setFillColor(colors.HexColor("#22d3ee"))
    c.setFont("Helvetica-Bold", 11)
    c.drawRightString(width - margin, height - 13 * mm, "OFFICIAL TAX & ORDER INVOICE")
    c.setFillColor(colors.white)
    c.setFont("Courier-Bold", 12)
    c.drawRightString(width - margin, height - 19.5 * mm, invoice.order_number)
    c.setFont("Helvetica", 8.5)
    c.setFillColor(colors.HexColor("#cbd5e1"))
    issued_str = invoice.issued_at.strftime("%Y-%m-%d %H:%M UTC")
    c.drawRightString(width - margin, height - 25.5 * mm, f"Issued: {issued_str}  |  Status: {invoice.status}")

    # Customer & Payment metadata + QR Code
    y_top = height - header_height - 10 * mm
    qr_size = 30 * mm
    qr_x = width - margin - qr_size
    qr_y = y_top - qr_size

    qr_buf = _generate_qr_buffer(invoice.verification_url)
    c.setStrokeColor(colors.HexColor("#cbd5e1"))
    c.setLineWidth(0.7)
    c.roundRect(qr_x - 2 * mm, qr_y - 6 * mm, qr_size + 4 * mm, qr_size + 8 * mm, 3, stroke=1, fill=0)
    c.drawImage(ImageReader(qr_buf), qr_x, qr_y, width=qr_size, height=qr_size)
    c.setFillColor(colors.HexColor("#334155"))
    c.setFont("Helvetica-Bold", 7)
    c.drawCentredString(qr_x + qr_size / 2, qr_y - 4 * mm, "SCAN TO TRACK ORDER")

    # Left column: Customer Shipping Details
    c.setFillColor(colors.HexColor("#0f172a"))
    c.setFont("Helvetica-Bold", 10)
    c.drawString(margin, y_top - 4 * mm, "BILLED & SHIPPED TO")
    c.setFont("Helvetica", 9)
    c.setFillColor(colors.HexColor("#334155"))
    shipping_lines = [
        invoice.customer_name,
        invoice.customer_email,
        f"Phone: {invoice.shipping.phone or 'N/A'}",
        f"City: {invoice.shipping.city}",
        f"Address: {invoice.shipping.shipping_address[:62]}",
    ]
    if invoice.shipping.notes:
        shipping_lines.append(f"Notes: {invoice.shipping.notes[:58]}")

    cursor_y = y_top - 10 * mm
    for line in shipping_lines:
        c.drawString(margin, cursor_y, line)
        cursor_y -= 4.8 * mm

    # Middle column: Payment Summary
    mid_x = margin + 78 * mm
    c.setFillColor(colors.HexColor("#0f172a"))
    c.setFont("Helvetica-Bold", 10)
    c.drawString(mid_x, y_top - 4 * mm, "PAYMENT DETAILS")
    c.setFont("Helvetica", 9)
    c.setFillColor(colors.HexColor("#334155"))
    payment_ref_display = invoice.payment_reference or ("Pay on Delivery" if invoice.payment_method == "COD" else "Verified")
    payment_lines = [
        f"Method: {invoice.payment_method}",
        f"Reference: {payment_ref_display[:28]}",
        f"Currency: EGP",
        f"Coupon: {invoice.coupon_code or 'None'}",
    ]
    pay_y = y_top - 10 * mm
    for line in payment_lines:
        c.drawString(mid_x, pay_y, line)
        pay_y -= 4.8 * mm

    # Line-items table
    table_top_y = min(cursor_y, qr_y - 8 * mm) - 6 * mm
    table_data = [["#", "Item", "Platform", "Qty", "Unit (EGP)", "Total (EGP)"]]
    for idx, item in enumerate(invoice.items, start=1):
        title = item.product_title[:42] + ("..." if len(item.product_title) > 42 else "")
        table_data.append([
            str(idx),
            title,
            item.platform,
            str(item.quantity),
            f"{item.unit_price_egp:,.2f}",
            f"{item.line_total_egp:,.2f}",
        ])

    col_widths = [10 * mm, 76 * mm, 22 * mm, 14 * mm, 26 * mm, 26 * mm]
    table = Table(table_data, colWidths=col_widths)
    table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f172a")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, 0), 8.5),
            ("BOTTOMPADDING", (0, 0), (-1, 0), 7),
            ("TOPPADDING", (0, 0), (-1, 0), 7),
            ("FONTNAME", (0, 1), (-1, -1), "Helvetica"),
            ("FONTSIZE", (0, 1), (-1, -1), 8.5),
            ("TEXTCOLOR", (0, 1), (-1, -1), colors.HexColor("#1e293b")),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
            ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
            ("ALIGN", (0, 0), (0, -1), "CENTER"),
            ("ALIGN", (2, 0), (3, -1), "CENTER"),
            ("ALIGN", (4, 0), (-1, -1), "RIGHT"),
            ("TOPPADDING", (0, 1), (-1, -1), 6),
            ("BOTTOMPADDING", (0, 1), (-1, -1), 6),
        ])
    )

    _, table_height = table.wrapOn(c, width - 2 * margin, height)
    table_y = table_top_y - table_height
    table.drawOn(c, margin, table_y)

    # Totals summary box
    summary_y = table_y - 10 * mm
    box_w = 72 * mm
    box_x = width - margin - box_w

    c.setFont("Helvetica", 9.5)
    c.setFillColor(colors.HexColor("#334155"))
    c.drawString(box_x, summary_y, "Subtotal:")
    c.drawRightString(width - margin, summary_y, f"{invoice.subtotal_egp:,.2f} EGP")

    summary_y -= 6 * mm
    discount_label = f"Discount ({invoice.coupon_code}):" if invoice.coupon_code else "Discount:"
    c.drawString(box_x, summary_y, discount_label)
    c.setFillColor(colors.HexColor("#059669") if invoice.discount_egp > 0 else colors.HexColor("#334155"))
    c.drawRightString(width - margin, summary_y, f"-{invoice.discount_egp:,.2f} EGP")

    if invoice.trade_in_credit_egp > 0:
        summary_y -= 6 * mm
        c.setFillColor(colors.HexColor("#334155"))
        c.drawString(box_x, summary_y, f"Trade-In ({invoice.trade_in_quote_code or 'credit'}):")
        c.setFillColor(colors.HexColor("#059669"))
        c.drawRightString(width - margin, summary_y, f"-{invoice.trade_in_credit_egp:,.2f} EGP")

    summary_y -= 8 * mm
    c.setFillColor(colors.HexColor("#090d16"))
    c.roundRect(box_x - 3 * mm, summary_y - 3 * mm, box_w + 3 * mm, 9 * mm, 2, stroke=0, fill=1)
    c.setFillColor(colors.white)
    c.setFont("Helvetica-Bold", 10.5)
    c.drawString(box_x, summary_y, "TOTAL (EGP):")
    c.setFillColor(colors.HexColor("#22d3ee"))
    c.drawRightString(width - margin, summary_y, f"{invoice.total_egp:,.2f} EGP")

    # Footer
    c.setStrokeColor(colors.HexColor("#e2e8f0"))
    c.line(margin, 22 * mm, width - margin, 22 * mm)
    c.setFillColor(colors.HexColor("#64748b"))
    c.setFont("Helvetica", 8)
    c.drawString(margin, 17 * mm, "PlayGrid EG v2 — Official Order Receipt. Verify order timeline via QR code:")
    c.setFont("Courier", 7.5)
    c.drawString(margin, 13 * mm, invoice.verification_url)

    c.showPage()
    c.save()
    return buffer.getvalue()
