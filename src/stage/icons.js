// Line drawings used as motion graphics. Each sits in a 100 x 100 box and stands on y = 100.
const D = {
  ribat: 'M0 100H100M8 100V48H14V42H20V48H26V42H32V48H38V42H44V48H50V14H54V8H60V14H64V8H70V14H74V100M56 8V0H68V8M50 30H74M22 100V80A8 8 0 0 1 38 80V100',
  palm: 'M28 100H74M50 100C48 75 46 60 52 40M52 40C40 26 24 26 14 36M52 40C44 20 30 14 20 16M52 40C54 22 66 12 80 16M52 40C66 28 82 30 90 42M52 40C62 40 72 48 74 60M52 40C42 40 32 48 30 60',
  boat: 'M14 74H88C84 88 76 94 64 94H34C24 94 18 86 14 74ZM50 74V10M50 14C70 28 78 48 80 66H50M46 24C34 38 26 52 22 66H46M4 100C12 96 18 96 26 100S42 104 50 100S66 96 74 100S90 104 98 100',
  dome: 'M0 100H100M10 100V62H90V100M22 62A28 28 0 0 1 78 62M50 34V24M50 24A5 5 0 1 0 50.1 24M42 100V82A8 8 0 0 1 58 82V100M10 62V54M90 62V54',
  door: 'M10 100H90M20 100V44A30 30 0 0 1 80 44V100M28 100V46A22 22 0 0 1 72 46V100M50 24V100M44 66A3 3 0 1 0 44.1 66M56 66A3 3 0 1 0 56.1 66M34 52V58M40 48V54M60 48V54M66 52V58',
  sun: 'M50 32A18 18 0 1 1 49.9 32M50 20V8M50 80V92M20 50H8M80 50H92M29 29L20 20M71 29L80 20M29 71L20 80M71 71L80 80',
  moon: 'M62 20A32 32 0 1 0 82 66A26 26 0 0 1 62 20M78 22V34M72 28H84M90 44V50M87 47H93',
  note: 'M36 78A10 8 0 1 1 35.9 77M36 78V26L78 16V68A10 8 0 1 1 77.9 67M36 40L78 30',
  train: 'M20 84V34Q20 16 38 16H62Q80 16 80 34V84H20M28 34H72V54H28ZM32 70A4 4 0 1 0 32.1 70M68 70A4 4 0 1 0 68.1 70M30 84L20 100M70 84L80 100M26 92H74',
}
export const ICONS = Object.fromEntries(Object.entries(D).map(([k, d]) => [k, d.split(/(?=M)/).map((s) => { const el = document.createElementNS('http://www.w3.org/2000/svg', 'path'); el.setAttribute('d', s); return { p: new Path2D(s), len: el.getTotalLength() } })]))
// t from 0 to 1 draws every stroke of the icon, each starting a little after the last
export function drawIcon(g, name, x, y, size, rot, t, color, width = 1.6) {
  if (t <= 0) return; const parts = ICONS[name], n = parts.length, k = size / 100
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k); g.translate(-50, -100); g.strokeStyle = color; g.lineWidth = width / k; g.lineCap = g.lineJoin = 'round'
  parts.forEach((s, i) => { const a = (i / n) * 0.5, u = Math.min(1, Math.max(0, (t - a) / 0.5)); if (u <= 0) return; g.setLineDash(u < 1 ? [s.len * (1 - Math.pow(1 - u, 3)), s.len + 1] : []); g.stroke(s.p) }); g.setLineDash([]); g.restore()
}
