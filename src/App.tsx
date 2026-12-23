import { type User, onAuthStateChanged } from 'firebase/auth';
import {
  BarChart3,
  CreditCard,
  Download,
  FolderUp,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Package,
  RotateCcw,
  SlidersHorizontal,
  Table2,
  Upload,
  X,
} from 'lucide-react';
import { type ChangeEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CsvUploadPrompt } from './components/CsvUploadPrompt';
import { FilterBar } from './components/FilterBar';
import { LoginPage } from './components/LoginPage';
import { ChartStudioView } from './components/views/ChartStudioView';
import { DataLedgerView } from './components/views/DataLedgerView';
import { OverviewView } from './components/views/OverviewView';
import { PaymentsView } from './components/views/PaymentsView';
import { ProductsView } from './components/views/ProductsView';
import {
  type AuthProviderId,
  type SavedUserDataset,
  auth,
  deleteUserDataset,
  loadUserDatasets,
  saveUserDataset,
  signOutUser,
  syncUserProfile,
} from './lib/firebase';
import type { DashboardFilters, NavSection, SaleRecord, StudioLens } from './types/sales';
import {
  buildOrderMap,
  computeKpis,
  computePaymentMetrics,
  computeProductMetrics,
  computeWeekdayMetrics,
  filterRecords,
  formatDateShort,
  getDatasetBounds,
} from './utils/analytics';
import { DEFAULT_CSV_PATH, exportSalesToCsv, parseSalesCsv } from './utils/csvParser';

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  breadcrumb: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', breadcrumb: 'Overview', icon: LayoutDashboard },
  { id: 'studio', label: 'Chart Studio', breadcrumb: 'Chart Studio', icon: BarChart3 },
  { id: 'products', label: 'Products', breadcrumb: 'Products', icon: Package },
  { id: 'payments', label: 'Payments & Baskets', breadcrumb: 'Payments & Baskets', icon: CreditCard },
  { id: 'ledger', label: 'Data Ledger', breadcrumb: 'Data Ledger', icon: Table2 },
];

export default function App() {
  // Authentication & Onboarding state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [hasCompletedCsvPrompt, setHasCompletedCsvPrompt] = useState(false);
  const [savedDatasets, setSavedDatasets] = useState<SavedUserDataset[]>([]);
  const [loadingSaved, setLoadingSaved] = useState(false);
  const lastProviderRef = useRef<AuthProviderId | undefined>(undefined);

  // Dataset & Analytics state
  const [records, setRecords] = useState<SaleRecord[]>([]);
  const [datasetLabel, setDatasetLabel] = useState<string>('Sales_data_-_Sheet1.csv');
  const [isCustomDataset, setIsCustomDataset] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [studioLens, setStudioLens] = useState<StudioLens>('trend');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [filters, setFilters] = useState<DashboardFilters>({
    startDate: '',
    endDate: '',
    paymentMethod: 'ALL',
    product: 'ALL',
    orderType: 'all',
    searchQuery: '',
  });

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setHasCompletedCsvPrompt(false);
        setSavedDatasets([]);
      }
    });
    return unsubscribe;
  }, []);

  // Sync user profile and load saved Firestore datasets once authenticated
  useEffect(() => {
    if (!authReady || !user) return;
    let cancelled = false;

    const hydrateUserWorkspace = async () => {
      setLoadingSaved(true);
      try {
        const profileReady = await syncUserProfile(user, lastProviderRef.current);
        if (profileReady && !cancelled) {
          const list = await loadUserDatasets(user.uid);
          if (!cancelled) {
            setSavedDatasets(list);
          }
        }
      } catch (err) {
        console.error('Failed to sync user workspace:', err);
      } finally {
        if (!cancelled) {
          setLoadingSaved(false);
        }
      }
    };

    void hydrateUserWorkspace();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const applyParsedRecords = useCallback(
    (parsed: SaleRecord[], label: string, custom: boolean) => {
      const nextBounds = getDatasetBounds(parsed);
      setRecords(parsed);
      setDatasetLabel(label);
      setIsCustomDataset(custom);
      setError(null);
      setUploadNotice(null);
      setFilters({
        startDate: nextBounds.minDate,
        endDate: nextBounds.maxDate,
        paymentMethod: 'ALL',
        product: 'ALL',
        orderType: 'all',
        searchQuery: '',
      });
    },
    []
  );

  const loadDefaultDataset = useCallback(async () => {
    setLoading(true);
    setError(null);
    setUploadNotice(null);
    try {
      const response = await fetch(DEFAULT_CSV_PATH);
      if (!response.ok) {
        throw new Error(`Unable to load sales dataset (HTTP ${response.status}).`);
      }
      const text = await response.text();
      const parsed = parseSalesCsv(text);
      applyParsedRecords(parsed, 'Sales_data_-_Sheet1.csv', false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse CSV sales data.');
    } finally {
      setLoading(false);
    }
  }, [applyParsedRecords]);

  const bounds = useMemo(() => getDatasetBounds(records), [records]);
  const fullOrderMap = useMemo(() => buildOrderMap(records), [records]);

  const filteredRecords = useMemo(
    () => filterRecords(records, fullOrderMap, filters),
    [records, fullOrderMap, filters]
  );

  const kpis = useMemo(
    () => computeKpis(filteredRecords, fullOrderMap),
    [filteredRecords, fullOrderMap]
  );
  const productMetrics = useMemo(
    () => computeProductMetrics(filteredRecords, fullOrderMap),
    [filteredRecords, fullOrderMap]
  );
  const paymentMetrics = useMemo(
    () => computePaymentMetrics(filteredRecords),
    [filteredRecords]
  );
  const weekdayMetrics = useMemo(
    () => computeWeekdayMetrics(filteredRecords),
    [filteredRecords]
  );

  const hasActiveFilters = useMemo(() => {
    if (!bounds.minDate) return false;
    return (
      filters.startDate !== bounds.minDate ||
      filters.endDate !== bounds.maxDate ||
      filters.paymentMethod !== 'ALL' ||
      filters.product !== 'ALL' ||
      filters.orderType !== 'all' ||
      filters.searchQuery.trim().length > 0
    );
  }, [filters, bounds.minDate, bounds.maxDate]);

  const handleFilterChange = useCallback((patch: Partial<DashboardFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters({
      startDate: bounds.minDate,
      endDate: bounds.maxDate,
      paymentMethod: 'ALL',
      product: 'ALL',
      orderType: 'all',
      searchQuery: '',
    });
  }, [bounds.minDate, bounds.maxDate]);

  const handleSelectProduct = useCallback((product: string) => {
    setFilters((prev) => ({ ...prev, product }));
  }, []);

  const handleSelectPayment = useCallback((paymentMethod: string) => {
    setFilters((prev) => ({ ...prev, paymentMethod }));
  }, []);

  const handleSelectHeatmapCell = useCallback((product: string, paymentMethod: string) => {
    setFilters((prev) => {
      const sameCell = prev.product === product && prev.paymentMethod === paymentMethod;
      return {
        ...prev,
        product: sameCell ? 'ALL' : product,
        paymentMethod: sameCell ? 'ALL' : paymentMethod,
      };
    });
  }, []);

  const handleSelectCalendarDate = useCallback(
    (date: string) => {
      setFilters((prev) => {
        const sameDay = prev.startDate === date && prev.endDate === date;
        return {
          ...prev,
          startDate: sameDay ? bounds.minDate : date,
          endDate: sameDay ? bounds.maxDate : date,
        };
      });
    },
    [bounds.minDate, bounds.maxDate]
  );

  const handleOpenStudioLens = useCallback((lens: StudioLens) => {
    setStudioLens(lens);
    setActiveNav('studio');
  }, []);

  const persistUploadedDataset = useCallback(
    async (fileName: string, csvContent: string, parsed: SaleRecord[]) => {
      if (!user) return;
      try {
        const orderMap = buildOrderMap(parsed);
        const totalRevenue = parsed.reduce((s, r) => s + r.price, 0);
        const saved = await saveUserDataset(user, {
          fileName,
          rowCount: parsed.length,
          orderCount: orderMap.size,
          totalRevenue,
          csvContent,
        });
        if (saved) {
          setSavedDatasets((prev) => [saved, ...prev.filter((d) => d.id !== saved.id)].slice(0, 10));
        }
      } catch (err) {
        console.error('Could not save dataset to cloud history:', err);
      }
    },
    [user]
  );

  const handleOnboardingUpload = useCallback(
    async (payload: { fileName: string; csvContent: string; records: SaleRecord[] }) => {
      applyParsedRecords(payload.records, payload.fileName, true);
      setHasCompletedCsvPrompt(true);
      await persistUploadedDataset(payload.fileName, payload.csvContent, payload.records);
    },
    [applyParsedRecords, persistUploadedDataset]
  );

  const handleOnboardingSavedSelect = useCallback(
    (dataset: SavedUserDataset) => {
      try {
        const parsed = parseSalesCsv(dataset.csvContent);
        applyParsedRecords(parsed, dataset.fileName, true);
        setHasCompletedCsvPrompt(true);
      } catch (err) {
        setUploadNotice(
          err instanceof Error ? err.message : 'Unable to load the saved CSV dataset.'
        );
      }
    },
    [applyParsedRecords]
  );

  const handleDeleteSavedDataset = useCallback(
    async (datasetId: string) => {
      if (!user) return;
      try {
        await deleteUserDataset(user.uid, datasetId);
        setSavedDatasets((prev) => prev.filter((d) => d.id !== datasetId));
      } catch (err) {
        console.error('Failed to delete saved dataset:', err);
      }
    },
    [user]
  );

  const handleOnboardingUseDefault = useCallback(() => {
    setHasCompletedCsvPrompt(true);
    void loadDefaultDataset();
  }, [loadDefaultDataset]);

  const handleUploadCsvFromDashboard = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = parseSalesCsv(text);
      applyParsedRecords(parsed, file.name, true);
      void persistUploadedDataset(file.name, text, parsed);
    } catch (err) {
      setUploadNotice(
        err instanceof Error
          ? err.message
          : 'Could not read CSV file. Ensure it includes Order Number, Product, Price, Date, and Payment Method columns.'
      );
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setMobileMenuOpen(false);
    setHasCompletedCsvPrompt(false);
  };

  const handleExportCsv = () => {
    exportSalesToCsv(filteredRecords);
  };

  const currentNavMeta = NAV_ITEMS.find((n) => n.id === activeNav) ?? NAV_ITEMS[0];

  const activeFilterSummary = useMemo(() => {
    const parts: string[] = [];
    if (filters.startDate && filters.endDate) {
      parts.push(
        filters.startDate === filters.endDate
          ? formatDateShort(filters.startDate)
          : `${formatDateShort(filters.startDate)} – ${formatDateShort(filters.endDate)}`
      );
    }
    if (filters.paymentMethod !== 'ALL') parts.push(filters.paymentMethod);
    if (filters.product !== 'ALL') parts.push(filters.product);
    if (filters.orderType !== 'all') {
      parts.push(filters.orderType === 'multi' ? 'Multi-item orders' : 'Single-item orders');
    }
    return parts.join(' · ');
  }, [filters]);

  // 1. Auth readiness gate
  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm text-slate-300">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Loading workspace...</span>
        </div>
      </div>
    );
  }

  // 2. First screen: Login Page with analytics imagery backdrop
  if (!user) {
    return (
      <LoginPage
        onSignedIn={(providerId) => {
          lastProviderRef.current = providerId;
          setHasCompletedCsvPrompt(false);
        }}
      />
    );
  }

  // 3. Second screen: Post-login CSV Upload Prompt
  if (!hasCompletedCsvPrompt) {
    return (
      <CsvUploadPrompt
        user={user}
        savedDatasets={savedDatasets}
        loadingSaved={loadingSaved}
        onUseUploadedCsv={handleOnboardingUpload}
        onUseSavedDataset={handleOnboardingSavedSelect}
        onDeleteSavedDataset={handleDeleteSavedDataset}
        onUseDefaultDataset={handleOnboardingUseDefault}
        onSignOut={() => void handleSignOut()}
      />
    );
  }

  // 4. Main Interactive Dashboard
  return (
    <div className="relative min-h-screen text-slate-900 flex">
      {/* Scottish coastline backdrop filling all outer whitespace around cards and graphs */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none bg-gradient-to-b from-slate-200 via-sky-100 to-slate-300"
      >
        <img
          src="/src/assets/images/scotland_coast_backdrop_1798013534862.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-slate-900/10" />
      </div>

      {/* Hidden file input for CSV upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,text/csv"
        onChange={handleUploadCsvFromDashboard}
        className="hidden"
      />

      {/* Mobile sidebar backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/35 z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar Navigation */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 lg:z-20 h-screen w-[248px] shrink-0 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-14 px-5 border-b border-slate-200 flex items-center justify-between">
          <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            WeftLine
          </span>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Main workspaces">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveNav(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Dataset Source & Account Footer */}
        <div className="p-4 border-t border-slate-200 text-xs space-y-3">
          <div>
            <div className="text-slate-400">Active dataset</div>
            <div className="font-medium text-slate-800 truncate mt-0.5" title={datasetLabel}>
              {datasetLabel}
            </div>
            {records.length > 0 && (
              <div className="text-slate-500 font-mono tabular-nums mt-0.5">
                {records.length} items · {fullOrderMap.size} orders
              </div>
            )}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2">
              <button
                type="button"
                onClick={() => {
                  setHasCompletedCsvPrompt(false);
                  setMobileMenuOpen(false);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
              >
                <FolderUp className="w-3.5 h-3.5" />
                Switch CSV
              </button>
              {isCustomDataset && (
                <button
                  type="button"
                  onClick={() => void loadDefaultDataset()}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Default CSV
                </button>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="font-medium text-slate-800 truncate">
                {user.displayName || 'Signed in'}
              </div>
              {user.email && (
                <div className="text-[11px] text-slate-500 truncate" title={user.email}>
                  {user.email}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              title="Sign out"
              aria-label="Sign out"
              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md shrink-0 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        {/* Top Bar (SaaS Dashboard Top Bar Contract: Breadcrumb left, 2 primary actions right) */}
        <header className="sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 -ml-1 text-slate-600 hover:text-slate-900 rounded-md"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 whitespace-nowrap hidden sm:inline">
                Sales Analytics
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-slate-900 truncate">
                {currentNavMeta.breadcrumb}
              </h1>
              {activeFilterSummary && (
                <span className="hidden md:inline text-xs text-slate-500 truncate ml-2">
                  · {activeFilterSummary}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload CSV
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredRecords.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        </header>

        {/* Workspace Viewport */}
        <main className="flex-1 px-4 sm:px-6 py-5 max-w-[1600px] w-full mx-auto space-y-5">
          {uploadNotice && (
            <div
              role="alert"
              className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-900 flex items-center justify-between gap-4"
            >
              <span>{uploadNotice}</span>
              <button
                type="button"
                onClick={() => setUploadNotice(null)}
                className="text-amber-800 hover:text-amber-950 font-medium whitespace-nowrap cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {loading ? (
            <div className="space-y-5 animate-pulse" aria-label="Loading sales data">
              <div className="h-14 bg-white border border-slate-200 rounded-xl" />
              <div className="h-24 bg-white border border-slate-200 rounded-xl" />
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                <div className="xl:col-span-8 h-[390px] bg-white border border-slate-200 rounded-xl" />
                <div className="xl:col-span-4 h-[390px] bg-white border border-slate-200 rounded-xl" />
              </div>
            </div>
          ) : error ? (
            <section className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-lg mx-auto my-12">
              <h2 className="text-base font-semibold text-slate-900">Unable to Load Sales Data</h2>
              <p className="text-sm text-slate-600 mt-1.5">{error}</p>
              <button
                type="button"
                onClick={() => void loadDefaultDataset()}
                className="mt-5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                Retry Loading Dataset
              </button>
            </section>
          ) : (
            <>
              <FilterBar
                filters={filters}
                minDate={bounds.minDate}
                maxDate={bounds.maxDate}
                months={bounds.months}
                products={bounds.products}
                paymentMethods={bounds.paymentMethods}
                hasActiveFilters={hasActiveFilters}
                onChange={handleFilterChange}
                onReset={handleResetFilters}
              />

              {filteredRecords.length === 0 ? (
                <section className="bg-white border border-slate-200 rounded-xl p-12 text-center">
                  <SlidersHorizontal className="w-7 h-7 text-slate-400 mx-auto mb-3" />
                  <h2 className="text-base font-semibold text-slate-900">
                    No Sales Match the Active Filters
                  </h2>
                  <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                    Your current combination of date range, product, payment method, and basket type
                    returned zero transactions.
                  </p>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="mt-5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
                  >
                    Reset All Filters
                  </button>
                </section>
              ) : (
                <>
                  {activeNav === 'overview' && (
                    <OverviewView
                      records={filteredRecords}
                      kpis={kpis}
                      productMetrics={productMetrics}
                      paymentMetrics={paymentMetrics}
                      selectedProduct={filters.product}
                      selectedPayment={filters.paymentMethod}
                      onSelectProduct={handleSelectProduct}
                      onSelectPayment={handleSelectPayment}
                      onOpenStudioLens={handleOpenStudioLens}
                    />
                  )}

                  {activeNav === 'studio' && (
                    <ChartStudioView
                      activeLens={studioLens}
                      onChangeLens={setStudioLens}
                      records={filteredRecords}
                      fullOrderMap={fullOrderMap}
                      productMetrics={productMetrics}
                      weekdayMetrics={weekdayMetrics}
                      paymentMethods={bounds.paymentMethods}
                      rangeStart={filters.startDate || bounds.minDate}
                      rangeEnd={filters.endDate || bounds.maxDate}
                      selectedProduct={filters.product}
                      selectedPayment={filters.paymentMethod}
                      onSelectProduct={handleSelectProduct}
                      onSelectHeatmapCell={handleSelectHeatmapCell}
                      onSelectDate={handleSelectCalendarDate}
                    />
                  )}

                  {activeNav === 'products' && (
                    <ProductsView
                      records={filteredRecords}
                      products={productMetrics}
                      selectedProduct={filters.product}
                      onSelectProduct={handleSelectProduct}
                    />
                  )}

                  {activeNav === 'payments' && (
                    <PaymentsView
                      records={filteredRecords}
                      fullOrderMap={fullOrderMap}
                      paymentMetrics={paymentMetrics}
                      productMetrics={productMetrics}
                      paymentMethods={bounds.paymentMethods}
                      selectedPayment={filters.paymentMethod}
                      selectedProduct={filters.product}
                      onSelectPayment={handleSelectPayment}
                      onSelectProduct={handleSelectProduct}
                      onSelectHeatmapCell={handleSelectHeatmapCell}
                    />
                  )}

                  {activeNav === 'ledger' && (
                    <DataLedgerView
                      records={filteredRecords}
                      fullOrderMap={fullOrderMap}
                      searchQuery={filters.searchQuery}
                      onSearchChange={(q) => handleFilterChange({ searchQuery: q })}
                      onExportCsv={handleExportCsv}
                    />
                  )}
                </>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
