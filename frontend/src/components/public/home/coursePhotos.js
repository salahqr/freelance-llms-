const files = import.meta.glob('../../../assets/images/home/*.webp', { eager: true, import: 'default' });
const asset = (name) => files[`../../../assets/images/home/${name}.webp`];

const photo = (name, alt, author, slug) => ({
  small: asset(`${name}-sm`),
  large: asset(name),
  alt,
  credit: { author, source: `https://unsplash.com/photos/${slug}` },
});

export const PHOTO_SETS = [
  {
    match: /react|front|javascript|web dev/i,
    photos: [
      photo('react-laptop-code', 'Laptop with code on a developer desk', 'jstrippa', 'black-laptop-computer-turned-on-on-table-vpOeXr5wmR4'),
      photo('react-editor', 'Code editor showing React source code', 'juanjodev02', 'code-editor-displaying-react-source-code-mZnx9429i94'),
      photo('react-macbook-code', 'Laptop with source code by a sunlit wall', 'emilep', 'macbook-pro-showing-programming-language-xrVDYZRGdw4'),
    ],
  },
  {
    match: /laravel|php|backend|\bapis?\b/i,
    photos: [
      photo('laravel-neon-monitors', 'Programmer monitors with code under neon light', 'jakubzerdzicki', 'computer-screens-displaying-code-with-neon-lighting-WD7S-Lz12Es'),
      photo('laravel-code-screen', 'Screen full of backend code', 'cdr6934', 'a-computer-screen-with-a-bunch-of-code-on-it-ieic5Tq8YMk'),
      photo('laravel-programmer-desk', 'Programmer coding at a desk with several monitors', 'jakubzerdzicki', 'programmer-coding-at-a-desk-with-several-monitors-bWVBCDtTRJI'),
    ],
  },
  {
    match: /python|data|analy|\bai\b|automation/i,
    photos: [
      photo('python-analytics', 'Analytics charts on a laptop screen', 'lukechesser', 'graphs-of-performance-analytics-on-a-laptop-screen-JKUTrJ4vK00'),
      photo('python-dashboard', 'Data dashboard on a laptop', 'kmuza', 'laptop-computer-on-glass-top-table-hpjSkU2UYSU'),
      photo('python-monitoring', 'Monitoring screen with data metrics', 'dawson2406', 'turned-on-monitoring-screen-qwtCeJ5cLYs'),
    ],
  },
  {
    match: /figma|\bui\b|\bux\b|design/i,
    photos: [
      photo('figma-interface', 'Interface design work on a laptop', 'tirzavandijk', 'macbook-pro-displaying-computer-icons-o1SKqmgSDbg'),
      photo('figma-wireframes', 'Designer sketching wireframes on a tablet', 'alvarordesign', 'tablet-with-wireframe-sketches-on-desk-KxVlKiqQObU'),
      photo('figma-sticky-notes', 'Team planning a user flow with sticky notes', 'uxindo', 'person-writing-on-white-paper-qC2n6RQU4Vw'),
    ],
  },
  {
    match: /flutter|mobile|android|\bios\b|\bapps?\b|upwork|fiverr|profile/i,
    photos: [
      photo('flutter-app-phone', 'Mobile app dashboard on a phone', 'tranmautritam', 'person-holding-black-android-smartphone-QwAL909kTiY'),
      photo('flutter-app-screens', 'Two phones showing app screens', 'charlesdeluvio', 'black-samsung-galaxy-smartphone-on-white-surface-cZr2sgaxy3Q'),
      photo('flutter-app-laptop', 'Testing a mobile app next to a laptop', 'olafval', 'person-holding-black-and-white-ceramic-mug-UTk9cXzYWAg'),
    ],
  },
  {
    match: /docker|kubernetes|devops|cloud|server|toolkit/i,
    photos: [
      photo('docker-servers', 'Server hardware in a data center', 'winstonchen', 'close-up-of-server-cooling-fans-in-a-vibrant-data-center-iZe21DzHnUg'),
      photo('docker-network', 'Network cables connected to a switch', 'albertstoynov', 'a-close-up-of-a-network-with-wires-connected-to-it-dyUp7WPu5q4'),
      photo('docker-cables', 'Blue network cables in a server rack', 'scottrodgerson', 'a-bunch-of-blue-wires-connected-to-each-other-PSpf_XgOM5w'),
    ],
  },
  {
    match: /hack|secur|cyber/i,
    photos: [
      photo('security-desk', 'Security engineer working on laptops', 'jefflssantos', 'person-using-laptop-computers-9SoCnyQmkzI'),
      photo('security-panel', 'Glowing circuit panel', 'adigold1', 'teal-led-panel-EUsVwEOsblE'),
      photo('security-hacker-screens', 'Security analyst working across several screens', 'juliolopez', 'hacker-in-hoodie-working-on-multiple-computer-screens-hLAmfdxGlls'),
    ],
  },
  {
    match: /freelanc|client|business|career/i,
    photos: [
      photo('freelance-window', 'Freelancer working on a laptop by the window', 'getrodeo', 'a-woman-sitting-on-a-window-sill-using-a-laptop-zWQsz8ol8Uo'),
      photo('freelance-workspace', 'Home office workspace with a laptop', 'mikeyharris', 'macbook-pro-on-brown-wooden-table-kw0z6RyvC0s'),
      photo('freelance-smiling', 'Freelancer smiling while working on a laptop', 'goodfacesagency', 'man-in-black-crew-neck-t-shirt-using-macbook-DSj40n6beGk'),
    ],
  },
];

export const WHY_PHOTOS = {
  team: photo('why-team', 'Learners collaborating on laptops', 'anniespratt', 'group-of-people-using-laptop-computer-QckxruozjRg'),
  student: photo('why-student', 'Student working on a laptop', 'disruptxn', 'man-in-grey-shirt-using-grey-laptop-computer-7d4LREDSPyQ'),
};

export const STUDENT_CHARACTER = asset('student-character');

export function assignPhotoSets(courses) {
  const used = new Set();
  const byCourse = new Map();
  const place = (course, index) => {
    used.add(index);
    byCourse.set(course.id, index);
  };
  for (const course of courses) {
    const index = PHOTO_SETS.findIndex((set, i) => !used.has(i) && set.match.test(course.title));
    if (index !== -1) place(course, index);
  }
  for (const course of courses) {
    if (byCourse.has(course.id)) continue;
    const index = PHOTO_SETS.findIndex((_, i) => !used.has(i));
    place(course, index === -1 ? course.id % PHOTO_SETS.length : index);
  }
  return byCourse;
}

export function orbitSlots(courses) {
  const byCourse = assignPhotoSets(courses);
  const courseForSet = new Map([...byCourse].map(([courseId, setIndex]) => [setIndex, courses.find((c) => c.id === courseId)]));
  const slots = [];
  for (const variant of [0, 1, 2]) {
    PHOTO_SETS.forEach((set, i) => slots.push({ key: `${i}-${variant}`, photo: set.photos[variant], course: courseForSet.get(i) || null }));
  }
  return slots;
}

export function coursePhoto(course, byCourse) {
  if (course.thumbnail && !String(course.thumbnail).startsWith('preset:')) return { large: course.thumbnail, alt: course.title };
  return PHOTO_SETS[byCourse.get(course.id) ?? course.id % PHOTO_SETS.length].photos[0];
}
