import type { SaleRecord } from '../types/sales';

export const DEFAULT_CSV_PATH = '/assets/aistudio/Sales_data_-_Sheet1_5e94d700.csv';

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function parsePrice(raw: string): number {
  const cleaned = raw.replace(/[^0-9.-]/g, '');
  const value = Number.parseFloat(cleaned);
  return Number.isFinite(value) ? Math.round(value * 100) / 100 : 0;
}

function normalizeDate(raw: string): string {
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getUTCFullYear();
    const m = String(parsed.getUTCMonth() + 1).padStart(2, '0');
    const d = String(parsed.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return trimmed;
}

export function parseSalesCsv(csvText: string): SaleRecord[] {
  const cleanedText = csvText.replace(/^\uFEFF/, '');
  const rawLines = cleanedText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (rawLines.length < 2) {
    throw new Error('The CSV file must include a header row and at least one sales record.');
  }

  const headers = splitCsvLine(rawLines[0]).map(normalizeHeader);
  const orderIdx = headers.findIndex((h) => h === 'ordernumber' || h === 'orderid' || h === 'order');
  const productIdx = headers.findIndex((h) => h === 'product' || h === 'item' || h === 'productname');
  const priceIdx = headers.findIndex((h) => h === 'price' || h === 'amount' || h === 'revenue' || h === 'total');
  const dateIdx = headers.findIndex((h) => h === 'date' || h === 'orderdate' || h === 'saledate');
  const paymentIdx = headers.findIndex((h) => h === 'paymentmethod' || h === 'payment' || h === 'method');

  if (orderIdx === -1 || productIdx === -1 || priceIdx === -1 || dateIdx === -1 || paymentIdx === -1) {
    throw new Error(
      'Missing required columns. Expected: Order Number, Product, Price, Date, Payment Method.'
    );
  }

  const records: SaleRecord[] = [];
  for (let i = 1; i < rawLines.length; i++) {
    const cols = splitCsvLine(rawLines[i]);
    if (cols.length < 5) continue;

    const orderNumber = cols[orderIdx];
    const product = cols[productIdx];
    const price = parsePrice(cols[priceIdx]);
    const date = normalizeDate(cols[dateIdx]);
    const paymentMethod = cols[paymentIdx];

    if (!orderNumber || !product || !date) continue;

    records.push({
      id: `${orderNumber}-${i}`,
      orderNumber,
      product,
      price,
      date,
      paymentMethod: paymentMethod || 'Unknown',
    });
  }

  if (records.length === 0) {
    throw new Error('No valid sales rows could be parsed from the CSV file.');
  }

  return records;
}

export function exportSalesToCsv(records: SaleRecord[], filename = 'weftline-filtered-sales.csv'): void {
  const header = ['Order Number', 'Product', 'Price', 'Date', 'Payment Method'];
  const escapeCell = (val: string) => {
    if (val.includes(',') || val.includes('"') || val.includes('\n')) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  };

  const rows = records.map((r) => [
    escapeCell(r.orderNumber),
    escapeCell(r.product),
    `$${r.price.toFixed(2)}`,
    r.date,
    escapeCell(r.paymentMethod),
  ]);

  const csvContent = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
