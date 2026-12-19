// Every word and fact on the site.
import { allowed } from './photos.js'
// f: the point of the photo that sits in the centre of the lens. z: zoom. tall: the same for phones, when it needs to differ.
// sky: how far the photo may slide down when there is only plain sky at its top (the sky is continued).
export const SITE = 'Hadrumet ICX Searchtool', BRAND = ['Hadrumet', 'ICX Searchtool'] // in the browser tab, and in the navbar
export const HERO = [
  { photo: 'mosque', f: [0.45, 0.5], z: 1.02, name: 'The Great Mosque', ar: 'الجامع الكبير', line: 'Built in the 9th century, between stone walls and tall palms.' },
  { photo: 'medina', f: [0.42, 0.55], z: 1.02, name: 'The medina', ar: 'المدينة العتيقة', line: 'The walled old town, a UNESCO World Heritage site next to the port.' },
  { photo: 'market', f: [0.5, 0.55], z: 1, name: 'The souk', ar: 'السوق', line: 'Stalls of fresh fruit and vegetables in the heart of the medina.' },
  { photo: 'fort', f: [0.5, 0.5], z: 1.02, name: 'The Ribat', ar: 'الرباط', line: 'A fortress about 1,200 years old. Climb the tower for the view.' },
  { photo: 'shore', f: [0.5, 0.45], z: 1, name: 'The seafront', ar: 'الواجهة البحرية', line: 'Waves and golden rocks, a short walk from the old town.' },
  { photo: 'port', f: [0.5, 0.42], z: 1, name: 'The port', ar: 'الميناء', line: 'Fishing boats and nets in the last light of the day.' },
  { photo: 'hergla', f: [0.49, 0.5], z: 1.04, name: 'Hergla', ar: 'هرقلة', line: 'A fishing village north of Sousse. Come early and watch the sun rise over the sea.' },
  { photo: 'takrouna', f: [0.7, 0.42], z: 1.04, tall: { f: [0.6, 0.45], z: 1.04 }, name: 'Takrouna', ar: 'تكرونة', line: 'An Amazigh village on top of a rock. Stay for the sunset.' },
  { photo: 'quay', f: [0.45, 0.5], z: 1.02, name: 'Port El Kantaoui', ar: 'مرسى القنطاوي', line: 'White houses and boats around a marina, just north of the city.' },
  { photo: 'masts', f: [0.35, 0.4], z: 1, name: 'Kantaoui marina', ar: 'مارينا القنطاوي', line: 'Masts and palm trees, as the first lights come on.' },
  { photo: 'dusk', f: [0.45, 0.6], z: 1, name: 'Evening in Kantaoui', ar: 'المساء في القنطاوي', line: 'Café terraces and small shops under the palm trees.' },
  { photo: 'fountain', f: [0.52, 0.55], z: 1, name: 'Kantaoui fountain', ar: 'نافورة القنطاوي', line: 'Jets of water lit in every colour after dark.' },
]
// The stops on the trail. shots: one photo for a stop, or two when the second shows another place, each [photo, focus x, focus y, zoom].
// a: the text with the first photo, b: with the second. ink: dark text, for a light part of the map.
export const BENEFITS = [
  { id: 'centre', title: ['Close to', 'everything'], shots: [['aerial', 0.5, 0.45, 1.3]], a: 'Sousse is in the middle of Tunisia, so you can visit a new city every weekend.', list: [['Monastir', '30 min'], ['El Jem', '1 h'], ['Kairouan', '1 h'], ['Tunis', '2 h']] },
  { id: 'transport', ink: true, title: ['Cheap and easy', 'to get around'], shots: [allowed(['taxis', 0.42, 0.5, 1], ['train', 0.5, 0.5, 1.1])], a: 'You can always find a taxi, bus, metro or louage (shared minibus). Monastir by metro costs about 2 dinars (€0.60).' },
  { id: 'beaches', title: ['Beautiful', 'beaches'], shots: [['beach', 0.28, 0.35, 1.1]], a: 'Soft sand and clear water, right next to the city. In summer the sea gets as warm as 26 °C.' },
  { id: 'stones', title: ['Beach, nature', 'and history'], shots: [['ribat', 0.28, 0.15, 1.1]], a: 'You get it all in one place: beaches, nature, an old town protected by UNESCO, and a fortress more than 1,000 years old.' },
  { id: 'sun', title: ['Sunny most', 'of the year'], shots: [['stalls', 0.47, 0.5, 1]], a: 'Sousse gets about 3,200 hours of sunshine a year. That is almost nine hours a day on average.' },
  { id: 'night', title: ['Great', 'nightlife'], shots: [allowed(['saloon', 0.43, 0.5, 1], ['concert', 0.5, 0.45, 1.15])], a: 'Sousse has some of the best nightlife in Tunisia. Choose between beach clubs, cafés, pubs and live shows in the open air.' },
]
// Who we are, after the trail
export const COMMITTEE = {
  photo: 'kasbah', f: [0.8, 0.53], z: 1.2, tall: { f: [0.86, 0.47], z: 1.15 },
  title: ['AIESEC', 'in Hadrumet'],
  text: [
    'We are one of the 11 local committees of AIESEC in Tunisia, founded in Sousse on 14 February 2009. Since then, we have been shaping young leaders and writing history.',
    'Hadrumet was the name of Sousse in Roman times, when the city played a big part in the history of Tunisia. What people built back then still stands today as ruins.',
  ],
}
// color: of the official logo. w: how wide its name is beside a mark of 676
// about: Selim's text under the logo (a shorter version of his, chosen with him) on the page of the programme. Until there is one, the page shows `line`
export const PROGRAMMES = {
  'global-volunteer': { name: 'Global Volunteer', color: '#f85a40', w: 790, photo: 'walls', f: [0.62, 0.55], line: 'Join a local project for a few weeks and leave it better than you found it.', stay: '6 to 8 weeks', about: 'Global Volunteer is an international programme for young people aged 18–30. Volunteer abroad on a social impact project, gain cross-cultural experience and build the leadership skills that shape your personal and professional growth. More than a volunteer journey, it is an adventure that helps build a better, more connected world.' },
  'global-talent': { name: 'Global Talent', color: '#0cb9c1', w: 677, photo: 'beacon', f: [0.5, 0.6], line: 'Take an internship in a Tunisian company and build your career by the sea.', stay: '6 to 78 weeks', about: 'Global Talent is a transformative internship experience designed for ambitious young professionals aged 18–30. We connect emerging talent with world-class opportunities, fostering career development, cross-cultural collaboration, and global networking in today’s interconnected business landscape.' },
  'global-teacher': { name: 'Global Teacher', color: '#f48924', w: 683, photo: 'fondouk', f: [0.58, 0.55], line: 'Teach in a local school or language centre, and learn as much as your students do.', stay: '9 to 78 weeks', about: 'Global Teacher is an empowering international programme that connects passionate young educators aged 18–30 with teaching opportunities abroad. Through this experience, you’ll inspire students, share knowledge across cultures, and contribute to shaping future generations. Beyond the classroom, you’ll gain invaluable cross-cultural understanding, professional teaching experience, and personal growth. It’s more than just a teaching role.' },
}
// The links to the committee's sheets: the addresses of the web apps made from scripts/sheets/web.gs, each ends in /exec. One if both sheets are in
// the same spreadsheet, otherwise two. While there is none, the site shows the sample rows below.
export const SHEETS = ['https://script.google.com/macros/s/AKfycbwrxkse2o72BrkyOaCN1IpV77jHsyMHeI_chy2c61eTNMkNcp40C2HUeUuYe2He_8LY/exec']
// The open opportunities, in the shape of the committee's sheet (one row per opportunity, the same columns).
// SAMPLE DATA, shown only without a link: the first three rows come from the sheet, the others mix their values, with meals and computers made up so that
// every filter finds something. dates: the column "Fixed / Flexible". jd: the link of the JD booklet, typed in by the committee.
const ROWS = [
  { project: 'Scale Up! [4 weeks]', link: 'https://aiesec.org/', provider: 'So cute', status: 'open', total: 6, available: 3, start: '2027-06-30', end: '2027-07-28', dates: '', fee: 102, discount: null, accommodation: 'Provided & Covered', food: '0 meal(s)', transport: 'Not provided', computer: '', jd: 'https://aiesec.org/' },
  { project: 'Fingerprint [4 weeks]', link: 'https://aiesec.org/', provider: 'So cute', status: 'open', total: 1, available: 1, start: '2027-06-30', end: '2027-07-28', dates: '', fee: 102, discount: null, accommodation: 'Provided & Covered', food: '0 meal(s)', transport: 'Not provided', computer: '', jd: 'https://aiesec.org/' },
  { project: 'Fingerprint [4 weeks]', link: 'https://aiesec.org/', provider: 'atpec', status: 'open', total: 5, available: 5, start: '2027-05-31', end: '2027-06-28', dates: 'Flexible', fee: 102, discount: null, accommodation: 'Provided & Covered', food: '', transport: 'Not provided', computer: '' },
  { project: 'Scale Up! [4 weeks]', link: 'https://aiesec.org/', provider: 'atpec', status: 'open', total: 5, available: 2, start: '2027-05-31', end: '2027-06-28', dates: 'Flexible', fee: 102, discount: null, accommodation: 'Provided & Covered', food: '2 meal(s)', transport: 'Provided & Not Covered', computer: 'Provided & Covered', jd: 'https://aiesec.org/' },
  { project: 'Fingerprint [4 weeks]', link: 'https://aiesec.org/', provider: 'So cute', status: 'open', total: 6, available: 4, start: '2027-06-30', end: '2027-07-28', dates: '', fee: 102, discount: null, accommodation: 'Provided & Covered', food: '0 meal(s)', transport: 'Provided & Covered', computer: 'Provided & Covered' },
  { project: 'Scale Up! [4 weeks]', link: 'https://aiesec.org/', provider: 'So cute', status: 'open', total: 1, available: 1, start: '2027-05-31', end: '2027-06-28', dates: '', fee: 102, discount: null, accommodation: 'Provided & Covered', food: '1 meal(s)', transport: 'Not provided', computer: '' },
]
// Global Talent and Global Teacher also say what they pay, and some of them last longer. They have no fee (Selim, 18 December 2026).
// The salaries and the lengths are made up, like the rest of the last three rows.
const JOBS = [
  { salary: 600 }, { salary: 750 }, { salary: 900 },
  { salary: 1000, project: 'Scale Up! [24 weeks]', end: '2027-11-15' }, { salary: 800, project: 'Fingerprint [12 weeks]', end: '2027-09-22' }, { salary: 650, project: 'Scale Up! [26 weeks]', end: '2027-11-29' },
]
const WORK = ROWS.map((o, i) => ({ ...o, fee: null, ...JOBS[i] }))
export const OPENINGS = { 'global-volunteer': ROWS, 'global-talent': WORK, 'global-teacher': WORK }
// The filters Selim asked for. The salary is in dinars per month, a short term lasts up to 12 weeks (both confirmed by Selim, 18 December 2026).
export const PROJECTS = ['Heartbeat', 'Global Classroom', 'Youth for Impact', 'Fingerprint', 'Happy Bus', 'Explorer', 'Raise Your Voice', 'On the Map', 'Skill Up', 'Equify', 'Green Leaders', 'Aquatica', 'Rooted', 'Scale Up', 'Myself My World']
export const CURRENCY = 'TND', SHORT = 12
export const STEPS = [['Choose an opportunity', 'Look through the open opportunities below and pick the one that fits you.'], ['Apply and interview', 'Send your application, then meet the host and our team in an online interview.'], ['Book your flight', 'Fly to Monastir, only 20 km from Sousse, or to Tunis, about 2 hours away.'], ['Land in Sousse', 'Our team welcomes you and helps you feel at home from the first day.']]
// The photos of the steps after the first, whose lens holds the photo of the programme, as [photo, focus x, focus y, zoom]: a hand writing
// in a notebook beside a laptop and a suitcase in an airport terminal (both chosen by Selim: the steps show the step itself, not Sousse), and the shadow of a plane on the sea as it comes in to land. The last one stays behind the open opportunities.
export const WAY = [['notes', 0.5, 0.5, 1.05], ['suitcase', 0.68, 0.55, 1.05], ['coast', 0.5, 0.62, 1.1]]
