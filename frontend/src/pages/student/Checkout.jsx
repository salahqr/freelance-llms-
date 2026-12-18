import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, CheckCircle2, ExternalLink, Lock, ShieldCheck } from 'lucide-react';
import { Button, Card, ErrorState, Skeleton, StatusBadge } from '../../components/common';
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

export default function Checkout() {
  const { courseId } = useParams();
  const navigate = useNavigate();

  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [redirecting, setRedirecting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const fetchCourse = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await studentCheckoutService.getCourse(courseId);
      setCourse(res);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Could not load course details.');
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    fetchCourse();
  }, [fetchCourse]);

  const handleStripeCheckout = async () => {
    setSubmitError(null);
    setRedirecting(true);
    try {
      const res = await studentCheckoutService.createSession({
        course_id: Number(courseId),
        currency: course?.currency,
      });

      if (!res?.checkout_url) {
        throw new Error('Stripe checkout URL was not returned.');
      }

      window.location.assign(res.checkout_url);
    } catch (err) {
      setSubmitError(err?.response?.data?.message || err?.message || 'Failed to start Stripe checkout.');
      setRedirecting(false);
    }
  };

  return (
    <div style={{ maxWidth: 640, margin: '32px auto', padding: '0 20px', display: 'grid', gap: 16 }}>
      <div>
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft size={15} /> Back
        </Button>
      </div>

      <div>
        <h1 style={{ margin: 0, fontSize: 24 }}>Course Checkout</h1>
        <p className="muted small" style={{ margin: '4px 0 0' }}>
          Review your order and continue to Stripe&apos;s secure payment page.
        </p>
      </div>

      {loading ? (
        <Card style={{ padding: 20, display: 'grid', gap: 12 }}>
          <Skeleton height={26} width="60%" />
          <Skeleton height={18} width="40%" />
          <Skeleton height={80} />
        </Card>
      ) : error ? (
        <ErrorState message={error} onRetry={fetchCourse} />
      ) : course ? (
        <>
          <Card style={{ padding: 20, display: 'grid', gap: 14 }}>
            <div className="row between" style={{ gap: 12, alignItems: 'flex-start', flexWrap: 'wrap' }}>
              <div style={{ display: 'grid', gap: 6 }}>
                <div className="row" style={{ gap: 8 }}>
                  {course.level && <StatusBadge status={course.level} label={course.level} />}
                  <span className="xs muted row" style={{ gap: 4 }}>
                    <BookOpen size={13} /> {course.lessons_count} lessons
                  </span>
                </div>
                <h2 style={{ margin: 0, fontSize: 19 }}>{course.title}</h2>
                <div className="xs muted">Instructor: {course.teacher_name}</div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div className="xs muted">Total</div>
                <div className="strong" style={{ fontSize: 24, color: 'var(--color-primary-text)' }}>
                  {course.price > 0 ? formatMoney(course.price, course.currency) : 'Free'}
                </div>
              </div>
            </div>

            {course.description && (
              <p className="small muted" style={{ margin: 0 }}>{course.description}</p>
            )}
          </Card>

          <Card style={{ padding: 20, display: 'grid', gap: 14 }}>
            {course.already_enrolled ? (
              <div style={{ display: 'grid', gap: 12 }}>
                <div className="row small strong" style={{ gap: 8, color: 'var(--color-success, #16a34a)' }}>
                  <CheckCircle2 size={18} /> You are already enrolled in this course.
                </div>
                <div>
                  <Button onClick={() => navigate('/student/progress')}>Go to My Progress</Button>
                </div>
              </div>
            ) : course.price <= 0 ? (
              <div className="small muted">
                This course is free and does not require Stripe payment. Enroll directly from the course page.
              </div>
            ) : (
              <>
                <div style={{ display: 'grid', gap: 6 }}>
                  <div className="strong small">Secure Checkout via Stripe</div>
                  <p className="xs muted" style={{ margin: 0 }}>
                    You will be redirected to Stripe to complete your payment safely. Once confirmed, you&apos;ll return here automatically and your enrollment will activate immediately.
                  </p>
                </div>

                {submitError && (
                  <div className="small" style={{ padding: '10px 12px', borderRadius: 10, background: 'var(--color-danger-soft)', color: 'var(--color-danger)' }}>
                    {submitError}
                  </div>
                )}

                <div className="row between" style={{ flexWrap: 'wrap', gap: 12, marginTop: 4 }}>
                  <span className="xs muted row" style={{ gap: 6 }}>
                    <Lock size={14} /> Encrypted by Stripe · <ShieldCheck size={14} /> Instant access
                  </span>
                  <Button onClick={handleStripeCheckout} disabled={redirecting}>
                    {redirecting ? 'Redirecting to Stripe...' : (
                      <>
                        Pay {formatMoney(course.price, course.currency)} with Stripe <ExternalLink size={15} />
                      </>
                    )}
                  </Button>
                </div>
              </>
            )}
          </Card>
        </>
      ) : null}
    </div>
  );
}