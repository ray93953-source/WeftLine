import type { User } from 'firebase/auth';
import { ArrowRight, FileSpreadsheet, LogOut, Trash2, Upload } from 'lucide-react';
import { type ChangeEvent, type DragEvent, useRef, useState } from 'react';
import type { SavedUserDataset } from '../lib/firebase';
import type { SaleRecord } from '../types/sales';
import { buildOrderMap, formatCurrency } from '../utils/analytics';
import { parseSalesCsv } from '../utils/csvParser';

interface CsvUploadPromptProps {
  user: User;
  savedDatasets: SavedUserDataset[];
  loadingSaved: boolean;
  onUseUploadedCsv: (payload: {
    fileName: string;
    csvContent: string;
    records: SaleRecord[];
  }) => Promise<void>;
  onUseSavedDataset: (dataset: SavedUserDataset) => void;
  onDeleteSavedDataset: (datasetId: string) => Promise<void>;
  onUseDefaultDataset: () => void;
  onSignOut: () => void;
}

export function CsvUploadPrompt({
  user,
  savedDatasets,
  loadingSaved,
  onUseUploadedCsv,
  onUseSavedDataset,
  onDeleteSavedDataset,
  onUseDefaultDataset,
  onSignOut,
}: CsvUploadPromptProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [pendingFile, setPendingFile] = useState<{
    fileName: string;
    csvContent: string;
    records: SaleRecord[];
    orderCount: number;
    totalRevenue: number;
  } | null>(null);

  const processFile = async (file: File) => {
    setParseError(null);
    try {
      const text = await file.text();
      const records = parseSalesCsv(text);
      const orderMap = buildOrderMap(records);
      const totalRevenue = records.reduce((s, r) => s + r.price, 0);
      setPendingFile({
        fileName: file.name,
        csvContent: text,
        records,
        orderCount: orderMap.size,
        totalRevenue,
      });
    } catch (err) {
      setPendingFile(null);
      setParseError(
        err instanceof Error
          ? err.message
          : 'Unable to parse CSV file. Ensure columns include Order Number, Product, Price, Date, and Payment Method.'
      );
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) void processFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processFile(file);
  };

  const handleConfirmUpload = async () => {
    if (!pendingFile) return;
    setSubmitting(true);
    try {
      await onUseUploadedCsv({
        fileName: pendingFile.fileName,
        csvContent: pendingFile.csvContent,
        records: pendingFile.records,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const firstName = user.displayName?.split(' ')[0] || user.email?.split('@')[0] || 'there';

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 sm:p-6">
      {/* Scottish coastline backdrop */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 bg-gradient-to-b from-slate-200 via-sky-100 to-slate-300"
      >
        <img
          src="/src/assets/images/scotland_coast_backdrop_1798013534862.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-slate-900/20" />
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        onChange={handleFileChange}
        className="hidden"
      />

      <main className="relative z-10 w-full max-w-[640px]">
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xl p-6 sm:p-8 space-y-6">
          {/* Header row with signed-in identity */}
          <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-200">
            <div>
              <div className="text-xs text-slate-500">
                Signed in as {user.displayName || user.email || 'Authenticated User'}
              </div>
              <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight mt-1">
                Welcome, {firstName}. Upload a CSV file?
              </h1>
              <p className="text-sm text-slate-600 mt-1.5">
                Upload your sales CSV file to build your dashboard, or continue with the preloaded
                dataset.
              </p>
            </div>

            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>

          {/* Drag-and-drop CSV upload zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            className={`rounded-xl border-2 border-dashed p-7 text-center transition-colors cursor-pointer ${
              dragging
                ? 'border-blue-600 bg-sky-50'
                : 'border-slate-300 hover:border-blue-500 bg-slate-50/70 hover:bg-sky-50/50'
            }`}
          >
            <Upload className="w-7 h-7 text-blue-600 mx-auto mb-2.5" />
            <div className="text-sm font-semibold text-slate-900">
              Drop your CSV file here, or click to browse
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Expected columns: Order Number, Product, Price, Date, Payment Method
            </p>
          </div>

          {parseError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950"
            >
              {parseError}
            </div>
          )}

          {pendingFile && (
            <div className="p-4 rounded-xl bg-sky-200 border border-sky-300 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <FileSpreadsheet className="w-4 h-4 text-blue-700 shrink-0" />
                  <span className="truncate">{pendingFile.fileName}</span>
                </div>
                <div className="text-xs text-slate-700 font-mono tabular-nums mt-1">
                  {pendingFile.records.length} items · {pendingFile.orderCount} orders ·{' '}
                  {formatCurrency(pendingFile.totalRevenue)}
                </div>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleConfirmUpload()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
              >
                <span>{submitting ? 'Loading...' : 'Open in Dashboard'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Previously saved datasets for this account */}
          {!loadingSaved && savedDatasets.length > 0 && (
            <div className="space-y-2.5">
              <div className="text-xs font-medium text-slate-500">Your saved CSV uploads</div>
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                {savedDatasets.map((ds) => (
                  <div
                    key={ds.id}
                    className="px-4 py-3 bg-white hover:bg-slate-50 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onUseSavedDataset(ds)}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <div className="text-sm font-medium text-slate-900 truncate">
                        {ds.fileName}
                      </div>
                      <div className="text-xs font-mono text-slate-500 tabular-nums mt-0.5">
                        {ds.rowCount} items · {ds.orderCount} orders ·{' '}
                        {formatCurrency(ds.totalRevenue)}
                      </div>
                    </button>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onUseSavedDataset(ds)}
                        className="px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50 rounded-md cursor-pointer"
                      >
                        Open
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${ds.fileName}`}
                        onClick={() => void onDeleteSavedDataset(ds.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Option to skip upload and use the provided dataset */}
          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <span className="text-xs text-slate-500">
              Don&apos;t have a new file ready? Start with your existing sales sheet.
            </span>
            <button
              type="button"
              onClick={onUseDefaultDataset}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Use Provided Sales CSV</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
