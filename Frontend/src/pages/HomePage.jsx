import { Link } from 'react-router-dom';
import { ArrowRight, Check, Clock, FileSpreadsheet, ListChecks, PencilLine, School, ShieldCheck, Trophy } from 'lucide-react';
import Brand from '../components/Brand.jsx';
import { SCHOOL_NAME } from '../config/navigation.js';
import { homePath, useAuth } from '../context/AuthContext.jsx';

const FEATURES = [
  [School, 'Set up', 'Classes, subjects, chapters and student logins, all created by the school.'],
  [FileSpreadsheet, 'Question upload', 'Add questions one by one, or many together from an Excel file.'],
  [ListChecks, 'Tests', 'Pick questions, set the time and pass mark, then publish to a class.'],
  [PencilLine, 'Answering', 'One question at a time. Every answer is saved automatically.'],
  [Clock, 'Timer', 'The server keeps the time, and the test submits itself when time runs out.'],
  [Trophy, 'Results', 'Marks, percentage and pass or fail, ready when the test is submitted.'],
];
const STEPS = [
  ['Upload questions', 'Teachers add questions for each chapter.'],
  ['Create a test', 'Choose the questions, dates, time and pass mark.'],
  ['Students answer', 'Students log in and answer before time runs out.'],
  ['See results', 'Marks are ready at once for students and staff.'],
];

function Preview() {
  return <div className="preview" aria-hidden="true">
    <div className="preview-bar"><i /><i /><i /><span>Sample test</span><b><Clock size={13} /> 12:40</b></div>
    <div className="preview-body">
      <div className="preview-side">{['Set up', 'Questions', 'Tests', 'Results'].map((item, index) => <span key={item} className={index === 2 ? 'on' : ''}>{item}</span>)}</div>
      <div className="preview-main">
        <small>Question 3 of 10</small><strong>Which mirror is used in vehicle side mirrors?</strong>
        {['Plane', 'Concave', 'Convex'].map((item, index) => <span key={item} className={`preview-option ${index === 2 ? 'on' : ''}`}><b>{'ABC'[index]}</b>{item}</span>)}
        <div className="preview-notes"><span className="orange"><b>7 left</b>Questions to answer</span><span className="green"><b>Saved</b>Answers are kept</span></div>
      </div>
    </div>
  </div>;
}

export default function HomePage() {
  const { user } = useAuth();
  const target = user ? homePath(user) : '/login';
  const label = user ? 'Open my dashboard' : 'Log in';
  return <div className="site">
    <div className="site-strip"><div className="wrap">Online tests for students and teachers</div></div>
    <header className="site-header"><div className="wrap"><Brand /><nav aria-label="Main"><a href="#features">Features</a><a href="#steps">How it works</a></nav><Link className="button primary" to={target}>{label}</Link></div></header>
    <main>
      <section className="site-hero"><div className="wrap">
        <div><span className="eyebrow">School test software</span><h1>Upload questions. Run tests. <em>See results.</em></h1>
          <p>Teachers create tests from their own questions. Students log in, answer, and get their marks as soon as they submit.</p>
          <div className="button-row"><Link className="button primary large" to={target}>{label} <ArrowRight size={18} /></Link><a className="button secondary large" href="#features">See the features</a></div>
          <div className="check-pills">{['Excel upload', 'Automatic marking', 'Works on phones'].map((item) => <span key={item}><Check size={14} strokeWidth={3} />{item}</span>)}</div>
        </div><Preview />
      </div></section>
      <section className="site-features" id="features"><div className="wrap"><span className="eyebrow">Features</span><h2>Everything needed for a class test</h2>
        <div className="feature-grid">{FEATURES.map(([Icon, title, text]) => <article className="card" key={title}><span className="icon-tile"><Icon size={24} /></span><h3>{title}</h3><p>{text}</p></article>)}</div></div></section>
      <section className="site-steps" id="steps"><div className="wrap"><span className="eyebrow">How it works</span><h2>From questions to results in four steps</h2>
        <ol>{STEPS.map(([title, text]) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}</ol>
        <p className="site-safe"><ShieldCheck size={18} /> Correct answers are never sent to the student’s browser during a test.</p></div></section>
    </main>
    <footer className="site-footer"><div className="wrap">© {new Date().getFullYear()} {SCHOOL_NAME}</div></footer>
  </div>;
}
