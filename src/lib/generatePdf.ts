import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface PdfParams {
  monthLabel: string;
  totalIncome: number;
  totalExpenses: number;
  balance: number;
  savingsTotal?: number;
  categoryData: { name: string; rawName: string; value: number }[];
  expenses: { date: string; category: string; amount: number; description: string | null }[];
  incomeList: { date: string; category: string; amount: number; description: string | null }[];
  t: (key: string) => string;
}

export function generateReportPdf({
  monthLabel,
  totalIncome,
  totalExpenses,
  balance,
  savingsTotal,
  categoryData,
  expenses,
  incomeList,
  t,
}: PdfParams) {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();

  // Title
  doc.setFontSize(20);
  doc.setTextColor(42, 157, 143); // primary teal
  doc.text('Jeeb', 14, 20);
  doc.setFontSize(12);
  doc.setTextColor(100);
  doc.text(`${t('reports')} — ${monthLabel}`, 14, 28);

  // Summary
  doc.setFontSize(10);
  doc.setTextColor(40);
  const summaryY = 40;

  doc.setFillColor(230, 245, 240);
  doc.roundedRect(14, summaryY - 4, pageWidth - 28, 24, 3, 3, 'F');

  doc.setFont('helvetica', 'bold');
  doc.text(`${t('monthlyIncome')}:`, 18, summaryY + 4);
  doc.setTextColor(34, 139, 34);
  doc.text(`$${totalIncome.toFixed(2)}`, 70, summaryY + 4);

  doc.setTextColor(40);
  doc.text(`${t('monthlyExpenses')}:`, 18, summaryY + 12);
  doc.setTextColor(220, 50, 50);
  doc.text(`$${totalExpenses.toFixed(2)}`, 70, summaryY + 12);

  doc.setTextColor(40);
  doc.text(`${t('balance')}:`, 110, summaryY + 4);
  doc.setTextColor(balance >= 0 ? 34 : 220, balance >= 0 ? 139 : 50, balance >= 0 ? 34 : 50);
  doc.setFont('helvetica', 'bold');
  doc.text(`$${balance.toFixed(2)}`, 140, summaryY + 4);
  if (savingsTotal !== undefined) {
    doc.setTextColor(40);
    doc.text('Total savings:', 110, summaryY + 12);
    doc.setTextColor(savingsTotal >= 0 ? 34 : 220, savingsTotal >= 0 ? 139 : 50, savingsTotal >= 0 ? 34 : 50);
    doc.text(`${savingsTotal < 0 ? '-' : ''}$${Math.abs(savingsTotal).toFixed(2)}`, 140, summaryY + 12);
  }

  // Category breakdown
  if (categoryData.length > 0) {
    doc.setTextColor(40);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(t('expenses') + ' — ' + (categoryData.length > 0 ? 'Categories' : ''), 14, summaryY + 32);

    autoTable(doc, {
      startY: summaryY + 36,
      head: [[t('category'), t('amount'), '%']],
      body: categoryData.map((c) => [
        c.name,
        `$${c.value.toFixed(2)}`,
        `${((c.value / totalExpenses) * 100).toFixed(1)}%`,
      ]),
      theme: 'striped',
      headStyles: { fillColor: [42, 157, 143], fontSize: 9 },
      bodyStyles: { fontSize: 9 },
      margin: { left: 14, right: 14 },
    });
  }

  // Expense transactions
  if (expenses.length > 0) {
    const startY = (doc as any).lastAutoTable?.finalY + 10 || 120;
    doc.setTextColor(40);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(t('expenses'), 14, startY);

    autoTable(doc, {
      startY: startY + 4,
      head: [[t('date'), t('category'), t('amount'), t('description')]],
      body: expenses.map((e) => [
        e.date,
        t(e.category),
        `$${Number(e.amount).toFixed(2)}`,
        e.description || '—',
      ]),
      theme: 'striped',
      headStyles: { fillColor: [220, 50, 50], fontSize: 9 },
      bodyStyles: { fontSize: 8 },
      columnStyles: { 3: { cellWidth: 60 } },
      margin: { left: 14, right: 14 },
    });
  }

  // Income transactions
  if (incomeList.length > 0) {
    const startY = (doc as any).lastAutoTable?.finalY + 10 || 120;
    doc.setTextColor(40);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(t('income'), 14, startY);

    autoTable(doc, {
      startY: startY + 4,
      head: [[t('date'), t('category'), t('amount'), t('description')]],
      body: incomeList.map((i) => [
        i.date,
        t(i.category),
        `$${Number(i.amount).toFixed(2)}`,
        i.description || '—',
      ]),
      theme: 'striped',
      headStyles: { fillColor: [34, 139, 34], fontSize: 9 },
      bodyStyles: { fontSize: 8 },
      columnStyles: { 3: { cellWidth: 60 } },
      margin: { left: 14, right: 14 },
    });
  }

  // Footer
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(`Jeeb Expense Tracker — ${monthLabel}`, 14, doc.internal.pageSize.getHeight() - 10);
    doc.text(`${i}/${pageCount}`, pageWidth - 20, doc.internal.pageSize.getHeight() - 10);
  }

  doc.save(`jeeb-report-${monthLabel.replace(/\s+/g, '-').toLowerCase()}.pdf`);
}
