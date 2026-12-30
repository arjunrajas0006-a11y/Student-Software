import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import ResultView from '../components/ResultView.jsx';
import PageSkeleton from '../components/Skeleton.jsx';
import { Alert, PageHeader } from '../components/ui.jsx';
import { useFetch } from '../utils/useFetch.js';

export default function ResultPage({ portal }) {
  const { attemptId } = useParams();
  const student = portal === 'student';
  const { data: result, error } = useFetch(`${student ? '/student' : '/manage'}/results/${attemptId}`);
  const back = <Link className="button secondary" to={student ? '/student/results' : '/results'}><ArrowLeft size={17} /> All results</Link>;
  if (error) return <div className="page-stack"><Alert>{error}</Alert>{back}</div>;
  if (!result) return <PageSkeleton />;
  return <div className="page-stack">
    <PageHeader title={result.test_name} description={`${student ? '' : `${result.student_name}, roll no. ${result.roll_number} · `}${result.class_name} · ${result.subject_name}`}>{back}</PageHeader>
    <ResultView result={result} />
  </div>;
}
