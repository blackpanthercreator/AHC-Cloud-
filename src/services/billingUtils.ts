/**
 * Helper utility to convert numerical amounts (PKR) to capitalized English words
 * e.g., 18000 -> "Eighteen Thousand Only"
 *       2750 -> "Two Thousand Seven Hundred Fifty Only"
 */
export function numberToWordsPKR(amount: number): string {
  if (isNaN(amount) || amount === 0) return 'Zero Rupees Only';

  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen'
  ];

  const tens = [
    '', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'
  ];

  function convertGroup(n: number): string {
    let groupStr = '';
    if (n >= 100) {
      groupStr += ones[Math.floor(n / 100)] + ' Hundred ';
      n %= 100;
    }
    if (n >= 20) {
      groupStr += tens[Math.floor(n / 10)] + ' ';
      n %= 10;
    }
    if (n > 0) {
      groupStr += ones[n] + ' ';
    }
    return groupStr.trim();
  }

  const num = Math.floor(Math.abs(amount));
  let result = '';

  const crore = Math.floor(num / 10000000);
  const lakh = Math.floor((num % 10000000) / 100000);
  const thousand = Math.floor((num % 100000) / 1000);
  const remainder = num % 1000;

  if (crore > 0) {
    result += convertGroup(crore) + ' Crore ';
  }
  if (lakh > 0) {
    result += convertGroup(lakh) + ' Lakh ';
  }
  if (thousand > 0) {
    result += convertGroup(thousand) + ' Thousand ';
  }
  if (remainder > 0) {
    result += convertGroup(remainder) + ' ';
  }

  result = result.trim();
  return result ? `${result} Only` : 'Zero Only';
}

/**
 * Formats a date string to DD-MM-YYYY as displayed on the Al-Shaafi bill
 * e.g. "2026-08-26" or ISO string -> "26-08-2026"
 */
export function formatBillDate(dateInput?: string): string {
  if (!dateInput) {
    const d = new Date();
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  }

  try {
    const parts = dateInput.split('T')[0].split('-');
    if (parts.length === 3 && parts[0].length === 4) {
      // YYYY-MM-DD -> DD-MM-YYYY
      return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
    const d = new Date(dateInput);
    if (!isNaN(d.getTime())) {
      const day = String(d.getDate()).padStart(2, '0');
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const year = d.getFullYear();
      return `${day}-${month}-${year}`;
    }
  } catch (e) {
    // fallback
  }

  return dateInput;
}

/**
 * Formats a time string (e.g. "14:30" -> "2:30 PM", or preserves "10:30 AM")
 */
export function formatBillTime(timeInput?: string): string {
  if (!timeInput) return '';
  const trimmed = timeInput.trim();
  if (!trimmed) return '';
  if (/am|pm/i.test(trimmed)) return trimmed;
  const match = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (match) {
    let hours = parseInt(match[1], 10);
    const minutes = match[2];
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12;
    return `${hours}:${minutes} ${ampm}`;
  }
  return trimmed;
}
