import type { OrderSummary, PaymentMetric, ProductMetric, SaleRecord } from '../../types/sales';
import { BasketAnalysisChart } from '../charts/BasketAnalysisChart';
import { PaymentBreakdownChart } from '../charts/PaymentBreakdownChart';
import { PaymentTimeStackChart } from '../charts/PaymentTimeStackChart';
import { ProductPaymentHeatmap } from '../charts/ProductPaymentHeatmap';

interface PaymentsViewProps {
  records: SaleRecord[];
  fullOrderMap: Map<string, OrderSummary>;
  paymentMetrics: PaymentMetric[];
  productMetrics: ProductMetric[];
  paymentMethods: string[];
  selectedPayment: string;
  selectedProduct: string;
  onSelectPayment: (method: string) => void;
  onSelectProduct: (product: string) => void;
  onSelectHeatmapCell: (product: string, paymentMethod: string) => void;
}

export function PaymentsView({
  records,
  fullOrderMap,
  paymentMetrics,
  productMetrics,
  paymentMethods,
  selectedPayment,
  selectedProduct,
  onSelectPayment,
  onSelectProduct,
  onSelectHeatmapCell,
}: PaymentsViewProps) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-4 flex flex-col [&>section]:flex-1">
          <PaymentBreakdownChart
            metrics={paymentMetrics}
            selectedPayment={selectedPayment}
            onSelectPayment={onSelectPayment}
          />
        </div>
        <div className="xl:col-span-8">
          <PaymentTimeStackChart records={records} paymentMethods={paymentMethods} />
        </div>
      </div>

      <BasketAnalysisChart
        records={records}
        fullOrderMap={fullOrderMap}
        onSelectProduct={onSelectProduct}
      />

      <ProductPaymentHeatmap
        products={productMetrics}
        paymentMethods={paymentMethods}
        selectedProduct={selectedProduct}
        selectedPayment={selectedPayment}
        onSelectCell={onSelectHeatmapCell}
      />
    </div>
  );
}
