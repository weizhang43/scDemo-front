function escapeCell(v) {
  if (v === null || v === undefined) return '';
  const s = String(v);
  if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/** 统一的 Blob/URL 下载触发逻辑，避免 CSV 与文件下载各写一遍 */
function triggerDownload(url, filename) {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportToCsv(filename, columns, rows) {
  const header = columns.map(c => escapeCell(c.label)).join(',');
  const body = rows.map((row, index) => columns.map(c => escapeCell(c.value(row, index))).join(',')).join('\r\n');
  const csv = '\ufeff' + header + '\r\n' + body;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(URL.createObjectURL(blob), filename);
}

export function downloadBlob(result, fallbackFilename) {
  const blob = (result && result.blob) || result;
  let filename = (result && result.filename) || fallbackFilename || 'download.xlsx';
  if (!filename.endsWith('.xlsx') && !filename.endsWith('.xls') && !filename.endsWith('.csv')) {
    filename += '.xlsx';
  }
  triggerDownload(URL.createObjectURL(blob), filename);
}
