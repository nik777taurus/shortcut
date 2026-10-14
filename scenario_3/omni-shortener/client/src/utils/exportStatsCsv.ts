import {
  mockLinkDetail,
  mockStatCards,
  mockDailyData,
  mockHourlyData,
} from '@/mocks';

const DELIMITER = ';';
const BOM = '\uFEFF';

const escapeCell = (value: string | number): string => {
  const cell = String(value);
  const needsQuotes =
    cell.includes(DELIMITER) || cell.includes('"') || /[\r\n]/.test(cell);
  return needsQuotes ? `"${cell.replace(/"/g, '""')}"` : cell;
};

const toCsv = (rows: (string | number)[][]): string =>
  rows.map((row) => row.map(escapeCell).join(DELIMITER)).join('\r\n');

const buildReport = (period: string): string => {
  const rows: (string | number)[][] = [
    ['Отчет по короткой ссылке', mockLinkDetail.shortUrl],
    ['Целевой URL', mockLinkDetail.targetUrl],
    ['Период', period],
    [],
    ['Показатель', 'Значение'],
    ...mockStatCards.map((card) => [
      card.label,
      card.sub ? `${card.value} (${card.sub})` : card.value,
    ]),
    [],
    ['Дата', 'Переходы'],
    ...mockDailyData.map((point) => [point.date, point.value]),
    [],
    ['Время', 'Переходы'],
    ...mockHourlyData.map((point) => [point.time, point.value]),
  ];
  return toCsv(rows);
};

const triggerDownload = (content: string, filename: string): void => {
  const blob = new Blob([BOM + content], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export function exportStatsCsv(period: string): void {
  const filename = `stats-${mockLinkDetail.shortUrl.replace(/[^a-zA-Z0-9]/g, '-')}.csv`;
  triggerDownload(buildReport(period), filename);
}
