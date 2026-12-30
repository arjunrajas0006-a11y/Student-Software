import {
  BookOpen, ClipboardList, FileSpreadsheet, GraduationCap, HelpCircle, LayoutDashboard, Layers, Library,
  School, Trophy, UserCog, UserRound,
} from 'lucide-react';

export const SCHOOL_NAME = import.meta.env.VITE_SCHOOL_NAME || 'Student Software';

const DASHBOARD = { items: [{ label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard }] };
const PEOPLE = [{ label: 'Students', path: '/manage/students', icon: GraduationCap }];
const ACADEMICS = { caption: 'Classes and chapters', items: [
  { label: 'Classes', path: '/manage/classes', icon: School },
  { label: 'Subjects', path: '/manage/subjects', icon: BookOpen },
  { label: 'Chapters', path: '/manage/chapters', icon: Layers },
] };
const QUESTIONS = { caption: 'Questions', items: [
  { label: 'Question bank', path: '/manage/questions', icon: HelpCircle },
  { label: 'Upload from Excel', path: '/questions/upload', icon: FileSpreadsheet },
] };
const TESTS = { caption: 'Tests', items: [
  { label: 'Tests', path: '/tests', icon: ClipboardList },
  { label: 'Results', path: '/results', icon: Trophy },
] };

/** Admins start with people and classes; teachers start with tests and questions. */
export const navigation = {
  admin: [DASHBOARD, { caption: 'People', items: [...PEOPLE, { label: 'Teachers', path: '/manage/teachers', icon: UserCog }] }, ACADEMICS, QUESTIONS, TESTS],
  teacher: [DASHBOARD, TESTS, QUESTIONS, { caption: 'People', items: PEOPLE }, ACADEMICS],
  student: [
    { items: [
      { label: 'My tests', path: '/student', icon: Library, end: true },
      { label: 'My results', path: '/student/results', icon: Trophy },
    ] },
  ],
};

export const ROLE_LABEL = { admin: 'Admin', teacher: 'Teacher', student: 'Student' };
export const roleOf = (user) => ['admin', 'teacher'].find((role) => user?.roles?.includes(role)) || 'student';

const pick = (role, ...paths) => paths.map((path) => navigation[role].flatMap((group) => group.items).find((item) => item.path === path));
/** The bar at the bottom of the screen on phones. */
export const quickNavigation = {
  admin: pick('admin', '/dashboard', '/manage/students', '/tests', '/results'),
  teacher: pick('teacher', '/dashboard', '/manage/questions', '/tests', '/results'),
  student: [...navigation.student[0].items, { label: 'My profile', path: '/student/profile', icon: UserRound }],
};

/** The menu entry for a page, used by the top bar. */
export function findPage(role, pathname) {
  const matches = navigation[role].flatMap((group) => group.items.map((item) => ({ ...item, caption: group.caption })))
    .filter((item) => pathname === item.path || pathname.startsWith(`${item.path}/`));
  return matches.sort((a, b) => b.path.length - a.path.length)[0];
}
