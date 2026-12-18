import { useAsync, useDocumentTitle } from '../../hooks';
import { homeService } from '../../services/public/homeService';
import HeroSection from '../../components/public/home/HeroSection';
import NumbersSection from '../../components/public/home/NumbersSection';
import CourseShowcase from '../../components/public/home/CourseShowcase';
import LearningPaths from '../../components/public/home/LearningPaths';
import AdvisorSection from '../../components/public/home/AdvisorSection';
import WhySection from '../../components/public/home/WhySection';
import '../../components/public/home/home.css';

const NO_COURSES = [];

export default function Home() {
  useDocumentTitle('');
  const { data, loading, error, reload } = useAsync(() => homeService.get(), []);
  const courses = data?.courses || NO_COURSES;

  return (
    <div className="hm-page">
      <HeroSection courses={courses} courseCount={data?.stats?.courses ?? null} loading={loading} />
      <NumbersSection stats={data?.stats} />
      <CourseShowcase courses={courses} loading={loading} error={error} onRetry={reload} />
      <LearningPaths courses={courses} loading={loading} />
      <AdvisorSection />
      <WhySection />
    </div>
  );
}
