import { jsPDF } from 'jspdf';
import type { BingoCard } from '../types/bingo';

/**
 * Generates and downloads a clean, ink-friendly A4 PDF with 1 team bingo card per page.
 */
export function downloadCardsPdf(cards: BingoCard[], showArtist: boolean): void {
  if (cards.length === 0) return;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  cards.forEach((card, cardIdx) => {
    if (cardIdx > 0) {
      doc.addPage();
    }

    // White ink-friendly page background
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');

    // Subtle festive outer hairline border
    doc.setDrawColor(14, 58, 45);
    doc.setLineWidth(0.5);
    doc.roundedRect(margin - 2, margin - 2, contentWidth + 4, pageHeight - (margin - 2) * 2, 3, 3, 'S');

    // Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(185, 28, 28); // Christmas crimson
    doc.text('OLIMPIADAS NAVIDEÑAS', margin + 2, margin + 7);

    doc.setFontSize(22);
    doc.setTextColor(14, 58, 45); // Deep evergreen
    doc.text('BINGO NAVIDEÑO', margin + 2, margin + 16);

    // Team name aligned right
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(90, 105, 98);
    doc.text('CARTÓN OFICIAL', pageWidth - margin - 2, margin + 7, { align: 'right' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);
    doc.setTextColor(22, 35, 30);
    doc.text(card.teamName, pageWidth - margin - 2, margin + 16, { align: 'right' });

    // Divider line
    doc.setDrawColor(14, 58, 45);
    doc.setLineWidth(0.7);
    doc.line(margin + 2, margin + 21, pageWidth - margin - 2, margin + 21);

    // Grid geometry
    const size = card.gridSize;
    const gridTop = margin + 28;
    const gridBottomLimit = pageHeight - margin - 14;
    const availableHeight = gridBottomLimit - gridTop;
    const gridWidth = contentWidth - 4;
    const gridLeft = margin + 2;

    const gap = size === 5 ? 2.5 : 3.5;
    const cellWidth = (gridWidth - gap * (size - 1)) / size;
    const maxCellHeight = (availableHeight - gap * (size - 1)) / size;
    const cellHeight = Math.min(maxCellHeight, size === 3 ? 56 : size === 4 ? 44 : 36);

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const idx = r * size + c;
        const cell = card.cells[idx];
        const x = gridLeft + c * (cellWidth + gap);
        const y = gridTop + r * (cellHeight + gap);

        // Cell box
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(14, 58, 45);
        doc.setLineWidth(0.35);
        doc.roundedRect(x, y, cellWidth, cellHeight, 1.5, 1.5, 'FD');

        if (!cell) continue;

        // Small corner number
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(150, 160, 155);
        doc.text(String(idx + 1).padStart(2, '0'), x + 2.2, y + 4.5);

        // Song title
        const titleFontSize = size === 5 ? 7.8 : size === 4 ? 9 : 10.5;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(titleFontSize);
        doc.setTextColor(22, 35, 30);

        const maxTextWidth = cellWidth - 5;
        const titleLines = doc.splitTextToSize(cell.title, maxTextWidth) as string[];
        const trimmedTitleLines = titleLines.slice(0, 3);

        const artistLines =
          showArtist && cell.artist
            ? (doc.splitTextToSize(cell.artist, maxTextWidth) as string[]).slice(0, 2)
            : [];

        const titleLineHeight = titleFontSize * 0.42;
        const artistFontSize = size === 5 ? 6.8 : size === 4 ? 7.6 : 8.5;
        const artistLineHeight = artistFontSize * 0.42;

        const totalBlockHeight =
          trimmedTitleLines.length * titleLineHeight +
          (artistLines.length > 0 ? 1.8 + artistLines.length * artistLineHeight : 0);

        let textY = y + (cellHeight - totalBlockHeight) / 2 + titleLineHeight * 0.8 + 1;

        trimmedTitleLines.forEach((line) => {
          doc.text(line, x + cellWidth / 2, textY, { align: 'center' });
          textY += titleLineHeight;
        });

        if (artistLines.length > 0) {
          textY += 1.2;
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(artistFontSize);
          doc.setTextColor(90, 105, 98);
          artistLines.forEach((line) => {
            doc.text(line, x + cellWidth / 2, textY, { align: 'center' });
            textY += artistLineHeight;
          });
        }
      }
    }

    // Footer
    doc.setDrawColor(210, 215, 212);
    doc.setLineWidth(0.25);
    doc.line(margin + 2, pageHeight - margin - 9, pageWidth - margin - 2, pageHeight - margin - 9);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 112, 106);
    doc.text(card.teamName, margin + 2, pageHeight - margin - 4);
    doc.text(
      `Formato ${size}x${size} · ${card.cells.length} canciones`,
      pageWidth - margin - 2,
      pageHeight - margin - 4,
      { align: 'right' }
    );
  });

  doc.save('Bingo-Navideno-Cartones.pdf');
}
