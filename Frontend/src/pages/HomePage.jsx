import { Link } from 'react-router-dom';
import { ArrowRight, Moon, ShieldCheck, Sun } from 'lucide-react';
import Brand from '../components/Brand.jsx';
import SampleTest from '../components/SampleTest.jsx';
import { SCHOOL_NAME } from '../config/navigation.js';
import { homePath, useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../utils/useTheme.js';

const ROLES = [
  ['Admins set up the school', ['Create classes, subjects and chapters', 'Create logins for teachers and students', 'Compare results across classes']],
  ['Teachers run the tests', ['Add questions one by one, or upload an Excel file', 'Choose the questions, dates, time and pass mark', 'Publish to a class and see marks at once']],
  ['Students answer and learn', ['Answer one question at a time, on a phone or computer', 'Every answer is saved automatically', 'See marks, and correct answers when the teacher allows it']],
];
const STEPS = [
  ['Upload questions', 'Teachers add questions for each chapter.'],
  ['Create a test', 'Choose the questions, dates, time and pass mark.'],
  ['Students answer', 'The server keeps the time. The test submits itself when time runs out.'],
  ['See results', 'Marks are ready at once for students and staff.'],
];

export default function HomePage() {
  const { user } = useAuth();
  const [theme, toggleTheme] = useTheme();
  const target = user ? homePath(user) : '/login';
  const label = user ? 'Open my dashboard' : 'Log in';
  const themeLabel = theme === 'dark' ? 'Use light mode' : 'Use dark mode';
  return <div className="site">
    <header className="site-header"><div className="wrap"><Brand /><nav aria-label="Main"><a href="#features">Features</a><a href="#steps">How it works</a></nav>
      <button className="icon-button" onClick={toggleTheme} aria-label={themeLabel} title={themeLabel}>{theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}</button><Link className="button primary" to={target}>{label}</Link></div></header>
    <main>
      <section className="site-hero"><div className="wrap">
        <div><h1>Class tests, marked the moment they end.</h1>
          <p>Teachers build tests from their own questions. Students log in, answer, and get their marks as soon as they submit.</p>
          <div className="button-row"><Link className="button primary large" to={target}>{label} <ArrowRight size={18} /></Link><a className="button on-dark large" href="#features">See the features</a></div>
        </div><SampleTest />
      </div></section>
      <section className="site-features" id="features"><div className="wrap"><h2>One place for the whole school</h2>
        <div className="role-columns">{ROLES.map(([title, items]) => <article key={title}><h3>{title}</h3><ul>{items.map((item) => <li key={item}>{item}</li>)}</ul></article>)}</div></div></section>
      <section className="site-steps" id="steps"><div className="wrap"><h2>From questions to results in four steps</h2>
        <ol>{STEPS.map(([title, text]) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}</ol>
        <p className="site-safe"><ShieldCheck size={18} /> Correct answers are never sent to the student’s browser during a test.</p></div></section>
    </main>
    <footer className="site-footer"><div className="wrap">© {new Date().getFullYear()} {SCHOOL_NAME}</div></footer>
  </div>;
}
