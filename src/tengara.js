// Landmarks along the pilgrim road, as plain data. tapak.js puts the buildings
// on the site plan, rumah.js draws them, tengara-bentuk.js adds the rest.
//
// Evidence, per entry:
//   OSM        place, size and angle come from the mapped outline (key = way id)
//   catatan    a survey note names it: station and side known, size estimated
//   perkiraan  shape or colour judged by eye, nothing measured
// n is the row of Panorama.csv. s is metres along the approach, sisi +1 right,
// -1 left. mundur is measured from the edge of the carriageway, so everything
// follows when roadside.js changes the width of the road.
// Names of shops are only those written in the notes.

// Fixed looks for mapped outlines. A list gives one value per part of an outline.
// Place and size: OSM. Look: note n, otherwise estimated. Fronts turn to the main
// road; arah is the direction of the front where that is known to be different.
export const gaya={
 // Large single outlines by the gate: one long shed each instead of a row of houses.
 1396615592:{utuh:true,model:'S5'},
 1411598236:{utuh:true,model:'S5',dinding:'batako'},
 1396615591:{utuh:true,model:'S5',dinding:'batako'},
 1411612737:{nama:'Warung hijau halaman tangki',n:[4,423],model:'K3',warna:0x9cc79f},
 1411612727:{nama:'Rumah hijau',n:5,model:['S1','K4'],warna:[0xa9d6a4]},
 1411612444:{nama:'Bengkel',n:6,model:'S4'},
 1411612466:{nama:'Cuci mobil',n:6,model:['K3','K2']},
 1411612448:{nama:'Rumah bata terbuka',n:9,model:'K4'},
 1411600337:{nama:'Pintu lipat hijau',n:9,model:['S3','K0'],pintu:[undefined,0x3f9a5e]},
 1411600335:{nama:'Rumah biru',n:294,model:'S1',warna:0x9cc6e2,kanopi:true},
 1411600318:{nama:'Gedung seng putih',n:10,model:'S5',dinding:'seng'},
 1411612611:{nama:'Gedung dua lantai Kantor Pos',n:76,model:'S2',warna:0xf7e6ac},
 1411612480:{nama:'Garasi Branggah',n:11,model:'S3'},
 1411612592:{n:12,model:'K3'},
 1411612498:{n:12,model:'K1'},
 1411612595:{nama:'Toko balkon biru muda',n:12,model:['S4','S2'],warna:[0xaed9ee,0xaed9ee]},
 1411612629:{nama:'Gedung hijau dua lantai',n:[240,339],model:['S2','S1'],warna:[0xaedba0,0xe9e4d6]},
 1411612627:{nama:'Rumah di sebelah mural',n:14,model:'S1',warna:0xd9d6cd,kanopi:false},
 1411615048:{nama:'Warung seberang gang',n:15,model:'S4'},
 1396615688:{nama:'Atap genteng tumpang',n:19,model:['S1','S2'],kanopi:[false,false]},
 1396585134:{nama:'Rumah kuning dan rumah biru',n:296,model:['S2','S1'],warna:[0x8fbfe0,0xf6d777],aksen:[0x3f6486,0xa8432f]},
 1396586334:{nama:'Rumah kuning',n:28,model:'S1',warna:0xf6d777},
 1396586338:{nama:'Teras rumah putih',n:288,model:'K1',warna:0xffffff},
 1396586343:{nama:'Fasad kuning',n:302,model:'K3',warna:0xf3cf68},
 1396582650:{nama:'Bangunan dua lantai abu-abu',n:29,model:'S2',warna:0xc9cbc9,aksen:0x7f8583},
 1396582675:{nama:'Dinding semen',n:30,model:'K2'},
 1396586289:{nama:'Rumah abu-abu lis oranye',n:319,model:'S1',warna:0xc3c7c8,aksen:0xd97a35},
 1396586294:{nama:'Rumah putih',n:32,model:'S1',warna:0xfbfaf4},
 1396586295:{nama:'Rumah di belakang jemuran',n:32,model:['S1','S3'],warna:0xfbfaf4},
 1396579632:{nama:'Cinta Rasa',n:52,model:'S4',tingkat:1,warna:0xf3ead6,aksen:0xb5532a,kanopi:0xc8602c,arah:[.95,-.3]},
 1396579635:{nama:'Bangunan putih bertingkat',n:52,model:'S2',warna:0xfbfaf4},
 1396579652:{nama:'Rumah kuning sudut terminal',n:54,model:['S1','S4'],tingkat:[1,1],warna:[0xf3cf68,0xf3cf68],aksen:[0x8a5a3a,0x8a5a3a],warnaAtap:[0x9a7f74,0x9a7f74]},
 1396579693:{nama:'Warung sudut terminal',n:54,model:['S4','K0'],tingkat:[1,1],pintu:[0x4d86c6,0x4d86c6],kanopi:[true,true]},
 1396582688:{nama:'Pintu biru',n:33,model:'K0',pintu:0x3f78b8},
 1396579730:{n:37,model:'S1',warna:0xe4e2da,aksen:0x8c908e},
 1396579729:{n:37,model:'S3',warna:0xf6dc94},
 1396579751:{nama:'Warung dekat papan parkir',n:38,model:'S4'},
 1396579692:{nama:'Gedung abu-abu belum dicat',n:38,model:'S2',dinding:'batako'},
 1396589306:{nama:'Rumah bata bertalud batu',n:40,model:'K4'},
 // Beside the office: red zinc behind, a front building clad in boards.
 1396579653:{nama:'Bangunan seng merah',n:41,model:['S1','K6'],atap:['seng','seng'],warnaAtap:[0xa8483a],kayu:true},
 1396579654:{nama:'Rumah merah muda',n:43,model:'S1',warna:0xf2b8a6,aksen:0xa24a3c},
 1396589302:{nama:'Bangunan bertingkat',n:44,model:['S2','S4'],warna:[0xf0a868,0xc9cbc9],tingkat:[2,2]}
}

// Buildings a note describes where OSM has no outline. Place: station and side
// of the note. Width and depth: estimated.
export const petak=[
 {id:900001,nama:'Rumah berjajar',n:21,s:1281,sisi:-1,mundur:3.2,w:9.4,d:8,model:'S1'},
 {id:900002,nama:'Rumah berjajar kedua',n:21,s:1294,sisi:-1,mundur:2.8,w:8.6,d:7,model:'K1'},
 {id:900003,nama:'Jajanan Pagi',n:22,s:1406,sisi:1,mundur:2.6,w:9,d:7.4,model:'S4',tingkat:1,dinding:'batako',atap:'genteng'},
 {id:900004,nama:'Teras seng pintu lipat hijau',n:23,s:1437,sisi:-1,mundur:2.4,w:10,d:7.6,model:'K0',pintu:0x3f9a5e},
 {id:900005,nama:'Cendana',n:24,s:1463,sisi:1,mundur:3.4,w:12.4,d:8.4,model:'S4',tingkat:1,warna:0xc4483b,aksen:0x8d2f28,tiang:0xb63a30,atap:'genteng'},
 {id:900006,nama:'Rumah kuning pagar krem',n:25,s:1484,sisi:1,mundur:3.4,w:8.8,d:7.4,model:'S1',warna:0xf6d777},
 {id:900007,nama:'Deret pintu lipat biru',n:499,s:2373,sisi:-1,mundur:5.4,w:12,d:6.6,model:'S4',tingkat:1,pintu:0x4d86c6,warna:0xe7dcc4,atap:'seng',warnaAtap:0xb0554a},
 {id:900008,nama:'Rumah putih bawah jalan',n:[35,36],s:2414,sisi:-1,mundur:3.6,w:9,d:8,model:'S1',warna:0xfdfcf7,kanopi:false},
 {id:900009,nama:'Tembok blok',n:40,s:2638,sisi:-1,mundur:2.2,w:8.6,d:6.4,model:'S1',dinding:'batako',kanopi:true},
 {id:900013,nama:'Rumah biru simpang',n:186,s:2734,sisi:-1,mundur:3,w:7,d:6.4,model:'S1',warna:0x9cc6e2,tingkat:1},
 {id:900014,nama:'Rumah hijau simpang',n:186,s:2752,sisi:-1,mundur:3,w:7,d:6.4,model:'K1',warna:0xa9d6a4},
 {id:900010,nama:'Rumah hijau pucat',n:44,s:2797,sisi:-1,mundur:2,w:7.4,d:8,model:'S2',warna:0xc4e2bd},
 {id:900011,nama:'Warung berkanopi',n:44,s:2813,sisi:-1,mundur:4.6,w:8.6,d:7,model:'S1',warna:0xf6d777,aksen:0x4576a8},
 // West arm of outline 1396579653, too narrow for the automatic plan. OSM.
 {id:900012,nama:'Garasi barat',osm:1396579653,x:161.5,z:-141.2,w:5.2,d:8.2,nx:0,nz:1,model:'S4',tingkat:1,pintu:0x5a4a40,warna:0xe9dfc8,atap:'genteng'}
]

// Walls, fences, signs and small things. s runs from the first to the second
// station, or stands at one. Kinds are drawn in tengara-bentuk.js.
export const pernak=[
 // ---- gate to the first bend
 {jenis:'halaman',nama:'Halaman truk tangki',n:423,s:250,sisi:1,mundur:21.1,w:21,d:19},
 {jenis:'ban',nama:'Tumpukan ban',n:[4,423],s:249,sisi:1,mundur:1.9},
 {jenis:'pagar',gaya:'baluster',n:5,s:[306,322],sisi:-1,mundur:1.1,warna:0xd8d5ca},
 {jenis:'papan',nama:'Papan cuci mobil',n:6,s:442,sisi:1,mundur:1.9,teks:['CUCI MOBIL'],bg:'#1f3f9c',fg:'#ffffff',w:4.6,h:1.9,tiang:0x2f62b8},
 {jenis:'papan',nama:'Papan bengkel',n:6,s:441,sisi:-1,mundur:1.3,teks:['BENGKEL'],bg:'#f4f1e4',fg:'#a32a22',w:1.9,h:.7},
 {jenis:'pagar',gaya:'seng',n:[6,7],s:[474,486],sisi:1,mundur:1.3},
 {jenis:'pos',nama:'Pos merah muda',n:8,s:498,sisi:-1,mundur:1,warna:0xf0a3b4,w:1.9,d:1.5},
 {jenis:'gardu',nama:'Gardu listrik',n:10,s:638,sisi:1,mundur:1.1},
 {jenis:'pagar',gaya:'seng',n:242,s:[672,684],sisi:1,mundur:1.3},
 {jenis:'gerobak',nama:'Gerobak hijau',n:242,s:687,sisi:1,mundur:1.4,warna:0x2f8a55},
 {jenis:'pagar',gaya:'baluster',n:76,s:[696,706],sisi:-1,mundur:1,warna:0xc0392f},
 {jenis:'pot',n:76,s:[696,705],sisi:-1,mundur:.45},
 {jenis:'papan',nama:'Papan Kantor Pos',n:76,s:700,sisi:1,mundur:1.6,teks:['KANTOR POS'],bg:'#f5f3ea',fg:'#c2512a',w:2.2,h:.9},
 {jenis:'pos',nama:'Kios ungu',n:76,s:705,sisi:1,mundur:1.2,warna:0x8a4fb0,w:3,d:2.1,kios:true},
 {jenis:'gerbang',nama:'Gerbang RT 02 Branggah',n:11,jalan:717,sisi:1,masuk:6.2,warna:0x3a3f46,teks:['RT 02 BRANGGAH'],bg:'#f4f1e4',fg:'#23303c'},
 {jenis:'gerbang',nama:'Gang berbingkai merah putih',n:13,jalan:911,sisi:1,masuk:6.2,warna:0xc8372e,selang:0xf6f1e4},
 {jenis:'tiang',nama:'Pilar kuning muda',n:337,s:905,sisi:-1,mundur:1.1,warna:0xf4e3a4},
 {jenis:'pagar',gaya:'besi',n:[240,339],s:[978,986],sisi:-1,mundur:1.2,warna:0x4fa05a},
 {jenis:'mural',nama:'Dinding mural anak-anak',n:14,s:[1009,1015.5],sisi:-1,mundur:1.2},
 {jenis:'pagar',gaya:'batu',nama:'Tembok batu',n:14,s:[1001,1013],sisi:1,mundur:1,h:1.7},
 {jenis:'papan',nama:'Papan penunjuk hijau',n:15,s:1024,sisi:1,mundur:1.2,teks:['GANG'],bg:'#1f6b46',fg:'#fff8e2',w:1.4,h:.5},
 {jenis:'pagar',gaya:'baluster',n:15,s:[1017,1025],sisi:-1,mundur:1,warna:0xefe2bd},
 // ---- Jl. Hasan Munadi, up to the bus sign
 {jenis:'papan',nama:'Papan bengkel las',n:279,s:1236,sisi:-1,mundur:1.6,teks:['BENGKEL LAS'],bg:'#f2c21f',fg:'#1f2430',w:2.2,h:.9},
 {jenis:'gerobak',nama:'Gerobak merah muda',n:311,s:1267,sisi:-1,mundur:1.2,warna:0xee8fb0},
 {jenis:'bangsal',nama:'Bangsal kayu',n:21,s:1282,sisi:1,mundur:2.6,w:12,d:7},
 {jenis:'papan',nama:'Papan Jajanan Pagi',n:22,s:1400,sisi:1,mundur:1.2,teks:['JAJANAN','PAGI'],bg:'#f6c81e',fg:'#a4222a',w:1.3,h:1.9},
 {jenis:'spanduk',n:22,s:1386,sisi:-1,mundur:.9,warna:0xd2433a},
 {jenis:'papan',nama:'Spanduk Cendana',n:24,s:1457,sisi:1,mundur:1.6,teks:['CENDANA'],bg:'#1c7f86',fg:'#fff7de',w:3,h:.95},
 {jenis:'pagar',gaya:'baluster',n:25,s:[1479,1490],sisi:1,mundur:1.2,warna:0xf0e2b8},
 {jenis:'pagar',gaya:'besi',n:341,s:[1512,1520],sisi:-1,mundur:.9,warna:0xe97fa6,alas:0x7cc36a},
 {jenis:'pos',nama:'Kios hijau putih',n:341,s:1521,sisi:1,mundur:1.4,warna:0x2f9a58,w:2.3,d:1.8,kios:true},
 {jenis:'pos',nama:'Kios simpang',n:26,s:1580,sisi:1,mundur:1.5,warna:0xc9a26a,w:3,d:2.2,kios:true},
 {jenis:'pagar',gaya:'motif',nama:'Tembok motif batu',n:28,s:[1762,1778],sisi:1,mundur:1.1,warna:0x3d7fc0},
 {jenis:'pagar',gaya:'besi',n:288,s:[1786,1791],sisi:-1,mundur:.9,warna:0x3d7fc0},
 {jenis:'pagar',gaya:'besi',n:302,s:[1802,1808],sisi:-1,mundur:.7,warna:0x30343a},
 {jenis:'pagar',gaya:'tembok',nama:'Tembok krem hitam',n:213,s:[1843,1853],sisi:-1,mundur:1.1,h:1.9,warna:0xeadfbe,alas:0x33302c},
 {jenis:'papan',nama:'Papan Berkah',n:252,s:2001,sisi:1,mundur:1.4,teks:['BERKAH'],bg:'#f6f1df',fg:'#26683f',w:1.5,h:.7},
 {jenis:'truk',nama:'Truk hijau',n:30,s:2066,sisi:-1,mundur:1.7,warna:0x4fb04c},
 {jenis:'pagar',gaya:'baluster',n:319,s:[2243,2254],sisi:1,mundur:1.1,warna:0xf6f4ec},
 {jenis:'jemuran',nama:'Jemuran',n:32,s:2321,sisi:1,mundur:2.2},
 {jenis:'kerangka',nama:'Rangka papan kosong',n:[33,34],s:2338,sisi:-1,mundur:1.1,warna:0x4b5055},
 {jenis:'papan',nama:'Papan kecil hijau',n:499,s:2364,sisi:-1,mundur:1.8,teks:['WARUNG'],bg:'#1f6b46',fg:'#fff8e2',w:1.2,h:.5},
 // ---- Melati Cell
 {jenis:'pagar',gaya:'baluster',nama:'Pagar baluster kanan',n:37,s:[2499,2508],sisi:1,mundur:1.1,warna:0xc6c8c2,alas:'batu',h:.7},
 {jenis:'pos',nama:'Melati Cell',n:37,s:2513,sisi:1,mundur:1,warna:0xa9aaa5,w:4.2,d:2.7,pintu:0x2f6fb5,teks:['MELATI CELL'],bg:'#16808a'},
 {jenis:'pagar',gaya:'baluster',nama:'Pagar baluster kiri',n:37,s:[2501,2510],sisi:-1,mundur:1,warna:0xe6e4da},
 {jenis:'pagar',gaya:'gerbang',nama:'Gerbang cokelat',n:37,s:[2511,2515],sisi:-1,mundur:1,warna:0x7a4a2c},
 {jenis:'pagar',gaya:'baluster',n:38,s:[2563,2576],sisi:1,mundur:1.1,warna:0xdcdad2,alas:'batu',h:.8},
 {jenis:'papan',nama:'Papan Cinta Rasa',n:52,lot:1396579632,teks:['CINTA RASA'],bg:'#c8602c',fg:'#fff4d6',w:2.4,h:.5},
 // ---- office, Toko Umi and up to the mosque
 {jenis:'pagar',gaya:'baluster',nama:'Pagar merah muda',n:43,s:[2703,2715],sisi:1,mundur:1.2,warna:0xe58d9c},
 {jenis:'pagar',gaya:'batu',nama:'Tembok batu percabangan kiri',n:43,s:[2707,2720],sisi:-1,mundur:1.1,h:1.3},
 {jenis:'pagar',gaya:'batu',nama:'Talud batu berlumut',n:44,s:[2793,2829],sisi:1,mundur:.9,h:1.9,tebal:.7},
 {jenis:'kanopi',nama:'Kanopi warung',n:44,s:2813,sisi:-1,mundur:1.1,w:8,d:3.4,warna:0x24583f},
 {jenis:'papan',nama:'Papan RIDER',n:44,s:2832,sisi:1,mundur:1.3,teks:['RIDER'],bg:'#20242c',fg:'#f2c53d',w:2.2,h:.9}
]
