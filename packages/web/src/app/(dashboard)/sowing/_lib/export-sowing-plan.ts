/**
 * Export sowing plan data to Excel (.xlsx) and PDF formats.
 *
 * Uses dynamic imports so that exceljs / jspdf are only loaded when the user
 * clicks an export button (code-split via Next.js dynamic import).
 */

// ---------------------------------------------------------------------------
// Shared types
// ---------------------------------------------------------------------------

export interface ExportEntry {
  fieldName: string;
  areaHa: number;
  crop: string;
  variety: string;
  sowingDate: string;
  notes: string;
}

export interface ExportMeta {
  farmName: string;
  season: string;
  year: number;
  exportDate: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const BRAND_GREEN = '1B5E20';

function formatDate(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit', year: '2-digit' });
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ---------------------------------------------------------------------------
// Excel export
// ---------------------------------------------------------------------------

export async function exportToExcel(entries: ExportEntry[], meta: ExportMeta): Promise<void> {
  // exceljs browser bundle is UMD → webpack wraps it so the namespace lives
  // under .default in some bundler versions but not others. Handle both.
  const mod = await import('exceljs');
  const ExcelJS: typeof import('exceljs') =
    (mod as unknown as { default: typeof import('exceljs') }).default ?? mod;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Meteotrack';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(`Plan zasiewow ${meta.season.replace('/', '-')}`);

  // -- Header rows ----------------------------------------------------------

  const titleRow = sheet.addRow([`Plan zasiewow — ${meta.farmName}`]);
  titleRow.font = { bold: true, size: 16, color: { argb: `FF${BRAND_GREEN}` } };
  sheet.mergeCells('A1:F1');

  const subtitleRow = sheet.addRow([`Sezon: ${meta.season} | Wygenerowano: ${meta.exportDate}`]);
  subtitleRow.font = { size: 10, italic: true, color: { argb: 'FF666666' } };
  sheet.mergeCells('A2:F2');

  sheet.addRow([]); // spacer

  // -- Column headers -------------------------------------------------------

  const columns = ['Pole', 'Powierzchnia (ha)', 'Uprawa', 'Odmiana', 'Data siewu', 'Uwagi'];
  const headerRow = sheet.addRow(columns);
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: `FF${BRAND_GREEN}` },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'left' };
    cell.border = {
      bottom: { style: 'thin', color: { argb: 'FF000000' } },
    };
  });

  // -- Data rows ------------------------------------------------------------

  let totalArea = 0;
  for (const entry of entries) {
    totalArea += entry.areaHa;
    sheet.addRow([
      entry.fieldName,
      entry.areaHa,
      entry.crop,
      entry.variety || '—',
      formatDate(entry.sowingDate),
      entry.notes || '',
    ]);
  }

  // -- Summary row ----------------------------------------------------------

  sheet.addRow([]); // spacer
  const sumRow = sheet.addRow(['RAZEM', totalArea, '', '', '', '']);
  sumRow.font = { bold: true };
  sumRow.getCell(2).numFmt = '0.00';

  // -- Column widths --------------------------------------------------------

  sheet.getColumn(1).width = 25; // Pole
  sheet.getColumn(2).width = 18; // Powierzchnia
  sheet.getColumn(3).width = 20; // Uprawa
  sheet.getColumn(4).width = 20; // Odmiana
  sheet.getColumn(5).width = 14; // Data siewu
  sheet.getColumn(6).width = 30; // Uwagi

  // Format area column as number
  sheet.getColumn(2).numFmt = '0.00';

  // -- Download -------------------------------------------------------------

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerDownload(blob, `plan-zasiewow-${meta.season.replace('/', '-')}.xlsx`);
}

// ---------------------------------------------------------------------------
// PDF export
// ---------------------------------------------------------------------------

export async function exportToPdf(entries: ExportEntry[], meta: ExportMeta): Promise<void> {
  const { default: jsPDF } = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  // -- Title ----------------------------------------------------------------

  doc.setFontSize(18);
  doc.setTextColor(27, 94, 32); // #1B5E20
  doc.text(`Plan zasiewow — ${meta.farmName}`, 14, 20);

  doc.setFontSize(11);
  doc.setTextColor(100, 100, 100);
  doc.text(`${meta.season}`, 14, 28);

  // -- Table ----------------------------------------------------------------

  const totalArea = entries.reduce((sum, e) => sum + e.areaHa, 0);

  const tableData = entries.map((e) => [
    e.fieldName,
    e.areaHa.toFixed(2),
    e.crop,
    e.variety || '—',
    formatDate(e.sowingDate),
    e.notes || '',
  ]);

  // Add summary row
  tableData.push(['RAZEM', totalArea.toFixed(2), '', '', '', '']);

  autoTable(doc, {
    startY: 34,
    head: [['Pole', 'ha', 'Uprawa', 'Odmiana', 'Data siewu', 'Uwagi']],
    body: tableData,
    headStyles: {
      fillColor: [27, 94, 32], // #1B5E20
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 10,
    },
    bodyStyles: {
      fontSize: 9,
    },
    alternateRowStyles: {
      fillColor: [245, 248, 245],
    },
    didParseCell: (data) => {
      // Bold the summary row
      if (data.row.index === tableData.length - 1) {
        data.cell.styles.fontStyle = 'bold';
      }
    },
    margin: { left: 14, right: 14 },
  });

  // -- Footer ---------------------------------------------------------------

  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setFontSize(8);
  doc.setTextColor(150, 150, 150);
  doc.text(
    `Wygenerowano w Meteotrack — ${meta.exportDate}`,
    14,
    pageHeight - 10,
  );

  // -- Download -------------------------------------------------------------

  doc.save(`plan-zasiewow-${meta.season.replace('/', '-')}.pdf`);
}
