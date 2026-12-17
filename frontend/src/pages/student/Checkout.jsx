import { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, CreditCard, ShieldCheck } from 'lucide-react';
import { Button, Card, StatusBadge } from '../../components/common';
import { studentCheckoutService } from '../../services/student/checkoutService';

const PAYMENT_METHODS = [
  { value: 'card', label: 'Credit / Debit Card' },
  { value: 'cliq', label: 'CliQ / Instant Transfer' },
  { value: 'wallet', label: 'Mobile Wallet' },
];

const CURRENCIES = ['JOD', 'USD', 'EUR'];

const formatMoney = (amount, currency = 'JOD') => {
  if (amount === null || amount === undefined) return '—';
  const code = String(currency || 'JOD').toUpperCase();
  const num = Number(amount);
  if (Number.isNaN(num)) return `${amount} ${code}`;
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).format(num);
  } catch {
    return `${num.toFixed(2)} ${code}`;
  }
};

export default function Checkout() {
  const { courseId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const courseState = location.state?.course || null;

  const [paymentMethod, setPaymentMethod] = useState('card');
  const [currency, setCurrency] = useState('JOD');
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [receipt, setReceipt] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (paymentMethod === 'card' && (!cardHolder.trim() || cardNumber.replace(/\s+/g, '').length < 12)) {
      setError('Please enter valid cardholder name and card number.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await studentCheckoutService.checkout({
        course_id: Number(courseId),
        payment_method: paymentMethod,
        currency,
      });
      const payload = res?.payment ? res : res?.data || res;
      setReceipt(payload);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Payment failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (receipt?.payment) {
    const { payment } = receipt;
    return (
      <div style={{ maxWidth: 560, margin: '0 auto', display: 'grid', gap: 16 }}>
        <Card style={{ padding: 24, textAlign: 'center', display: 'grid', gap: 12, justifyItems: 'center' }}>
          <CheckCircle2 size={46} color="var(--color-success, #16a34a)" />
          <h1 style={{ margin: 0, fontSize: 22 }}>Payment Successful</h1>
          <p className="small muted" style={{ margin: 0 }}>
            Your enrollment is now active and you can start learning immediately.
          </p>

          <Card style={{ width: '100%', padding: 16, textAlign: 'left', display: 'grid', gap: 8 }}>
            <div className="row between small">
              <span className="muted">Course</span>
              <strong>{payment.course_title}</strong>
            </div>
            <div className="row between small">
              <span className="muted">Transaction ID</span>
              <strong>{payment.transaction_id}</strong>
            </div>
            <div className="row between small">
              <span className="muted">Amount Paid</span>
              <strong>{formatMoney(payment.amount, payment.currency)}</strong>
            </div>
            <div className="row between small">
              <span className="muted">Payment Method</span>
              <strong style={{ textTransform: 'uppercase' }}>{payment.payment_method}</strong>
            </div>
            <div className="row between small">
              <span className="muted">Status</span>
              <StatusBadge status={payment.status} label={payment.status} />
            </div>
          </Card>

          <div className="row" style={{ gap: 10, marginTop: 8 }}>
            <Button onClick={() => navigate('/student/progress')}>Go to My Progress</Button>
            <Button variant="ghost" onClick={() => navigate('/student/results')}>View Results</Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 600, margin: '0 auto', display: 'grid', gap: 16 }}>
      <div>
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft size={15} /> Back
        </Button>
      </div>

      <div>
        <h1 style={{ margin: 0, fontSize: 24 }}>Course Checkout</h1>
        <p className="muted small" style={{ margin: '4px 0 0' }}>
          Complete your payment to unlock full course access.
        </p>
      </div>

      <Card style={{ padding: 18 }}>
        <div className="row between" style={{ gap: 12, flexWrap: 'wrap' }}>
          <div>
            <div className="xs muted">Course</div>
            <div className="strong">{courseState?.title || `Course #${courseId}`}</div>
          </div>
          {courseState?.price !== undefined && (
            <div className="strong" style={{ fontSize: 20 }}>
              {formatMoney(courseState.price, currency)}
            </div>
          )}
        </div>
      </Card>

      <Card style={{ padding: 20 }}>
        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
          <div>
            <label className="filter-label" style={{ display: 'block', marginBottom: 6 }}>Payment Method</label>
            <div style={{ display: 'grid', gap: 8 }}>
              {PAYMENT_METHODS.map((method) => (
                <label
                  key={method.value}
                  className="row small"
                  style={{
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: `1px solid ${paymentMethod === method.value ? 'var(--color-primary, #4f46e5)' : 'var(--color-border, #e5e7eb)'}`,
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    value={method.value}
                    checked={paymentMethod === method.value}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  />
                  <CreditCard size={16} />
                  <span>{method.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="checkout-currency" className="filter-label" style={{ display: 'block', marginBottom: 6 }}>
              Currency
            </label>
            <select
              id="checkout-currency"
              className="filter-select"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              style={{ width: '100%' }}
            >
              {CURRENCIES.map((code) => (
                <option key={code} value={code}>{code}</option>
              ))}
            </select>
          </div>

          {paymentMethod === 'card' && (
            <div style={{ display: 'grid', gap: 12 }}>
              <div>
                <label htmlFor="card-holder" className="filter-label" style={{ display: 'block', marginBottom: 4 }}>
                  Cardholder Name
                </label>
                <input
                  id="card-holder"
                  type="text"
                  className="filter-select"
                  style={{ width: '100%' }}
                  placeholder="Full name on card"
                  value={cardHolder}
                  onChange={(e) => setCardHolder(e.target.value)}
                  required
                />
              </div>

              <div>
                <label htmlFor="card-number" className="filter-label" style={{ display: 'block', marginBottom: 4 }}>
                  Card Number
                </label>
                <input
                  id="card-number"
                  type="text"
                  className="filter-select"
                  style={{ width: '100%' }}
                  placeholder="4242 4242 4242 4242"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label htmlFor="card-expiry" className="filter-label" style={{ display: 'block', marginBottom: 4 }}>
                    Expiry Date
                  </label>
                  <input
                    id="card-expiry"
                    type="text"
                    className="filter-select"
                    style={{ width: '100%' }}
                    placeholder="MM/YY"
                    value={expiry}
                    onChange={(e) => setExpiry(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label htmlFor="card-cvv" className="filter-label" style={{ display: 'block', marginBottom: 4 }}>
                    CVV
                  </label>
                  <input
                    id="card-cvv"
                    type="password"
                    className="filter-select"
                    style={{ width: '100%' }}
                    placeholder="123"
                    maxLength={4}
                    value={cvv}
                    onChange={(e) => setCvv(e.target.value)}
                    required
                  />
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="small" style={{ color: 'var(--color-danger, #dc2626)', padding: '8px 12px', borderRadius: 8, background: '#fef2f2' }}>
              {error}
            </div>
          )}

          <div className="row between" style={{ marginTop: 6, flexWrap: 'wrap', gap: 10 }}>
            <span className="xs muted row" style={{ gap: 6 }}>
              <ShieldCheck size={15} /> Instant enrollment upon confirmation
            </span>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Processing...' : 'Confirm & Pay'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}