import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import ResultView from '../components/ResultView.jsx';
import Spinner from '../components/Spinner.jsx';
import { Alert, PageHeader } from '../components/ui.jsx';
import { useFetch } from '../utils/useFetch.js';

export default function ResultPage({ portal }) {
  const { attemptId } = useParams();
  const student = portal === 'student';
  const { data: result, error } = useFetch(`${student ? '/student' : '/manage'}/results/${attemptId}`);
  const back = <Link className="button secondary" to={student ? '/student/results' : '/results'}><ArrowLeft size={17} /> All results</Link>;
  if (error) return <div className="page-stack"><Alert>{error}</Alert>{back}</div>;
  if (!result) return <Spinner />;
  return <div className="page-stack">
    <PageHeader eyebrow={`${result.class_name} · ${result.subject_name}`} title={result.test_name} description={student ? 'Your result' : `${result.student_name}, roll no. ${result.roll_number}`}>{back}</PageHeader>
    <ResultView result={result} />
  </div>;
}
