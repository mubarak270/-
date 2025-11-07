
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { UserSettings, OvertimeEntry, Expense } from '../types';

// Fix: Use module augmentation to add autoTable and lastAutoTable properties to the jsPDF interface.
// This is the correct way to handle plugins that modify existing classes in TypeScript.
declare module 'jspdf' {
  interface jsPDF {
    autoTable: (options: any) => jsPDF;
    lastAutoTable: {
      finalY: number;
    };
  }
}

export const generateMonthlyReport = (
  settings: UserSettings,
  overtimeEntries: OvertimeEntry[],
  expenses: Expense[],
  date: Date
) => {
  // Fix: Removed the custom jsPDFWithAutoTable interface and the type assertion.
  const doc = new jsPDF();
  const monthName = date.toLocaleString('default', { month: 'long' });
  const year = date.getFullYear();
  const reportTitle = `${monthName} ${year} রিপোর্ট`;

  const totalOvertimeHours = overtimeEntries.reduce((sum, entry) => sum + entry.hours, 0);
  const totalOvertimePay = overtimeEntries.reduce((sum, entry) => sum + entry.pay, 0);
  const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const finalBalance = settings.monthlySalary + totalOvertimePay - totalExpenses;

  // Header
  // Fix: All doc methods are now correctly typed.
  doc.setFontSize(20);
  doc.text(reportTitle, 14, 22);
  doc.setFontSize(12);
  doc.text(`ব্যবহারকারী: ${settings.name || 'N/A'}`, 14, 30);
  
  // Summary
  doc.setFontSize(16);
  doc.text('মাসিক সারাংশ', 14, 45);
  doc.autoTable({
    startY: 50,
    head: [['বিবরণ', 'টাকার পরিমাণ']],
    body: [
      ['মাসিক বেতন', `৳${settings.monthlySalary.toFixed(2)}`],
      ['মোট ওভারটাইম আয়', `৳${totalOvertimePay.toFixed(2)}`],
      ['মোট আয়', `৳${(settings.monthlySalary + totalOvertimePay).toFixed(2)}`],
      ['মোট খরচ', `৳${totalExpenses.toFixed(2)}`],
      ['অবশিষ্ট ব্যালেন্স', `৳${finalBalance.toFixed(2)}`],
    ],
    theme: 'grid',
    styles: { font: 'Helvetica', fontStyle: 'normal' },
  });

  // Overtime Details
  // Fix: Replaced type-unsafe `(doc as any)` with direct, type-safe property access.
  let finalY = doc.lastAutoTable.finalY || 10;
  doc.setFontSize(16);
  doc.text('ওভারটাইম লগ', 14, finalY + 15);
  doc.autoTable({
    startY: finalY + 20,
    head: [['তারিখ', 'ঘন্টা', 'আয় (৳)']],
    body: overtimeEntries.map(entry => [
      new Date(entry.date).toLocaleDateString('bn-BD'),
      entry.hours.toFixed(2),
      entry.pay.toFixed(2)
    ]),
    theme: 'striped',
  });

  // Expense Details
  finalY = doc.lastAutoTable.finalY;
  doc.setFontSize(16);
  doc.text('খরচের হিসাব', 14, finalY + 15);
  doc.autoTable({
    startY: finalY + 20,
    head: [['তারিখ', 'বিভাগ', 'বর্ণনা', 'টাকার পরিমাণ']],
    body: expenses.map(expense => [
      new Date(expense.date).toLocaleDateString('bn-BD'),
      expense.category,
      expense.description,
      expense.amount.toFixed(2)
    ]),
    theme: 'striped',
  });

  doc.save(`${monthName}_${year}_Report.pdf`);
};
