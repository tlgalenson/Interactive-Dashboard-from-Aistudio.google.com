import React, { useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, Upload, X } from 'lucide-react';
import { SalesLineItem } from '../types/sales';
import {
  CsvColumnMapping,
  CsvInspectionResult,
  formatCurrencyExact,
  inspectCsv,
  parseSalesCsvWithMapping,
} from '../utils/salesAnalytics';

interface UploadCsvModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportComplete: (payload: {
    items: SalesLineItem[];
    fileName: string;
    mode: 'replace' | 'append';
  }) => void;
}

const SAMPLE_TEMPLATE_CSV = `Order Number,Product,Price,Date,Payment Method
ORD-2001,Slim-Fit Denim Jeans,$88.00,2025-10-08,Credit Card
ORD-2001,Classic Fit Chinos,$78.00,2025-10-08,Credit Card
ORD-2002,Premium Tailored Trousers,$175.00,2025-10-09,eWallet
ORD-2003,Drawstring Linen Trousers,$92.00,2025-10-10,Debit Card`;

export const UploadCsvModal: React.FC<UploadCsvModalProps> = ({
  isOpen,
  onClose,
  onImportComplete,
}) => {
  const [inputMode, setInputMode] = useState<'file' | 'paste'>('file');
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState<string>('');
  const [pasteText, setPasteText] = useState<string>('');
  const [inspection, setInspection] = useState<CsvInspectionResult | null>(null);
  const [mapping, setMapping] = useState<CsvColumnMapping | null>(null);
  const [importMode, setImportMode] = useState<'replace' | 'append'>('replace');
  const [parseError, setParseError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetModalState = () => {
    setIsDragging(false);
    setFileName('');
    setPasteText('');
    setInspection(null);
    setMapping(null);
    setImportMode('replace');
    setParseError(null);
  };

  const handleClose = () => {
    resetModalState();
    onClose();
  };

  const loadRawCsvText = (text: string, label: string) => {
    setParseError(null);
    try {
      const result = inspectCsv(text);
      setInspection(result);
      setMapping(result.suggestedMapping);
      setFileName(label);
    } catch (err) {
      setInspection(null);
      setMapping(null);
      setParseError(err instanceof Error ? err.message : 'Unable to inspect CSV file.');
    }
  };

  const handleFile = (file: File) => {
    if (!file.name.toLowerCase().endsWith('.csv') && file.type !== 'text/csv' && file.type !== 'text/plain') {
      setParseError('Please select a valid .csv file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = String(e.target?.result ?? '');
      loadRawCsvText(text, file.name);
    };
    reader.onerror = () => {
      setParseError('Failed to read the selected file.');
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([SAMPLE_TEMPLATE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sales_upload_template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const previewResult = useMemo(() => {
    if (!inspection || !mapping) return { parsed: null, error: null };
    try {
      const parsed = parseSalesCsvWithMapping(inspection, mapping);
      return { parsed, error: null };
    } catch (err) {
      return {
        parsed: null,
        error: err instanceof Error ? err.message : 'Invalid column mapping.',
      };
    }
  }, [inspection, mapping]);

  const handleConfirmImport = () => {
    if (!previewResult.parsed) return;
    onImportComplete({
      items: previewResult.parsed.items,
      fileName: fileName || 'uploaded_sales.csv',
      mode: importMode,
    });
    resetModalState();
    onClose();
  };

  if (!isOpen) return null;

  const activeError = parseError || previewResult.error;
  const previewRows = previewResult.parsed?.items.slice(0, 5) ?? [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/45 backdrop-blur-[1px]"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="Upload CSV dataset"
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              Upload CSV Dataset
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Drop a .csv file or paste rows, verify column mapping, and update all charts instantly.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close upload dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Source Switch + Template Download */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
              <button
                type="button"
                onClick={() => setInputMode('file')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  inputMode === 'file'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Upload File (.csv)
              </button>
              <button
                type="button"
                onClick={() => setInputMode('paste')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  inputMode === 'paste'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Paste CSV Text
              </button>
            </div>

            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download sample template
            </button>
          </div>

          {/* File Dropzone or Paste Area */}
          {inputMode === 'file' ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`rounded-xl border-2 border-dashed p-6 text-center transition-colors cursor-pointer ${
                isDragging
                  ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40'
                  : 'border-slate-300 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-500 bg-slate-50/60 dark:bg-slate-950/40'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFile(file);
                  e.target.value = '';
                }}
              />
              <div className="mx-auto w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 mb-3">
                {fileName ? (
                  <FileSpreadsheet className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                ) : (
                  <Upload className="w-5 h-5" />
                )}
              </div>
              {fileName ? (
                <div className="space-y-1">
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {fileName}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Click or drop another .csv file to swap
                  </div>
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    Drop your .csv file here, or click to browse
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Supports YYYY-MM-DD, MM/DD/YYYY, and currency-formatted prices
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              <textarea
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                rows={5}
                placeholder={`Order Number,Product,Price,Date,Payment Method\nORD-2001,Slim-Fit Denim Jeans,$88.00,2025-10-08,Credit Card`}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 font-mono text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={!pasteText.trim()}
                  onClick={() => loadRawCsvText(pasteText, 'pasted_sales.csv')}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-40 text-white text-xs font-medium cursor-pointer"
                >
                  Parse Pasted CSV
                </button>
              </div>
            </div>
          )}

          {/* Error Notice */}
          {activeError && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/70 text-xs text-red-700 dark:text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{activeError}</span>
            </div>
          )}

          {/* Column Mapping & Import Options */}
          {inspection && mapping && (
            <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Column Mapping
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {inspection.headers.length} columns · {inspection.rawRows.length} rows detected
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <label className="flex flex-col gap-1 text-xs">
                  <span className="text-slate-600 dark:text-slate-400 font-medium">Product *</span>
                  <select
                    value={mapping.product}
                    onChange={(e) => setMapping({ ...mapping, product: e.target.value })}
                    className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs text-slate-900 dark:text-slate-100"
                  >
                    {inspection.headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1 text-xs">
                  <span className="text-slate-600 dark:text-slate-400 font-medium">Price *</span>
                  <select
                    value={mapping.price}
                    onChange={(e) => setMapping({ ...mapping, price: e.target.value })}
                    className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs text-slate-900 dark:text-slate-100"
                  >
                    {inspection.headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1 text-xs">
                  <span className="text-slate-600 dark:text-slate-400 font-medium">Date *</span>
                  <select
                    value={mapping.date}
                    onChange={(e) => setMapping({ ...mapping, date: e.target.value })}
                    className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs text-slate-900 dark:text-slate-100"
                  >
                    {inspection.headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1 text-xs">
                  <span className="text-slate-600 dark:text-slate-400 font-medium">Order Number</span>
                  <select
                    value={mapping.orderNumber}
                    onChange={(e) => setMapping({ ...mapping, orderNumber: e.target.value })}
                    className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs text-slate-900 dark:text-slate-100"
                  >
                    <option value="__AUTO__">Auto-generate per row</option>
                    {inspection.headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1 text-xs">
                  <span className="text-slate-600 dark:text-slate-400 font-medium">Payment Method</span>
                  <select
                    value={mapping.paymentMethod}
                    onChange={(e) => setMapping({ ...mapping, paymentMethod: e.target.value })}
                    className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs text-slate-900 dark:text-slate-100"
                  >
                    <option value="__NONE__">None (mark Unspecified)</option>
                    {inspection.headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1 text-xs">
                  <span className="text-slate-600 dark:text-slate-400 font-medium">Import Action</span>
                  <select
                    value={importMode}
                    onChange={(e) => setImportMode(e.target.value as 'replace' | 'append')}
                    className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs text-slate-900 dark:text-slate-100"
                  >
                    <option value="replace">Replace current data</option>
                    <option value="append">Append to current data</option>
                  </select>
                </label>
              </div>

              {/* Validation & Preview Table */}
              {previewResult.parsed && (
                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {previewResult.parsed.items.length} valid rows ready to load
                    </span>
                    {previewResult.parsed.skippedRows > 0 && (
                      <span className="text-amber-600 dark:text-amber-400 font-mono tabular-nums">
                        {previewResult.parsed.skippedRows} invalid rows skipped
                      </span>
                    )}
                  </div>

                  <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                          <th className="py-2 px-3 font-medium">Order #</th>
                          <th className="py-2 px-3 font-medium">Product</th>
                          <th className="py-2 px-3 font-medium">Date</th>
                          <th className="py-2 px-3 font-medium">Payment</th>
                          <th className="py-2 px-3 font-medium text-right">Price</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {previewRows.map((row) => (
                          <tr key={row.id}>
                            <td className="py-1.5 px-3 font-mono text-slate-600 dark:text-slate-300">
                              {row.orderNumber}
                            </td>
                            <td className="py-1.5 px-3 text-slate-900 dark:text-slate-100 truncate max-w-[180px]">
                              {row.product}
                            </td>
                            <td className="py-1.5 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                              {row.date}
                            </td>
                            <td className="py-1.5 px-3 text-slate-600 dark:text-slate-300">
                              {row.paymentMethod}
                            </td>
                            <td className="py-1.5 px-3 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                              {formatCurrencyExact(row.price)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!previewResult.parsed}
            onClick={handleConfirmImport}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-medium transition-colors cursor-pointer"
          >
            {importMode === 'append' ? 'Append to Dashboard' : 'Load into Dashboard'}
          </button>
        </div>
      </div>
    </div>
  );
};
