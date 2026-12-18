import { useAsync, useDocumentTitle } from '../../hooks';
import { homeService } from '../../services/public/homeService';
import AnimatedBackground from '../../components/public/landing/AnimatedBackground';
import HeroSection from '../../components/public/landing/HeroSection';
import StatsStrip from '../../components/public/landing/StatsStrip';
import LearningJourney from '../../components/public/landing/LearningJourney';
import FeatureBentoGrid from '../../components/public/landing/FeatureBentoGrid';
import CoursePreview from '../../components/public/landing/CoursePreview';
import DashboardPreview from '../../components/public/landing/DashboardPreview';
import FreelancePrep from '../../components/public/landing/FreelancePrep';
import Testimonials from '../../components/public/landing/Testimonials';
import CallToAction from '../../components/public/landing/CallToAction';
import '../../components/public/landing/landing.css';

export default function Home() {
  useDocumentTitle('');
  const { data, loading, error, reload } = useAsync(() => homeService.get(), []);

  const featured = data?.featured_courses || [];
  const popular = data?.popular_courses || [];
  const allCourses = [...featured, ...popular].filter((c, i, list) => list.findIndex((x) => x.id === c.id) === i);

  return (
    <div className="lh-landing">
      <AnimatedBackground />
      <HeroSection stats={data?.stats} course={featured[0]} hasFree={allCourses.some((c) => Number(c.price) === 0)} />
      <StatsStrip stats={data?.stats} />
      <LearningJourney />
      <FeatureBentoGrid instructors={data?.instructors} courses={allCourses} />
      <CoursePreview featured={featured} popular={popular} loading={loading} error={error} onRetry={reload} />
      <DashboardPreview courses={popular} />
      <FreelancePrep courses={popular} />
      <Testimonials reviews={data?.reviews} />
      <CallToAction />
    </div>
  );
}
