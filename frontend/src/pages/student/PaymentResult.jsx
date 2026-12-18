import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Clock, RefreshCw, XCircle } from 'lucide-react';
import { Button, Card, Skeleton, StatusBadge } from '../../components/common';
import { studentCheckoutService } from '../../services/student/checkoutService';

const formatMoney = (amount, currency = 'USD') => {
  if (amount === null || amount === undefined) return '—';
  const code = String(currency || 'USD').toUpperCase();
  const num = Number(amount);
  if (Number.isNaN(num)) return `${amount} ${code}`;
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).format(num);
  } catch {
    return `${num.toFixed(2)} ${code}`;
  }
};

export default function PaymentResult() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const sessionId = searchParams.get('session_id');
  const queryStatus = searchParams.get('status');
  const cancelledCourseId = searchParams.get('course_id');

  const [loading, setLoading] = useState(Boolean(sessionId));
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const verifiedRef = useRef(false);

  const verify = async (id) => {
    setLoading(true);
    setError(null);
    try {
      const res = await studentCheckoutService.verifySession(id);
      setResult(res);

      if (res?.verified) {
        // Notify student enrollments state (e.g. Salah's enrollmentsSlice) once server confirms payment
        window.dispatchEvent(new CustomEvent('lancehub:enrollment-confirmed', { detail: res }));
      }
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Failed to verify payment with server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!sessionId || verifiedRef.current) return;
    verifiedRef.current = true;
    verify(sessionId);
  }, [sessionId]);

  if (queryStatus === 'cancelled' && !sessionId) {
    return (
      <div style={{ maxWidth: 540, margin: '48px auto', padding: '0 20px' }}>
        <Card style={{ padding: 28, textAlign: 'center', display: 'grid', gap: 14, justifyItems: 'center' }}>
          <XCircle size={48} color="var(--color-warning, #f59e0b)" />
          <h1 style={{ margin: 0, fontSize: 22 }}>Payment Cancelled</h1>
          <p className="small muted" style={{ margin: 0 }}>
            You cancelled the Stripe checkout before completing payment. No charge was made.
          </p>
          <div className="row" style={{ gap: 10, marginTop: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            {cancelledCourseId && (
              <Button onClick={() => navigate(`/checkout/${cancelledCourseId}`)}>Try Again</Button>
            )}
            <Button variant="ghost" onClick={() => navigate('/student/progress')}>Back to Dashboard</Button>
          </div>
        </Card>
      </div>
    );
  }

  if (!sessionId) {
    return (
      <div style={{ maxWidth: 540, margin: '48px auto', padding: '0 20px' }}>
        <Card style={{ padding: 28, textAlign: 'center', display: 'grid', gap: 14, justifyItems: 'center' }}>
          <AlertTriangle size={48} color="var(--color-danger, #dc2626)" />
          <h1 style={{ margin: 0, fontSize: 22 }}>Missing Payment Reference</h1>
          <p className="small muted" style={{ margin: 0 }}>
            We could not find a Stripe checkout session to verify.
          </p>
          <Button onClick={() => navigate('/student/progress')}>Go to My Progress</Button>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div style={{ maxWidth: 540, margin: '48px auto', padding: '0 20px' }}>
        <Card style={{ padding: 28, display: 'grid', gap: 14 }}>
          <h1 style={{ margin: 0, fontSize: 20 }}>Confirming your payment...</h1>
          <p className="small muted" style={{ margin: 0 }}>
            Verifying your transaction with Stripe and activating your course enrollment.
          </p>
          <Skeleton height={20} width="70%" />
          <Skeleton height={90} />
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ maxWidth: 540, margin: '48px auto', padding: '0 20px' }}>
        <Card style={{ padding: 28, textAlign: 'center', display: 'grid', gap: 14, justifyItems: 'center' }}>
          <XCircle size={48} color="var(--color-danger, #dc2626)" />
          <h1 style={{ margin: 0, fontSize: 22 }}>Verification Failed</h1>
          <p className="small muted" style={{ margin: 0 }}>{error}</p>
          <div className="row" style={{ gap: 10, marginTop: 8 }}>
            <Button onClick={() => verify(sessionId)}>
              <RefreshCw size={15} /> Retry Verification
            </Button>
            <Button variant="ghost" onClick={() => navigate('/student/progress')}>My Progress</Button>
          </div>
        </Card>
      </div>
    );
  }

  const payment = result?.payment;

  if (result?.verified) {
    return (
      <div style={{ maxWidth: 560, margin: '48px auto', padding: '0 20px' }}>
        <Card style={{ padding: 28, textAlign: 'center', display: 'grid', gap: 14, justifyItems: 'center' }}>
          <CheckCircle2 size={50} color="var(--color-success, #16a34a)" />
          <h1 style={{ margin: 0, fontSize: 24 }}>Payment Successful</h1>
          <p className="small muted" style={{ margin: 0 }}>
            Your payment was verified by the server and your course enrollment is now active.
          </p>

          {payment && (
            <Card style={{ width: '100%', padding: 16, textAlign: 'left', display: 'grid', gap: 8 }}>
              <div className="row between small">
                <span className="muted">Course</span>
                <strong>{payment.course_title}</strong>
              </div>
              <div className="row between small">
                <span className="muted">Amount Paid</span>
                <strong>{formatMoney(payment.amount, payment.currency)}</strong>
              </div>
              <div className="row between small">
                <span className="muted">Method</span>
                <strong style={{ textTransform: 'capitalize' }}>{payment.payment_method}</strong>
              </div>
              <div className="row between small" style={{ gap: 12 }}>
                <span className="muted">Session ID</span>
                <strong className="xs" style={{ wordBreak: 'break-all', textAlign: 'right' }}>{payment.transaction_id}</strong>
              </div>
              <div className="row between small">
                <span className="muted">Status</span>
                <StatusBadge status={payment.status} label={payment.status} />
              </div>
            </Card>
          )}

          <div className="row" style={{ gap: 10, marginTop: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            <Button onClick={() => navigate('/student/progress')}>Go to My Progress</Button>
            <Button variant="ghost" onClick={() => navigate('/student/results')}>Results & Feedback</Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 540, margin: '48px auto', padding: '0 20px' }}>
      <Card style={{ padding: 28, textAlign: 'center', display: 'grid', gap: 14, justifyItems: 'center' }}>
        <Clock size={48} color="var(--color-warning, #f59e0b)" />
        <h1 style={{ margin: 0, fontSize: 22 }}>Payment Not Completed</h1>
        <p className="small muted" style={{ margin: 0 }}>
          Current payment status: <strong>{result?.status || 'pending'}</strong>. If you just paid, click retry in a few seconds.
        </p>
        <div className="row" style={{ gap: 10, marginTop: 8 }}>
          <Button onClick={() => verify(sessionId)}>
            <RefreshCw size={15} /> Check Again
          </Button>
          {payment?.course_id && (
            <Button variant="ghost" onClick={() => navigate(`/checkout/${payment.course_id}`)}>
              Back to Checkout
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}