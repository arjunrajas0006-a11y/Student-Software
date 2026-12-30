const text = (name, label, extra = {}) => ({ name, label, type: 'text', required: true, ...extra });
const linked = (name, label, list, parent) => ({ name, label, type: 'linked', list, parent, required: true });
const CLASS = linked('class_id', 'Class', 'classes');
const SUBJECT = linked('subject_id', 'Subject', 'subjects', 'class_id');
const CHAPTER = linked('chapter_id', 'Chapter', 'chapters', 'subject_id');

export const QUESTION_TYPES = [
  { value: 'multiple_choice', label: 'Multiple choice' },
  { value: 'true_false', label: 'True or false' },
  { value: 'fill_blank', label: 'Fill in the blank' },
];
const isType = (type) => (values) => values.type === type;
const option = (letter, required) => text(`option_${letter}`, `Option ${letter.toUpperCase()}`, { required, showIf: isType('multiple_choice') });
const choices = (values) => values.map((value) => ({ value, label: value }));

const account = [
  text('username', 'Username', { help: 'Used to log in. No spaces.', autoComplete: 'off' }),
  { name: 'password', label: 'Password', type: 'password', requiredOnCreate: true, minLength: 8, autoComplete: 'new-password', help: 'At least 8 characters.', editHelp: 'Leave blank to keep the current password.' },
  { name: 'is_active', label: 'Active (can log in)', type: 'checkbox', defaultValue: true },
];

export const resources = {
  classes: {
    title: 'Classes', singular: 'class', endpoint: '/manage/classes', description: 'Add the classes in your school.',
    fields: [text('name', 'Class name', { placeholder: 'Class 8' })],
    columns: [['name', 'Class'], ['created_at', 'Added on']],
  },
  subjects: {
    title: 'Subjects', singular: 'subject', endpoint: '/manage/subjects', description: 'Subjects taught in each class.',
    fields: [CLASS, text('name', 'Subject name', { placeholder: 'Science' })],
    columns: [['name', 'Subject'], ['class_name', 'Class'], ['created_at', 'Added on']], filters: [CLASS],
  },
  chapters: {
    title: 'Chapters', singular: 'chapter', endpoint: '/manage/chapters', description: 'Questions are stored under a chapter.',
    fields: [CLASS, SUBJECT, text('name', 'Chapter name', { placeholder: 'Light' })],
    columns: [['name', 'Chapter'], ['subject_name', 'Subject'], ['class_name', 'Class']], filters: [CLASS, SUBJECT],
  },
  students: {
    title: 'Students', singular: 'student', endpoint: '/manage/students', description: 'Add students and create their logins.',
    fields: [
      text('name', 'Name'), text('roll_number', 'Roll number'), CLASS,
      text('mobile', 'Mobile', { type: 'tel', required: false }), text('email', 'Email', { type: 'email', required: false }),
      { name: 'photo', label: 'Photo', type: 'image', folder: 'students' }, ...account,
    ],
    columns: [['name', 'Student', 'person'], ['roll_number', 'Roll no.'], ['class_name', 'Class'], ['username', 'Username'], ['mobile', 'Mobile'], ['is_active', 'Status', 'active']],
    filters: [CLASS],
  },
  teachers: {
    title: 'Teachers', singular: 'teacher', endpoint: '/manage/teachers', adminOnly: true,
    description: 'Teachers can do everything except manage other teachers.',
    fields: [text('name', 'Name'), text('mobile', 'Mobile', { type: 'tel', required: false }), text('email', 'Email', { type: 'email', required: false }), ...account],
    columns: [['name', 'Teacher', 'person'], ['username', 'Username'], ['email', 'Email'], ['mobile', 'Mobile'], ['created_at', 'Added on'], ['is_active', 'Status', 'active']],
  },
  questions: {
    title: 'Question bank', singular: 'question', endpoint: '/manage/questions', description: 'Every question you can use in a test.',
    uploadLink: true,
    fields: [
      CLASS, SUBJECT, CHAPTER,
      { name: 'type', label: 'Type', type: 'select', required: true, options: QUESTION_TYPES, defaultValue: 'multiple_choice', resets: ['correct_answer'] },
      { name: 'question', label: 'Question', type: 'textarea', required: true, wide: true },
      { name: 'image', label: 'Image', type: 'image', folder: 'questions', wide: true },
      option('a', true), option('b', true), option('c', false), option('d', false),
      { name: 'correct_answer', label: 'Correct answer', type: 'select', required: true, options: choices(['A', 'B', 'C', 'D']), showIf: isType('multiple_choice') },
      { name: 'correct_answer', label: 'Correct answer', type: 'select', required: true, options: choices(['True', 'False']), showIf: isType('true_false') },
      text('correct_answer', 'Correct answer', { showIf: isType('fill_blank'), help: 'Capital letters and extra spaces are ignored.' }),
      { name: 'marks', label: 'Marks', type: 'number', required: true, min: 0.01, max: 1000, step: 0.01, defaultValue: 1 },
    ],
    columns: [['question', 'Question', 'question'], ['type_label', 'Type'], ['chapter_name', 'Chapter'], ['subject_name', 'Subject'], ['class_name', 'Class'], ['correct_answer', 'Answer'], ['marks', 'Marks']],
    filters: [CLASS, SUBJECT, CHAPTER, { name: 'type', label: 'Type', type: 'select', options: QUESTION_TYPES }],
  },
};
