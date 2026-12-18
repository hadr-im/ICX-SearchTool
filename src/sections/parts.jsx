// Small things the opportunities and their calendar share
export const Icon = ({ d, className }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true"><path d={d} /></svg>
export const ICON = {
  Accommodation: 'M3 19v-7.5A1.5 1.5 0 0 1 4.5 10h15a1.5 1.5 0 0 1 1.5 1.5V19M3 16h18M6 10V7a1.5 1.5 0 0 1 1.5-1.5h9A1.5 1.5 0 0 1 18 7v3',
  Meals: 'M7 3v18M4.5 3v4.5a2.5 2.5 0 0 0 5 0V3M17 21V3c-2.2 1.2-3 4-3 6.5 0 1.7 1.3 2.5 3 2.5',
  Computer: 'M6 5h12a1.5 1.5 0 0 1 1.5 1.5V15h-15V6.5A1.5 1.5 0 0 1 6 5M2.5 18.5h19M4.5 15l-2 3.5M19.5 15l2 3.5',
  Transportation: 'M5 17V6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5V17zM5 11.5h14M7.5 17v2.5M16.5 17v2.5M8.2 14.3h.01M15.8 14.3h.01',
  'Flexible dates': 'M4 8.5h14.5M15 5l3.5 3.5L15 12M20 15.5H5.5M9 12l-3.5 3.5L9 19',
  booklet: 'M12 7.2C10.4 5.8 7.9 5.2 4 5.2v12.6c3.9 0 6.4.6 8 2 1.6-1.4 4.1-2 8-2V5.2c-3.9 0-6.4.6-8 2M12 7.2v12.6',
  host: 'M5 20V6.5A1.5 1.5 0 0 1 6.5 5h7A1.5 1.5 0 0 1 15 6.5V20M15 10.5h2.5A1.5 1.5 0 0 1 19 12v8M3.5 20h17M8.5 9h3M8.5 12.5h3M8.5 16h3',
  length: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M12 7.8v4.4l2.9 1.8',
  dates: 'M5.5 5.5h13A1.5 1.5 0 0 1 20 7v11.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5V7a1.5 1.5 0 0 1 1.5-1.5M4 10h16M8.5 3.5v4M15.5 3.5v4',
  slots: 'M9.5 5a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4M3.2 19c0-3 2.6-4.8 6.3-4.8s6.3 1.8 6.3 4.8M15.6 5.4a3 3 0 0 1 0 5.6M18 14.9c1.8.7 2.8 2.1 2.8 4.1',
  fee: 'M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11M17.3 9.8a5.5 5.5 0 1 1-7.4 7.4M9 7v4M16.2 13.6v3.2',
  salary: 'M4.5 6.5h15A1.5 1.5 0 0 1 21 8v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 16V8a1.5 1.5 0 0 1 1.5-1.5M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M6.3 12h.01M17.7 12h.01',
  search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.3 15.3 20 20',
  sliders: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M8 14.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5',
  close: 'M6 6l12 12M18 6 6 18',
  left: 'M14.5 6l-6 6 6 6',
  right: 'M9.5 6l6 6-6 6',
  down: 'M6 9.5l6 6 6-6',
}
// A pane of frosted glass behind whatever stands in a box (src/stage/glass.js)
export const Pane = ({ className = '' }) => <span aria-hidden="true" className={`pane ${className}`}><canvas className="frost" /></span>
