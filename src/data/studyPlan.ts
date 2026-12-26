import { MilestoneItem, StudyTask, TimetableBlock } from '../types';

export const DAILY_TIMETABLE: TimetableBlock[] = [
  {
    id: 'block-exam-a',
    timeRange: '07:30-09:00',
    startMinutes: 7 * 60 + 30,
    endMinutes: 9 * 60,
    label: 'Exam Block A (hardest subject)',
    category: 'EXAMS',
  },
  {
    id: 'block-breakfast',
    timeRange: '09:00-09:30',
    startMinutes: 9 * 60,
    endMinutes: 9 * 60 + 30,
    label: 'Breakfast',
    isBreak: true,
  },
  {
    id: 'block-dsa',
    timeRange: '09:30-10:45',
    startMinutes: 9 * 60 + 30,
    endMinutes: 10 * 60 + 45,
    label: 'DSA',
    category: 'DSA',
  },
  {
    id: 'block-exam-b',
    timeRange: '11:00-12:30',
    startMinutes: 11 * 60,
    endMinutes: 12 * 60 + 30,
    label: 'Exam Block B',
    category: 'EXAMS',
  },
  {
    id: 'block-lunch',
    timeRange: '12:30-15:00',
    startMinutes: 12 * 60 + 30,
    endMinutes: 15 * 60,
    label: 'Lunch and Rest',
    isBreak: true,
  },
  {
    id: 'block-cyber',
    timeRange: '15:00-17:00',
    startMinutes: 15 * 60,
    endMinutes: 17 * 60,
    label: 'Cybersecurity (10 min break midway)',
    category: 'CYBERSECURITY',
  },
  {
    id: 'block-exercise',
    timeRange: '17:00-18:00',
    startMinutes: 17 * 60,
    endMinutes: 18 * 60,
    label: 'Exercise / Outdoors',
    isBreak: true,
  },
  {
    id: 'block-flask',
    timeRange: '18:00-19:15',
    startMinutes: 18 * 60,
    endMinutes: 19 * 60 + 15,
    label: 'Flask (StudyTrack project)',
    category: 'FLASK',
  },
  {
    id: 'block-recall',
    timeRange: '20:30-21:00',
    startMinutes: 20 * 60 + 30,
    endMinutes: 21 * 60,
    label: "Recall: flashcards and tomorrow's plan",
    category: 'EXAMS',
  },
  {
    id: 'block-sleep',
    timeRange: 'By 23:00',
    startMinutes: 23 * 60,
    endMinutes: 23 * 60 + 59,
    label: 'Sleep target',
    isBreak: true,
  },
];

interface RawDayPlan {
  day: number;
  isSunday?: boolean;
  exams: string;
  cybersecurity: string;
  dsa: string;
  flask: string;
}

export const RAW_30_DAY_PLAN: RawDayPlan[] = [
  {
    day: 1,
    exams: 'List syllabus, mark weak units; learn A',
    cybersecurity: 'Set up Ubuntu; pwd, ls, cd, cat',
    dsa: '2 easy arrays (Two Sum, Contains Duplicate)',
    flask: "Build StudyTrack's home page (venv, install Flask)",
  },
  {
    day: 2,
    exams: 'A, B (Learn & 1-page notes)',
    cybersecurity: 'Bandit 0-3',
    dsa: '2 easy arrays (Valid Anagram, Best Time to Buy and Sell Stock)',
    flask: 'Subject list and subject page (routes, URL variables)',
  },
  {
    day: 3,
    exams: 'C, D',
    cybersecurity: 'Bandit 4-6; find, file',
    dsa: '2 easy hashing (Group Anagrams, Product of Array Except Self)',
    flask: 'Turn pages into Jinja templates (loops, conditions)',
  },
  {
    day: 4,
    exams: 'E, A',
    cybersecurity: 'Bandit 7-9; grep, sort, uniq, pipes',
    dsa: '1 easy, 1 medium (Arrays & hashing)',
    flask: 'Shared layout and styling (inheritance, static files)',
  },
  {
    day: 5,
    exams: 'B, C',
    cybersecurity: 'Permissions: chmod, chown, users',
    dsa: '1 easy, 1 medium (Arrays & hashing)',
    flask: 'Add-topic form (GET, POST, redirect)',
  },
  {
    day: 6,
    exams: 'D, E',
    cybersecurity: 'Bandit 10-12; write Linux cheat sheet',
    dsa: '2 re-solves (Arrays & hashing)',
    flask: 'Save subjects and topics (Flask-SQLAlchemy)',
  },
  {
    day: 7,
    isSunday: true,
    exams: 'Mock 1 on A and B (2 h), mark it (1 h)',
    cybersecurity: '1 h: redo 5 Bandit levels unaided',
    dsa: 'Weekly review',
    flask: 'Show saved data on the pages; push to GitHub',
  },
  {
    day: 8,
    exams: 'A, B',
    cybersecurity: 'THM: What is Networking?, Intro to LAN',
    dsa: '2 two pointers (Valid Palindrome, Two Sum II)',
    flask: 'Reorganise the app (app factory, config)',
  },
  {
    day: 9,
    exams: 'C, D',
    cybersecurity: 'OSI and TCP/IP; THM OSI Model',
    dsa: '2 two pointers (3Sum, Container With Most Water)',
    flask: 'Split subjects and topics into modules (blueprints)',
  },
  {
    day: 10,
    exams: 'E, A',
    cybersecurity: 'IP, subnets, ports, TCP vs UDP',
    dsa: '2 sliding window (Longest Substring Without Repeating Characters + 1)',
    flask: 'Add revision status to topics (Flask-Migrate)',
  },
  {
    day: 11,
    exams: 'B, C',
    cybersecurity: 'DNS and HTTP; use dig, curl -v',
    dsa: '1 sliding window, 1 stack (Valid Parentheses)',
    flask: 'Rebuild the add form properly (Flask-WTF)',
  },
  {
    day: 12,
    exams: 'D, E',
    cybersecurity: 'Wireshark: find DNS query and TCP handshake',
    dsa: '2 stack (Min Stack, Daily Temperatures)',
    flask: 'Edit and delete topics (CSRF protection)',
  },
  {
    day: 13,
    exams: 'PYQ on A, B',
    cybersecurity: 'Nmap your own machine: -sV; explain each port',
    dsa: '2 re-solves',
    flask: 'Reject bad input and confirm actions (validators, flash)',
  },
  {
    day: 14,
    isSunday: true,
    exams: 'Mock 2 on C and D',
    cybersecurity: '1 h: write packet-capture notes',
    dsa: 'Weekly review',
    flask: 'Edit and delete subjects; update README',
  },
  {
    day: 15,
    exams: 'Fix mock errors; A',
    cybersecurity: 'CIA triad, threats, vulnerabilities, risk',
    dsa: '2 binary search (Binary Search, Search Insert Position)',
    flask: 'Login and logout (password hashing, Flask-Login)',
  },
  {
    day: 16,
    exams: 'B, C',
    cybersecurity: 'Hashing vs encryption vs encoding; salting',
    dsa: '2 binary search (Search in Rotated Sorted Array, Koko Eating Bananas)',
    flask: 'Sign-up page (unique users)',
  },
  {
    day: 17,
    exams: 'D, E',
    cybersecurity: 'Project 1: file hash integrity checker',
    dsa: '2 linked list (Reverse Linked List, Merge Two Sorted Lists)',
    flask: 'Give each subject an owner (relationships)',
  },
  {
    day: 18,
    exams: 'A, B',
    cybersecurity: 'Processes, services, ps, ss, /var/log',
    dsa: '2 linked list (Linked List Cycle, Remove Nth Node From End)',
    flask: 'Lock every page to its owner (authorisation checks)',
  },
  {
    day: 19,
    exams: 'C, D',
    cybersecurity: 'Project 2: port scanner for localhost',
    dsa: '1 linked list, 1 re-solve',
    flask: 'Search and filter topics (query parameters)',
  },
  {
    day: 20,
    exams: 'PYQ on E, A',
    cybersecurity: 'Project 3: failed-login log analyser',
    dsa: '2 re-solves',
    flask: 'Progress bar per subject (database counts)',
  },
  {
    day: 21,
    isSunday: true,
    exams: 'Mock 3 on E and A',
    cybersecurity: '1 h: READMEs for the 3 scripts',
    dsa: 'Timed set: 2 problems, 45 min',
    flask: 'Add exam dates to subjects; push',
  },
  {
    day: 22,
    exams: 'Revise A, B',
    cybersecurity: 'Burp setup; PortSwigger "Getting started"',
    dsa: '2 tree traversal (Inorder Traversal, Level Order Traversal)',
    flask: 'Exam countdown dashboard (date handling)',
  },
  {
    day: 23,
    exams: 'Revise C, D',
    cybersecurity: 'SQL injection: theory, 2 Apprentice labs',
    dsa: '2 tree depth and shape (Maximum Depth, Invert Binary Tree, Same Tree)',
    flask: 'Test adding and editing topics (pytest)',
  },
  {
    day: 24,
    exams: 'Revise E, A',
    cybersecurity: 'Access control and IDOR: 2 labs',
    dsa: '2 binary search tree (Validate BST + 1 BST problem)',
    flask: "Test that user 2 cannot open user 1's data",
  },
  {
    day: 25,
    exams: 'PYQ on B, C',
    cybersecurity: 'Authentication: 2 Apprentice labs',
    dsa: '1 BFS, 1 medium tree',
    flask: 'Secure the config (debug off, secrets in environment)',
  },
  {
    day: 26,
    exams: 'PYQ on D, E',
    cybersecurity: 'Cross-site scripting: 2 Apprentice labs',
    dsa: '2 re-solves',
    flask: 'Friendly 403 and 404 pages; UI cleanup',
  },
  {
    day: 27,
    exams: 'Weakest two units',
    cybersecurity: 'Write up 2 labs: cause, impact, fix',
    dsa: '2 mixed',
    flask: 'README, screenshots, requirements.txt',
  },
  {
    day: 28,
    isSunday: true,
    exams: 'Full mock on A (3 h)',
    cybersecurity: '1 h: review write-ups',
    dsa: 'Timed set: 2 problems',
    flask: 'Demo StudyTrack to a friend; note feedback',
  },
  {
    day: 29,
    exams: 'Full mocks on B and C (split across both blocks)',
    cybersecurity: 'Redo 2 labs unaided',
    dsa: '2 re-solves',
    flask: 'Fix the bugs from the demo',
  },
  {
    day: 30,
    exams: 'Full mocks on D and E',
    cybersecurity: 'Skills check (without notes), plan month 2',
    dsa: '1 easy, 1 medium',
    flask: 'Final push and short demo video',
  },
];

export function buildInitialTasksByDay(): Record<number, StudyTask[]> {
  const result: Record<number, StudyTask[]> = {};
  for (const row of RAW_30_DAY_PLAN) {
    result[row.day] = [
      {
        id: `d${row.day}-exams`,
        day: row.day,
        title: row.exams,
        category: 'EXAMS',
        plannedMinutes: 180,
        actualMinutes: 0,
        completed: false,
        notes: '',
      },
      {
        id: `d${row.day}-cyber`,
        day: row.day,
        title: row.cybersecurity,
        category: 'CYBERSECURITY',
        plannedMinutes: row.isSunday ? 60 : 120,
        actualMinutes: 0,
        completed: false,
        notes: '',
      },
      {
        id: `d${row.day}-dsa`,
        day: row.day,
        title: row.dsa,
        category: 'DSA',
        plannedMinutes: row.day === 21 ? 45 : 75,
        actualMinutes: 0,
        completed: false,
        notes: '',
      },
      {
        id: `d${row.day}-flask`,
        day: row.day,
        title: row.flask,
        category: 'FLASK',
        plannedMinutes: 75,
        actualMinutes: 0,
        completed: false,
        notes: '',
      },
      {
        id: `d${row.day}-recall`,
        day: row.day,
        title: "Recall: flashcards and tomorrow's plan",
        category: 'EXAMS',
        plannedMinutes: 30,
        actualMinutes: 0,
        completed: false,
        notes: '',
      },
    ];
  }
  return result;
}

export const INITIAL_MILESTONES: MilestoneItem[] = [
  // Day 7
  { id: 'm7-cyber', byDay: 7, category: 'CYBERSECURITY', text: 'Bandit up to level 12', completed: false },
  { id: 'm7-dsa', byDay: 7, category: 'DSA', text: '10 total new DSA problems', completed: false },
  { id: 'm7-flask', byDay: 7, category: 'FLASK', text: 'Pages and models work (StudyTrack)', completed: false },
  { id: 'm7-exams', byDay: 7, category: 'EXAMS', text: 'Mock 1 done', completed: false },
  // Day 14
  { id: 'm14-cyber', byDay: 14, category: 'CYBERSECURITY', text: 'Explain DNS, TCP handshake, HTTP', completed: false },
  { id: 'm14-dsa', byDay: 14, category: 'DSA', text: '21 total new DSA problems', completed: false },
  { id: 'm14-flask', byDay: 14, category: 'FLASK', text: 'CRUD works in browser', completed: false },
  { id: 'm14-exams', byDay: 14, category: 'EXAMS', text: 'Mock 2 above your Mock 1 score', completed: false },
  // Day 21
  { id: 'm21-cyber', byDay: 21, category: 'CYBERSECURITY', text: '3 scripts on GitHub', completed: false },
  { id: 'm21-dsa', byDay: 21, category: 'DSA', text: '32 total new DSA problems', completed: false },
  { id: 'm21-flask', byDay: 21, category: 'FLASK', text: 'Login and data isolation', completed: false },
  { id: 'm21-exams', byDay: 21, category: 'EXAMS', text: 'All units covered once', completed: false },
  // Day 30
  { id: 'm30-cyber', byDay: 30, category: 'CYBERSECURITY', text: '8 web labs, 2 write-ups', completed: false },
  { id: 'm30-dsa', byDay: 30, category: 'DSA', text: '45 or more DSA problems', completed: false },
  { id: 'm30-flask', byDay: 30, category: 'FLASK', text: 'Tests pass, README done', completed: false },
  { id: 'm30-exams', byDay: 30, category: 'EXAMS', text: 'All subjects mocked', completed: false },
];

export const SKILLS_CHECK_DAY_30 = [
  'Find a file containing a given string without notes',
  'Explain what happens when you type a URL',
  'Tell hashing from encryption (and encoding)',
  'Show how to fix SQL injection and IDOR',
];

export const GITHUB_PORTFOLIO_CHECKLIST = [
  '1. File integrity checker',
  '2. Port scanner (with a clear authorised-use note)',
  '3. Log analyser using sample logs',
  '4. StudyTrack with a security review: what you tested, found and fixed',
  '5. Lab write-ups in your own words (never publish Bandit passwords)',
];
