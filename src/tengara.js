// Landmarks along the pilgrim road, as plain data. tapak.js puts the buildings
// on the site plan, rumah.js draws them, tengara-bentuk.js adds the rest.
//
// Evidence, per entry:
//   OSM        place, size and angle come from the mapped outline (key = way id)
//   terbuka    outline from open data where OSM has none (key 910001 and up, bukti.js)
//   n          line of Panorama.csv: a survey note names it
//   foto       KartaView photo, CC BY-SA 4.0, (c) Grab and KartaView Contributors,
//              looked at for shape, material and order, mostly 2020
//   audit      list of defects from the audit of the notes, 25 December 2026
// An entry without one of these, and every size, storey or colour that its source
// does not mention, is perkiraan: estimated by eye, nothing measured. Signs whose
// colours are not in a note are plain cream with dark letters.
// s is metres along the approach, sisi +1 right,
// -1 left. mundur is measured from the edge of the carriageway, so everything
// follows when roadside.js changes the width of the road.
// Names of shops are only those written in the notes.

// Fixed looks for mapped outlines. A list gives one value per part of an outline.
// Place and size: OSM or open data. Look: n, foto or audit. Fronts turn to the main
// road; arah is the direction of the front where that is known to be different.
export const gaya={
 // Large single outlines by the gate: one long shed each instead of a row of houses. Audit.
 610436636:{nama:'Bangsal hijau',foto:891390990,utuh:true,model:'S5',dinding:'seng',warna:0x86b894},
 1411604092:{nama:'Rumah krem tiang jingga',foto:891391966,utuh:true,model:'S2',tingkat:2,warna:0xf1e4bd,aksen:0xc8702e},
 1396615592:{utuh:true,model:'S5'},
 1411598236:{utuh:true,model:'S5',dinding:'batako'},
 1396615591:{utuh:true,model:'S5',dinding:'batako'},
 1411612737:{nama:'Warung hijau halaman tangki',n:[4,423],foto:812645466,model:'K3',warna:0x9cc79f},
 1411612733:{foto:780376590,model:'S4',dinding:'seng',atap:'genteng'},
 1411612727:{nama:'Rumah hijau',n:5,model:['S1','K4'],warna:[0xa9d6a4]},
 1411612444:{nama:'Bengkel',n:6,model:'S4'},
 1411612466:{nama:'Cuci mobil',n:6,model:['K3','K2']},
 1411612453:{foto:2625540148,model:['K3','K1'],warna:[0xeccfc6]},
 1411612493:{foto:2625540104,model:'S4',warna:0xb9bab6,pintu:0xb8352c,atap:'genteng'},
 1411612448:{nama:'Rumah bata terbuka',n:9,model:'K4'},
 1411600337:{nama:'Pintu lipat hijau',n:9,foto:2625540104,model:['S3','K0'],warna:[undefined,0xbfe3cf],pintu:[undefined,0x3f9a5e]},
 1411600335:{nama:'Rumah biru',n:294,model:'S1',warna:0x9cc6e2,kanopi:0xb08a74},
 1411600318:{nama:'Gedung seng putih',n:10,model:'S5',dinding:'seng'},
 1411612611:{nama:'Gedung dua lantai Kantor Pos',n:76,model:'S2',tingkat:2},
 1411612480:{nama:'Garasi Branggah',n:11,model:'S3'},
 1411612592:{n:12,foto:812644246,model:'S4',warna:0xb9bcb8},
 1411612498:{n:12,foto:765471578,model:'K2'},
 1411612524:{foto:891394282,model:'S1',warna:0x9cc6e2},
 1411612595:{nama:'Toko balkon biru muda',n:12,model:['S4','S2'],tingkat:[2,2],warna:[0xaed9ee,0xaed9ee]},
 1411612621:{foto:2625539805,model:['S1','K4'],warna:[0xf6f5ef],kanopi:[false]},
 1411612629:{nama:'Gedung hijau dua lantai',n:[240,339],model:['S2','S1'],tingkat:[2,1],warna:[0xaedba0]},
 1411612627:{nama:'Rumah di sebelah mural',n:14,model:'S1',kanopi:false},
 1411615050:{foto:797919534,model:'S2',tingkat:2},
 1411615080:{nama:'Toko beratap teras',foto:765471390,model:'S4',tingkat:2,dinding:'batako'},
 1085741464:{foto:797922798,model:'S1',kanopi:false},
 535722198:{foto:838231994,model:'K4'},
 1411615048:{nama:'Warung seberang gang',n:15,model:'S4'},
 1396615688:{nama:'Atap genteng tumpang',n:19,model:['S1','S2'],kanopi:[false,false]},
 1396585134:{nama:'Rumah kuning dan rumah biru',n:296,model:['S2','S1'],warna:[0x8fbfe0,0xf6d777],aksen:[undefined,0xa8432f]},
 1396586334:{nama:'Rumah kuning',n:28,model:'S1',warna:0xf6d777},
 1396586338:{nama:'Teras rumah putih',n:288,model:'K1',warna:0xffffff},
 1396586343:{nama:'Fasad kuning',n:302,model:'K3',warna:0xf3cf68},
 1396586345:{nama:'Rumah besar bertembok krem',foto:838232226,model:['S3','S4','S2','S1'],warna:[0xf1e4bd,0xf1e4bd,0xf1e4bd,0xf1e4bd]},
 1396582662:{foto:812629758,model:'S1',warna:0x9cc6e2},
 1396582661:{foto:812629758,model:'S4',warna:0x9cc6e2},
 1396582660:{foto:812629758,model:'K3',warna:0x9cc6e2},
 1396582650:{nama:'Bangunan dua lantai abu-abu',n:29,model:'S2',tingkat:2,warna:0xc9cbc9},
 1396582675:{nama:'Dinding semen',n:30,model:'K2'},
 1396586289:{nama:'Rumah abu-abu lis oranye',n:319,model:'S1',warna:0xc3c7c8,aksen:0xd97a35},
 1396586294:{nama:'Rumah putih',n:32,model:'S1',warna:0xfbfaf4},
 1396586295:{nama:'Rumah di belakang jemuran',n:32,model:['S1','S3'],warna:0xfbfaf4},
 1396579632:{nama:'Cinta Rasa',n:52,model:'S4',tingkat:1,arah:[.95,-.3]},
 1396579652:{nama:'Rumah kuning sudut terminal',n:54,model:['S1','S4'],tingkat:[1,1],warna:[0xf3cf68,0xf3cf68]},
 1396579693:{nama:'Warung sudut terminal',n:54,model:['S4','K0'],tingkat:[1,1],kanopi:[true,true]},
 1396582688:{nama:'Pintu biru',n:33,model:'K0',pintu:0x3f78b8},
 1396579751:{nama:'Warung dekat papan parkir',n:38,model:'S4'},
 1396579692:{nama:'Gedung abu-abu belum dicat',n:38,model:'S2',dinding:'batako'},
 1396589306:{nama:'Rumah bata bertalud batu',n:40,model:'K4'},
 // Beside the office: red zinc behind (audit), a brick front under zinc (photo).
 1396579653:{nama:'Bangunan seng merah',n:41,foto:812628306,model:['S1','K4'],atap:['seng','seng'],warnaAtap:[0xa8483a]},
 1396579654:{nama:'Rumah merah muda',n:43,model:'S1',warna:0xf2b8a6},
 1396589302:{nama:'Bangunan bertingkat',n:44,foto:838234882,model:['S2','S4'],warna:[0xd3cfc2,0xc9cbc9],tingkat:[2,2]},
 // ---- outlines from open data, see bukti.js
 910007:{nama:'Rumah berjajar',n:21,model:'S1'},
 910005:{nama:'Rumah berjajar kedua',n:21,model:'K1'},
 910012:{nama:'Bangunan hijau muda',foto:797922798,model:'S4',tingkat:2,warna:0xc7e3bf,aksen:0x9a9c98,pintu:0x2f5a44,kanopi:false},
 910018:{nama:'Jajanan Pagi',n:22,model:'S4'},
 910024:{nama:'Toko tiang kuning',foto:812632950,model:['K5','S4'],pintu:[undefined,0x2b4a86],tiang:[undefined,0xe3bd3a],kanopi:[undefined,0x4f7fb5]},
 910027:{nama:'Teras seng pintu lipat hijau',n:23,model:'K0',pintu:0x3f9a5e},
 910029:{nama:'Cendana',n:24,model:'S4',warna:0xc4483b,tiang:0xb63a30,atap:'genteng'},
 910031:{nama:'Rumah kuning pagar krem',n:25,model:['S2','S1','K1'],warna:[0xf6d777,0xf6d777,0xf6d777]},
 910032:{nama:'Rumah panjang lama',foto:781387190,model:['K5','K3','S1','K4'],warna:[0xc9c6ba,0xc9c6ba,0xc9c6ba],atap:['genteng','genteng','genteng'],kanopi:[undefined,undefined,true]},
 910037:{nama:'Bangsal besar',foto:838232554,utuh:true,model:'S5',dinding:'batako'},
 910047:{nama:'Rumah biru simpang',n:186,model:'S1',warna:0x9cc6e2},
 910050:{nama:'Rumah hijau simpang',n:186,model:['K1','S1'],warna:[0xa9d6a4]},
 910058:{nama:'Warung di belakang kanopi',n:44,model:['S4','S1','K1']}
}

// Buildings a note describes where neither OSM nor open data has an outline.
// Place: station and side of the note. Width and depth: estimated.
export const petak=[
 {id:900007,nama:'Deret pintu lipat biru',n:499,s:2373,sisi:-1,mundur:5.4,w:12,d:6.6,model:'S4',tingkat:1,pintu:0x4d86c6},
 {id:900008,nama:'Rumah putih bawah jalan',n:[35,36],s:2414,sisi:-1,mundur:3.6,w:9,d:8,model:'S1',warna:0xfdfcf7,kanopi:false},
 {id:900009,nama:'Tembok blok',n:40,s:2636,sisi:-1,mundur:3.8,w:8.6,d:6.4,model:'S1',dinding:'batako',kanopi:true},
 // West arm of outline 1396579653, too narrow for the automatic plan. OSM.
 {id:900012,nama:'Garasi barat',osm:1396579653,x:161.5,z:-141.2,w:5.2,d:8.2,nx:0,nz:1,model:'S4',tingkat:1}
]

// Walls, fences, signs and small things. s runs from the first to the second
// station, or stands at one. Kinds are drawn in tengara-bentuk.js.
export const pernak=[
 // ---- gate to the first bend
 {jenis:'pagar',gaya:'tembok',nama:'Tembok krem bangsal hijau',foto:891390990,s:[66,92],sisi:-1,mundur:1.6,h:1.7,warna:0xe9dfc4,alas:0xcfc4a4},
 {jenis:'pagar',gaya:'tembok',foto:891391966,s:[270,286],sisi:-1,mundur:1.6,h:1.2,warna:0xf1e4bd,alas:0x6fae76},
 {jenis:'halaman',nama:'Halaman truk tangki',n:423,s:250,sisi:1,mundur:21.1,w:21,d:19},
 {jenis:'ban',nama:'Tumpukan ban',n:[4,423],s:249,sisi:1,mundur:1.9},
 {jenis:'pagar',gaya:'baluster',n:5,s:[306,322],sisi:-1,mundur:1.1,warna:0xd8d5ca},
 {jenis:'papan',nama:'Papan cuci mobil',n:6,s:442,sisi:1,mundur:1.9,teks:['CUCI MOBIL'],bg:'#f4f1e4',fg:'#23303c',w:4.6,h:1.9},
 {jenis:'papan',nama:'Papan bengkel',n:6,s:441,sisi:-1,mundur:1.3,teks:['BENGKEL'],bg:'#f4f1e4',fg:'#23303c',w:1.9,h:.7},
 {jenis:'pagar',gaya:'seng',n:[6,7],s:[474,486],sisi:1,mundur:1.3},
 {jenis:'pos',nama:'Pos merah muda',n:8,s:498,sisi:-1,mundur:1,warna:0xf0a3b4,w:1.9,d:1.5},
 {jenis:'gardu',nama:'Gardu listrik',n:10,s:638,sisi:1,mundur:1.1},
 {jenis:'pagar',gaya:'seng',n:242,s:[672,684],sisi:1,mundur:1.3},
 {jenis:'gerobak',nama:'Gerobak hijau',n:242,s:687,sisi:1,mundur:1.4,warna:0x2f8a55},
 {jenis:'pagar',gaya:'baluster',n:76,s:[696,706],sisi:-1,mundur:1,warna:0xc0392f},
 {jenis:'pot',n:76,s:[696,705],sisi:-1,mundur:.45},
 {jenis:'papan',nama:'Papan Kantor Pos',n:76,s:700,sisi:1,mundur:1.6,teks:['KANTOR POS'],bg:'#f4f1e4',fg:'#23303c',w:2.2,h:.9},
 {jenis:'pos',nama:'Kios ungu',n:76,s:705,sisi:1,mundur:1.2,warna:0x8a4fb0,w:3,d:2.1,kios:true},
 {jenis:'gerbang',nama:'Gerbang RT 02 Branggah',n:11,jalan:717,sisi:1,masuk:6.2,warna:0x3a3f46,teks:['RT 02 BRANGGAH'],bg:'#f4f1e4',fg:'#23303c'},
 {jenis:'pagar',gaya:'besi',foto:2625539805,s:[856,867],sisi:-1,mundur:1.2,warna:0x4fa05a},
 {jenis:'pagar',gaya:'batu',nama:'Talud batu kanan',foto:2625539805,s:[863,883],sisi:1,mundur:1.2,h:1.5},
 {jenis:'gerbang',nama:'Gang berbingkai merah putih',n:13,jalan:911,sisi:1,masuk:6.2,warna:0xc8372e,selang:0xf6f1e4},
 {jenis:'tiang',nama:'Pilar kuning muda',n:337,s:905,sisi:-1,mundur:1.1,warna:0xf4e3a4},
 {jenis:'pagar',gaya:'besi',n:[240,339],s:[978,986],sisi:-1,mundur:1.2,warna:0x4fa05a},
 {jenis:'mural',nama:'Dinding mural anak-anak',n:14,s:[1009,1015.5],sisi:-1,mundur:1.2},
 {jenis:'pagar',gaya:'batu',nama:'Tembok batu',n:14,s:[1001,1013],sisi:1,mundur:1,h:1.7},
 {jenis:'papan',nama:'Papan penunjuk hijau',n:15,s:1024,sisi:1,mundur:1.2,teks:['GANG'],bg:'#1f6b46',fg:'#fff8e2',w:1.4,h:.5},
 {jenis:'pagar',gaya:'baluster',n:15,s:[1017,1025],sisi:-1,mundur:1,warna:0xefe2bd},
 {jenis:'pagar',gaya:'tembok',foto:797919534,s:[1053,1064],sisi:-1,mundur:1.2,h:1.3,warna:0x9a9b97,alas:0x7f807c},
 // ---- Jl. Hasan Munadi, up to the bus sign
 {jenis:'papan',nama:'Papan bengkel las',n:279,s:1236,sisi:-1,mundur:1.6,teks:['BENGKEL LAS'],bg:'#f2c21f',fg:'#1f2430',w:2.2,h:.9},
 {jenis:'gerobak',nama:'Gerobak merah muda',n:311,s:1267,sisi:-1,mundur:1.2,warna:0xee8fb0},
 {jenis:'bangsal',nama:'Bangsal kayu',n:21,s:1282,sisi:1,mundur:2.6,w:12,d:7},
 {jenis:'pagar',gaya:'batu',nama:'Talud batu berlumut bawah kebun',foto:812633122,s:[1289,1304],sisi:1,mundur:1.6,h:1.5,tebal:.6},
 {jenis:'tugu',nama:'Tugu 17-8-45 bawah',foto:797922798,s:1312,sisi:-1,mundur:1.2,teks:['17','8','45'],bg:'#f4f2ea',fg:'#26221f',w:.5,h:1.5},
 {jenis:'tugu',nama:'Tugu 17-8-45 atas',foto:797922798,s:1327,sisi:-1,mundur:1.2,teks:['RT 02','RW 07'],bg:'#f4f2ea',fg:'#26221f',w:.5,h:1.5},
 {jenis:'pagar',gaya:'seng',foto:891397142,s:[1341,1347],sisi:1,mundur:1.3,warna:0x5f9a6a},
 {jenis:'papan',nama:'Papan Jajanan Pagi',n:22,s:1400,sisi:1,mundur:1.2,teks:['JAJANAN','PAGI'],bg:'#f6c81e',fg:'#a4222a',w:1.3,h:1.9},
 {jenis:'spanduk',n:22,s:1386,sisi:-1,mundur:.9,warna:0xd2433a},
 {jenis:'papan',nama:'Spanduk Cendana',n:24,s:1457,sisi:1,mundur:1.6,teks:['CENDANA'],bg:'#f4f1e4',fg:'#23303c',w:3,h:.95},
 {jenis:'pagar',gaya:'baluster',n:25,s:[1479,1490],sisi:1,mundur:1.2,warna:0xf0e2b8},
 {jenis:'pagar',gaya:'hidup',nama:'Pagar tanaman',foto:781387190,s:[1478,1498],sisi:-1,mundur:1},
 {jenis:'pagar',gaya:'besi',nama:'Pagar putih biru',n:25,foto:781387190,s:[1501,1511],sisi:-1,mundur:1,warna:0x3d6fb5,alas:0xf2f4f5,topi:0x3d6fb5},
 {jenis:'pagar',gaya:'besi',n:341,s:[1512,1520],sisi:-1,mundur:.9,warna:0xe97fa6,alas:0x7cc36a},
 {jenis:'pos',nama:'Kios hijau putih',n:341,s:1521,sisi:1,mundur:1.4,warna:0x2f9a58,w:2.3,d:1.8,kios:true},
 {jenis:'tiang',nama:'Pilar merah putih',n:26,s:1577,sisi:-1,mundur:1.1,warna:0xc8372e},
 {jenis:'pos',nama:'Kios simpang',n:26,s:1580,sisi:1,mundur:1.5,warna:0xc9a26a,w:3,d:2.2,kios:true},
 {jenis:'pos',nama:'Kios blok pintu biru',foto:838231994,s:1607,sisi:1,mundur:1.4,warna:0xa9aaa5,w:3.2,d:2.4,pintu:0x2f6fb5},
 {jenis:'pagar',gaya:'motif',nama:'Tembok motif batu',n:28,s:[1762,1778],sisi:1,mundur:1.1,warna:0x3d7fc0},
 {jenis:'pagar',gaya:'besi',n:288,s:[1786,1791],sisi:-1,mundur:.9,warna:0x3d7fc0},
 {jenis:'pagar',gaya:'besi',n:302,s:[1802,1808],sisi:-1,mundur:.7,warna:0x30343a},
 {jenis:'pagar',gaya:'tembok',nama:'Tembok krem hitam',n:213,foto:838232226,s:[1840,1868],sisi:-1,mundur:1.1,h:1.9,warna:0xeadfbe,alas:0x33302c,lampu:true},
 {jenis:'papan',nama:'Papan Berkah',n:252,s:2001,sisi:1,mundur:1.4,teks:['BERKAH'],bg:'#f4f1e4',fg:'#23303c',w:1.5,h:.7},
 {jenis:'truk',nama:'Truk hijau',n:30,s:2066,sisi:-1,mundur:1.7,warna:0x4fb04c},
 {jenis:'pagar',gaya:'besi',foto:812629758,s:[2110,2127],sisi:1,mundur:1.2,warna:0x26282b,alas:0xc9c6bd,topi:0xc9c6bd},
 {jenis:'pagar',gaya:'tembok',nama:'Tembok semen',foto:838232554,s:[2130,2143],sisi:-1,mundur:1.2,h:1.7,warna:0xa7a7a1,alas:0x8b8b86},
 {jenis:'pagar',gaya:'gerbang',foto:838232554,s:[2143,2149],sisi:-1,mundur:1.2,warna:0x3f78b8},
 {jenis:'pagar',gaya:'baluster',n:319,s:[2243,2254],sisi:1,mundur:1.1,warna:0xf6f4ec},
 {jenis:'jemuran',nama:'Jemuran',n:32,s:2321,sisi:1,mundur:2.2},
 {jenis:'kerangka',nama:'Rangka papan kosong',n:[33,34],s:2338,sisi:-1,mundur:1.1,warna:0x4b5055},
 {jenis:'papan',nama:'Papan kecil hijau',n:499,s:2364,sisi:-1,mundur:1.8,teks:['WARUNG'],bg:'#1f6b46',fg:'#fff8e2',w:1.2,h:.5},
 // ---- Melati Cell
 {jenis:'pagar',gaya:'baluster',nama:'Pagar baluster kanan',n:37,s:[2499,2508],sisi:1,mundur:1.1,warna:0xc6c8c2,alas:'batu',h:.7},
 {jenis:'pos',nama:'Melati Cell',n:37,s:2513,sisi:1,mundur:1,warna:0xa9aaa5,w:4.2,d:2.7,pintu:0x2f6fb5,teks:['MELATI CELL'],bg:'#f4f1e4',fg:'#23303c'},
 {jenis:'pagar',gaya:'baluster',nama:'Pagar baluster kiri',n:37,s:[2501,2510],sisi:-1,mundur:1,warna:0xe6e4da},
 {jenis:'pagar',gaya:'gerbang',nama:'Gerbang cokelat',n:37,s:[2511,2515],sisi:-1,mundur:1,warna:0x7a4a2c},
 {jenis:'pagar',gaya:'baluster',foto:2625108631,s:[2555,2562],sisi:1,mundur:1.1,warna:0xf2f1ea,alas:0xa8392e,h:.7},
 {jenis:'pagar',gaya:'baluster',n:38,foto:2625108631,s:[2563,2576],sisi:1,mundur:1.1,warna:0xdcdad2,alas:'batu',h:.8},
 {jenis:'papan',nama:'Papan Cinta Rasa',n:52,lot:1396579632,teks:['CINTA RASA'],bg:'#f4f1e4',fg:'#23303c',w:2.4,h:.5},
 // ---- office, Toko Umi and up to the mosque
 {jenis:'pagar',gaya:'baluster',nama:'Pagar merah muda',n:43,s:[2703,2715],sisi:1,mundur:1.2,warna:0xe58d9c},
 {jenis:'pagar',gaya:'batu',nama:'Tembok batu percabangan kiri',n:43,s:[2707,2720],sisi:-1,mundur:1.1,h:1.3},
 {jenis:'pagar',gaya:'batu',nama:'Talud batu berlumut',n:44,foto:838234882,s:[2793,2829],sisi:1,mundur:.9,h:1.9,tebal:.7,belang:true},
 {jenis:'kanopi',nama:'Kanopi warung',n:44,s:2808,sisi:-1,mundur:4,w:8,d:3.4,warna:0x24583f},
 {jenis:'papan',nama:'Papan RIDER',n:44,s:2832,sisi:1,mundur:1.3,teks:['RIDER'],bg:'#f4f1e4',fg:'#23303c',w:2.2,h:.9}
]
