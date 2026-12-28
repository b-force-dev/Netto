// Kleine, schaalbare tekeningen. Alleen de drie oorspronkelijke puzzels laden een 3D-wereld.
const yellow = '#ffdb4a', honey = '#ef8b32', white = '#fff8ec', ice = '#a3d8ff';
const red = '#ff6253', mint = '#5cf2c4', blue = '#427af9', navy = '#182260', lilac = '#cbafff';
const path = (d, fill = white) => `<path d="${d}" fill="${fill}"/>`;
const line = (d, stroke = navy, width = 4) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const box = (x, y, w, h, fill, r = 4) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const dot = (x, y, r, fill = white) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const oval = (cx, cy, rx, ry, fill) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
const spin = (angle, shapes) => `<g transform="rotate(${angle} 50 50)">${shapes}</g>`;
const times = (n, fn) => Array.from({ length:n }, (_, i) => fn(i)).join('');
const eyes = dot(39,51,3.8,navy)+dot(61,51,3.8,navy);
const mountain = path('M4 82 40 22 55 48 68 29 97 82Z',ice) + path('M40 22 44 82H4Z',blue) + path('M24 49 40 22 55 48 45 45 38 53 33 46Z') + path('M55 48 68 29 82 54 68 49 61 57Z') + path('M44 82 68 51 74 82Z',blue);
const frame = box(8,15,84,72,honey,8)+box(8,10,84,72,yellow,8)+box(16,18,68,56,navy,3);
const time = dot(50,53,41,honey)+dot(50,49,41,yellow)+dot(50,49,33,white)+line('M50 25v24l16 10',navy,6)+dot(50,49,5,red);
const ring = '<ellipse cx="50" cy="50" rx="43" ry="15" fill="none" stroke="#bcf7ff" stroke-width="4"/>';
const art = {
  dog: oval(50,49,35,34,'#f3a859')+spin(18,oval(17,51,13,26,'#9b5335'))+spin(-18,oval(83,51,13,26,'#9b5335'))+oval(50,65,21,17,'#ffe0a2')+oval(51,78,7,10,'#ff7783')+dot(36,46,5,navy)+dot(64,46,5,navy)+dot(37,44,1.7)+dot(65,44,1.7)+line('M38 68q6 7 12-1 6 8 12 1M50 68v-6',navy,3)+oval(50,59,9,6,navy),
  jet: spin(32,path('M50 3Q54 9 55 36L87 77H56L53 91H47L44 77H13L45 36Q46 9 50 3Z',ice)+path('M50 3V90H47L44 77H13L45 36Q46 9 50 3Z')+path('M19 69 44 43 40 65ZM81 69 56 43 60 65Z',white)+line('M47 29h6',navy,3)+line('M32 80v8m36-8v8',red,4)),
  paper: path('M7 36 96 10 54 92 42 57Z')+path('M7 36 96 10 42 57Z',ice)+path('M34 51 96 10 42 57 32 77Z',blue)+path('M42 57 32 77 47 70Z',navy),
  elephant: dot(25,41,23,lilac)+dot(75,41,23,lilac)+dot(23,43,17,'#e998bd')+dot(77,43,17,'#e998bd')+oval(50,43,28,32,ice)+path('M27 58Q23 70 17 70Q32 82 40 62ZM73 58Q77 70 83 70Q68 82 60 62Z')+dot(38,45,4,navy)+dot(62,45,4,navy)+line('M50 57v16q0 20 18 10',ice,17)+line('M45 67h9m-8 7h8','#6093d7',2),
  music: path('M33 24 83 11V66H74V30L42 38V76H33Z',honey)+path('M30 19 80 6V65H72V25L38 34V74H30Z',yellow)+oval(25,75,14,11,honey)+oval(24,72,14,11,yellow)+oval(67,66,14,11,honey)+oval(66,63,14,11,yellow)+line('M13 21v10M8 26h10',mint),
  burger: box(10,66,80,22,honey,11)+box(10,64,80,16,yellow,8)+box(7,51,86,16,'#7c3d37',8)+path('M11 49H90L69 66 44 53Z',yellow)+box(9,43,82,10,red,5)+line('M11 43q10-8 20 0t20 0 20 0 18 0',mint,9)+path('M9 39Q13 8 50 8T91 39Z',honey)+path('M11 34Q18 7 50 7T89 34Z',yellow)+line('M30 24l3-2m15-7 2 3m16 2 3 2M47 29l2-2',white,3),
  art: frame+box(18,20,64,52,ice,1)+dot(66,34,8,yellow)+path('M18 72V55l21-20 23 25 10-10 10 7v15Z',blue)+path('M18 72V56l22-8 30 24Z',mint)+line('M17 14h36',white,2),
  balloon: line('M49 66c-12 9 10 12-2 26',white,3)+path('M42 70 50 59 58 70Z',red)+oval(50,36,29,33,red)+oval(45,34,23,29,'#ff8777')+line('M33 32q0-9 9-14',white,6)+line('M80 55v14m-7-7h14',yellow,4),
  tunnel: path('M7 79V50C7-5 93-5 93 50V79Z',ice)+path('M18 79V51C18 9 82 9 82 51V79Z',navy)+path('M36 58H64L90 91H10Z',blue)+line('M42 59 25 90m33-31 17 31',white,5)+line('M38 68h24M32 79h36',yellow),
  mountain: mountain + line('M40 23V5',white,3)+path('M41 5v13l21-7Z',red),
  ball: dot(50,51,41,ice)+dot(48,47,38,white)+path('m50 33 15 11-6 17H41L35 44ZM31 15 49 9 62 12 50 19ZM13 33 22 40 17 56 9 54ZM80 28 90 44 87 55 77 42ZM19 77 32 67 46 79 42 89ZM62 86 65 73 80 68 82 76Z',navy)+line('M50 33V14M35 44l-18 2m25 14-13 13m29-13 12 16m-6-32 19-9',navy,2.5),
  time, calendar: box(9,17,82,72,ice,10)+box(9,13,82,70,white,10)+path('M9 39V23Q9 13 19 13H81Q91 13 91 23V39Z',red)+line('M28 9v14M72 9v14',navy,7)+times(6,i=>box(23+i%3*22,48+Math.floor(i/3)*17,11,9,i===4?red:blue,2)),
  cat: path('M14 53 11 11 38 29Q50 25 62 29L89 11 86 54Z',honey)+path('M20 39 17 22 36 35M80 39 83 22 64 35Z',red)+oval(50,56,39,32,yellow)+eyes+oval(50,68,18,11,white)+path('M44 61Q50 57 56 61L50 68Z',navy)+line('M24 61 4 58m21 10L7 72m69-11 20-3M75 68l18 4',navy,3),
  bee: oval(38,28,14,21,ice)+oval(61,28,14,21,white)+path('m11 51-9 9 10 5Z',navy)+oval(46,57,38,26,yellow)+path('M25 35Q13 58 27 80L37 82Q25 57 37 32ZM46 31Q35 55 47 83L57 82Q47 55 57 32Z',navy)+dot(69,51,5,navy)+line('M78 64q-4 4-9 0',navy,3),
  oven: box(5,22,90,62,ice,9)+box(5,17,90,62,white,9)+box(12,24,57,47,navy,6)+line('M20 52l16-18M21 63l25-28','#516196',4)+dot(82,34,7,blue)+dot(82,53,7,red)+box(76,65,12,4,navy,2),
  rabbit: oval(34,30,12,27,white)+oval(66,30,12,27,white)+oval(34,29,6,18,'#ffb0ac')+oval(66,29,6,18,'#ffb0ac')+oval(50,61,34,29,white)+eyes+dot(50,63,5,red)+line('M50 68q-7 9-12 3m12-3q7 9 12 3',navy,2.5),
  street: mountain+path('M38 44H60L93 95H7Z',navy)+line('M50 49v7m0 9v16',white,4)+line('M79 32v36',white,4)+dot(79,30,14,red)+box(70,27,18,6,white),
  fish: path('M33 53 6 29V76Z',honey)+oval(56,53,35,26,yellow)+path('M43 32Q39 17 64 19L71 31M44 75Q56 92 69 75Z',honey)+dot(72,49,5,navy)+path('M49 44Q31 54 49 64L57 53Z',honey)+dot(83,18,6,ice)+dot(94,8,3,ice),
  planet: spin(-25,dot(50,50,33,blue)+path('M17 44Q30 38 83 46Q83 56 81 62Q64 54 17 54ZM27 26Q47 21 75 29Q65 15 49 17Z',ice)+line('M18 42C-34 75 128 75 82 42',yellow,7)+dot(89,22,7,white)),
  tag: path('M9 16H57L96 55 55 96 9 50Z',honey)+path('M9 10H57L94 48 54 88 9 44Z',yellow)+dot(29,29,9,navy)+line('M47 39 66 58M37 49l14 14',honey,6),
  book: box(11,14,75,77,navy,8)+box(15,69,69,15,white,6)+box(11,8,75,67,red,8)+box(15,8,10,67,'#b13257',3)+line('M37 25h34M37 36h23',white,5)+path('M60 76H76V94L68 88 60 94Z',yellow),
  sprint: spin(-17,path('M12 30Q28 43 41 22L62 50Q89 52 92 68V77H8Z',red)+path('M9 66Q52 72 92 65V79H8Z',white)+path('M12 30Q28 43 41 22L47 33Q32 51 13 41Z',yellow)+line('M49 39l-8 5m15 1-8 5M63 51l-8 5',white,4)),
  crown: path('M9 29 31 48 50 17 69 48 91 29 81 77H19Z',yellow)+box(17,72,66,12,honey,5)+dot(50,56,7,red)+dot(9,29,6,white)+dot(91,29,6,white)+dot(50,17,7,white),
  car: path('M10 60 26 28 63 26 83 52 96 58 93 76H6Z',red)+path('M26 50 33 33H46V50ZM52 50V33H62L73 50Z',ice)+box(5,54,90,17,red,6)+dot(26,73,13,navy)+dot(73,73,13,navy)+dot(26,73,6,white)+dot(73,73,6,white)+box(85,57,10,6,yellow),
  wave: line('M7 73q11 12 22 0t22 0 22 0 22 0M14 59q10 10 19 0t19 0 19 0 18 0',ice,6)+spin(-17,oval(58,38,23,12,lilac)+path('M35 38Q55 47 81 38Q76 56 40 46Z',blue))+line('M12 23q9-4 17 1m-7 9 5 1',yellow,4),
  plane: spin(21,path('M49 5Q58 6 58 37L92 64V73L58 59 55 80 69 90V95L50 91 31 95V90L45 80 42 59 8 73V64L42 37Q42 6 49 5Z')+path('M50 18V89L55 80 58 59 92 73V64L58 37Z',ice)+line('M45 24h10',navy)),
  pixels: times(5,i=>times(5,j=>((i+j)%3!==2 || j===2) ? box(9+j*17,9+i*17,15,15,[yellow,mint,ice,red,lilac][(i+j)%5],2):'')),
  smile: dot(50,53,42,honey)+dot(50,48,42,yellow)+oval(36,40,4,9,navy)+oval(64,40,4,9,navy)+line('M26 58Q50 90 74 58M23 60l6-4m48 4-6-4',navy,5),
  phone: box(23,5,54,92,navy,10)+box(23,3,54,89,ice,10)+box(28,10,44,74,blue,7)+box(42,10,16,5,navy,3)+box(37,27,51,30,mint,9)+path('M69 51 81 52 81 67Z',mint)+line('M48 40h29m-29 8h19',navy,3),
  boat: path('M9 50H93L73 79H22Z',red)+path('M9 50H93L87 60H14Z',navy)+box(22,31,53,19,white,2)+times(3,i=>box(26+i*16,17,10,16,honey,2)+dot(31+i*16,41,3,blue))+line('M6 80q11-8 22 0t22 0 22 0 22 0',ice,8),
  tower: spin(10,box(28,9,44,80,white,7)+times(5,i=>box(22,18+i*14,56,6,ice,3)+times(3,j=>box(32+j*13,10+i*14,9,10,navy,4))))+box(10,86,80,7,yellow),
  bridge: line('M8 68h84M26 20v61M74 20v61',red,8)+line('M4 62Q20 57 26 20Q49 82 74 20Q80 57 96 62',yellow,4)+line('M42 48v19m16-19v19',white,3)+line('M6 87q11-8 22 0t22 0 22 0 22 0',ice,6),
  heart: path('M50 91 13 55C-13 20 30-7 50 25 70-7 113 20 87 55Z',red)+line('M25 48H39L45 33 54 64 61 48H75',white,5),
  piano: frame+times(7,i=>box(18+i*9.3,25,8.5,46,white,1))+[1,2,4,5,6].map(i=>box(14+i*9.3,23,7,29,navy,1)).join(''),
  torch: path('M28 41Q12 17 46 15L56 2Q87 12 70 41Z',red)+path('M39 41Q29 20 52 16Q65 26 61 41Z',yellow)+path('M29 43H71L60 61 57 92H43L40 61Z',mint)+line('M24 44h52M39 60h22',white,6),
  scale: spin(32,box(31,4,38,92,honey,5)+box(28,4,38,92,yellow,5)+times(9,i=>box(28,10+9*i,i%2?11:21,4,navy,1))),
  pillar: path('M8 32 50 6 92 32Z',yellow)+box(9,32,82,7,honey)+times(4,i=>box(16+19*i,39,12,37,white,1))+box(12,76,76,8,ice)+box(6,84,88,7,blue),
  pizza: path('M50 93 10 24Q45-4 90 24Z',yellow)+line('M11 25Q49-1 89 25',honey,13)+dot(37,37,9,red)+dot(63,32,7,red)+dot(52,59,9,red)+line('M43 25l5 3m-7 21-4-1m27-4 4-3',mint),
  mic: spin(32,box(33,8,34,54,white,17)+box(33,30,34,18,ice,6)+line('M23 38v8a27 27 0 0 0 54 0v-8M50 73v17M33 90h34',yellow,6)+line('M33 24h9m-9 10h9m16-10h9m-9 10h9',navy,3)),
  bolt: path('M47 10H80L60 44H79L27 98 40 59H22Z',honey)+path('M41 5H77L56 38H77L26 92 37 53H18Z',yellow),
  atom: ring+spin(60,ring)+spin(120,ring)+dot(50,50,10,yellow)+dot(7,50,6,red)+dot(71,13,6,mint),
  film: box(11,32,78,54,navy,6)+box(11,32,78,10,white,1)+spin(-12,box(15,11,78,12,white,2)+times(4,i=>path('M'+(17+i*18)+' 11h10l6 12h-10Z',navy)))+path('M43 49 65 62 43 76Z',yellow),
  math: line('M10 28h31m-15-16v32m33-16h31M14 60l24 24m0-24L14 84M59 72h31',yellow,9)+dot(75,58,4.5,mint)+dot(75,86,4.5,mint),
  globe: dot(50,50,42,blue)+path('M26 16 48 11 39 28 23 32 29 46 49 52 42 70 34 85 30 65 18 49 9 44ZM66 13 82 24 89 41 76 41 68 52 63 66 53 49 58 34 52 26Z',mint),
  rocket: spin(35,path('M30 49 13 80 37 72H63L87 80 70 49Z',red)+path('M35 77Q20 31 50 4 80 31 65 77Z')+path('M35 25 50 4 65 25Z',red)+dot(50,44,11,blue)+path('M41 78H59L50 97Z',yellow)),
};
export function drawing(key) {
  return `<svg class="drawing" viewBox="0 0 100 100" aria-hidden="true">${art[key] || art.math}</svg>`;
}
