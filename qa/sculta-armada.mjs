// Regenerate with node qa/sculta-armada.mjs (Sculta 0.4.8).
// Coordinates in metres: lateral, height, longitudinal. Nose points along +Z.
import {workshop,exportFleet} from './sculta-bengkel.mjs'
const sides=[-1,1],tau=Math.PI*2
const graphite=1,ink=[1,0x888991],flat=[1,0x676971,'flat'],black=[1,0x494949],metal=10,steel=[10,0x969aa3],alloy=[10,0x42434a],bronze=[10,0xe2b37a]
const tyre=[12,0x757174],seat=[11,0xa3a6ac],red=0,blue=2,brake=[9,0xffffff,'front'],lamp=[8,0xffffff,'front'],orange=[8,0xffad53,'front']
function wheels(shop,kind,front,r,x=0){
 const {rod,ring,box,rig}=shop
 const car=!!x,rx=kind==='rxking',aero=kind==='aerox',s=car?Math.sign(x):1
 const w=car?.096:aero?front?.052:.064:rx?.041:.045
 const rim=car?.216:aero?.184:rx?.231:kind==='supra'?.214:.175
 const color=rx?[10,0x4160cd]:aero?bronze:alloy
 rig((front?'front':'rear')+(car?s<0?'R':'L':''))
 const disc=(m,x,r,t,count=16)=>rod(m,[x-t,0,0],[x+t,0,0],r,count)
 if(car){
  const path=[[.205,-w],[r-.04,-w],[r-.007,-w*.83],[r,-w*.55],[r,w*.55],[r-.007,w*.83],[r-.04,w],[.205,w]]
  shop.emit(tyre,'revolve(['+path.map(c=>'('+c+')').join(',')+'],segs=28) | rot(0,90,0)',48)
  disc(black,0,.207,.071,26)
  disc(steel,s*.074,.138,.009,20)
  ring(metal,[s*.095,0,0],rim,.011,28,5)
  disc(alloy,s*.1,.063,.012)
  disc(metal,s*.116,.032,.007)
 }else{
  const section=[[rim,-w*.61],[rim+.018,-w*.92],[r-.037,-w],[r-.011,-w*.69],[r,-.011],[r,.011],[r-.011,w*.69],[r-.037,w],[rim+.018,w*.92],[rim,w*.61]]
  shop.emit([12,0x909096],'revolve(['+section.map(c=>'('+c+')').join(',')+'],segs=32) | cut(cyl('+(rim-.003)+',0.24,segs=32)) | rot(0,90,0)',52)
  shop.emit(color,'pipe('+ (rim+.006)+','+(rim-.014)+','+(w*1.44)+') | rot(0,90,0)',38)
  for(const d of sides)ring(color,[d*w*.72,0,0],rim,rx?.014:.008,28,5)
  disc(steel,0,.044,w+.011)
  disc(color,0,.052,w*.72)
 }
 const count=rx?28:5
 for(let j=0;j<count;j++){
  const a=j*tau/count
  for(const d of car||aero?sides:[1]){
   const b=a+(rx?(-1)**j*.25:car?d*.21:aero?.16*d:.08)
   const p=[car?s*.11:rx?(-1)**j*.031:aero?d*.004:0,.037*Math.cos(a),.037*Math.sin(a)]
   const q=[car?s*.092:0,rim*Math.cos(b),rim*Math.sin(b)]
   rod(rx?metal:car?d<0?metal:steel:color,p,q,rx?.0031:aero?.012:car?.02:.019,rx?4:6)
  }
 }
 if(!car&&front){
  const a=-w*.86
  disc(metal,a,.109,.006,24)
  disc(rx?bronze:alloy,a-.008,.066,.006)
  for(let j=0;j<12;j++){
   const p=j*tau/12,y=.09*Math.sin(p),z=.09*Math.cos(p)
   rod(flat,[a-.009,y,z],[a-.005,y,z],.0062,5)
  }
  disc(steel,a-.014,.026,.006,8)
 }
}
function motorcycle(kind,r,f,y,z){
 const shop=workshop(kind),{rig,box,rod,tube,hull,panel,ring}=shop
 const rx=kind==='rxking',cub=kind==='supra',maxi=kind==='aerox',mio=kind==='mio'
 wheels(shop,kind,true,r);wheels(shop,kind,false,r)
 rig('body')
 // Each reference has a different frame and saddle curve.
 if(rx){
  hull(seat,[[-.897,.878,.899,.066],[-.864,.812,.896,.108],[-.811,.793,.873,.128],[-.689,.755,.835,.139],[-.39,.712,.795,.149],[-.176,.707,.792,.136],[-.078,.722,.795,.114]])
  hull(blue,[[-.187,.689,.747,.095],[-.085,.67,.836,.166],[.068,.655,.872,.183],[.236,.687,.913,.188],[.345,.752,.923,.166],[.407,.783,.892,.113]])
  rod(metal,[0,.908,.249],[0,.924,.249],.051,12)
  hull(blue,[[-.526,.681,.742,.109],[-.391,.56,.729,.145],[-.244,.53,.709,.14],[-.108,.667,.724,.137]])
  hull(blue,[[-.998,.603,.624,.055],[-.961,.631,.674,.083],[-.903,.676,.717,.101],[-.766,.726,.785,.108],[-.547,.621,.777,.118],[-.474,.663,.747,.103]])
  box(brake,[0,.7,-.911],[.172,.056,.053],.011)
  for(const s of sides){
   const a=x=>x*s
   tube(ink,[[a(.072),.788,-.816],[a(.089),.731,-.305],[a(.076),.682,.107],[a(.05),.827,.421]],.023)
   tube(flat,[[a(.061),.841,.419],[a(.11),.363,.217],[a(.106),.258,.114],[a(.103),.239,-.134],[a(.096),.327,-.21],[a(.076),.704,-.35]],.02)
   box(steel,[a(.105),.321,-.42],[.05,.055,.523],.009,[-6,0,0])
   rod(metal,[a(.121),.358,-.37],[a(.135),.342,-.166],.019)
  }
  for(const s of sides){
   // Custom swingarm brackets, coil canisters and transmission guard.
   const x=s*.154
   tube(metal,[[x,.327,-.389],[x,.36,-.289],[x,.355,-.164],[x,.311,-.151],[x,.303,-.328],[x,.327,-.389]],.013)
   rod(steel,[x,.6,-.594],[x,.72,-.543],.033)
   rod(alloy,[x,.582,-.6],[x,.612,-.582],.035)
   tube(alloy,[[s*.095,.329,-.692],[s*.115,.364,-.526],[s*.121,.364,-.307]],.019)
  }
  box(15,[0,.553,.063],[.244,.248,.214],.022,[-14,0,0])
  for(let j=0;j<6;j++)box(alloy,[0,.485+j*.026,.061+j*.006],[.253,.014,.22],.004,[-12,0,0])
  box(steel,[0,.394,-.047],[.265,.157,.272],.034)
  box(alloy,[0,.581,-.144],[.183,.188,.179],.039)
  rod(ink,[0,.773,.275],[0,.528,.078],.031)
  rod(black,[0,.71,-.306],[0,.479,-.127],.025)
  rod(steel,[-.148,.391,-.086],[.148,.391,-.086],.099,14)
  rod([10,0x727e85],[-.157,.391,-.086],[.157,.391,-.086],.084,14)
  rod(steel,[-.134,.383,.05],[.134,.383,.05],.063,12)
  // Two-stroke expansion chamber with conical, welded sections.
  const pipe=[[-.044,.526,.152],[-.103,.427,.247],[-.122,.321,.281],[-.128,.264,.277],[-.134,.223,.246],[-.14,.192,.121],[-.153,.179,-.076],[-.174,.21,-.235],[-.182,.278,-.404],[-.19,.342,-.508]]
  const rr=[.023,.023,.024,.025,.029,.046,.054,.046,.025,.021]
  tube([10,0xb9a68c],pipe,.024,9)
  tube([10,0xb9a287],pipe.slice(4,9),.036,10)
  for(let j=1;j<pipe.length-1;j++){
   const [x,y,z]=pipe[j]
   shop.emit([10,0xb39b82],'sphere('+rr[j]+',segs=10,rings=6) | move('+[x,y,z]+')',71)
  }
  for(let j=1;j<pipe.length;j++){
   rod([10,0xb69982],pipe[j-1],pipe[j],(rr[j-1]+rr[j])*.5,10)
   rod(steel,pipe[j],pipe[j].map((v,k)=>v+(pipe[j-1][k]-v)*.08),rr[j]+.005)
  }
  rod(metal,pipe.at(-1),[-.191,.55,-.812],.042,12)
  rod(steel,[-.19,.334,-.499],[-.191,.351,-.524],.044,12)
  rod(steel,[-.191,.542,-.8],[-.191,.554,-.814],.044,12)
  rod(alloy,[-.191,.55,-.812],[-.191,.558,-.824],.034)
 }else{
  if(cub){
   hull(seat,[[-.782,.786,.838,.078],[-.657,.756,.841,.134],[-.513,.727,.829,.163],[-.321,.689,.788,.158],[-.124,.674,.783,.121],[-.074,.706,.76,.078]])
   hull(graphite,[[-.951,.806,.842,.07],[-.754,.679,.801,.15],[-.42,.51,.754,.165],[-.213,.447,.719,.157],[-.083,.422,.689,.12],[-.004,.337,.521,.093]])
   hull(ink,[[-.407,.391,.558,.115],[-.121,.192,.535,.142],[.023,.178,.497,.135],[.104,.214,.492,.098],[.231,.504,.682,.092],[.431,.665,.879,.113]])
   hull(red,[[.091,.276,.471,.115],[.146,.193,.539,.132],[.168,.178,.573,.142],[.219,.399,.611,.157],[.319,.556,.743,.183],[.417,.635,.87,.189],[.535,.683,.84,.168],[.635,.695,.758,.072]])
   hull(ink,[[.393,.754,.921,.111],[.509,.747,.898,.124],[.619,.699,.768,.083],[.665,.721,.757,.041]])
   // Recess on the inside of the underbone leg shield, behind the fender.
   panel(ink,[[[-.093,.239,.194],[-.123,.395,.225],[-.13,.548,.325],[-.135,.631,.423]],
    [[0,.247,.207],[0,.393,.244],[0,.551,.353],[0,.63,.445]],
    [[.093,.239,.194],[.123,.395,.225],[.13,.548,.325],[.135,.631,.423]]],.015)
   box(15,[0,.312,-.115],[.273,.179,.333],.025)
   rod(alloy,[-.17,.318,-.121],[.17,.318,-.121],.097,14)
   rod(steel,[-.179,.318,-.121],[.179,.318,-.121],.063,12)
  }else if(maxi){
   hull(seat,[[-.869,.834,.892,.093],[-.763,.813,.896,.159],[-.578,.76,.854,.191],[-.488,.687,.789,.19],[-.242,.628,.761,.168],[-.132,.622,.733,.139],[-.061,.633,.687,.077],[-.043,.638,.661,.055]])
   hull(graphite,[[-.917,.804,.89,.08],[-.77,.674,.834,.156],[-.49,.517,.735,.209],[-.208,.389,.661,.21],[-.055,.341,.631,.164],[.096,.323,.516,.128]])
   hull(ink,[[-.43,.262,.614,.153],[-.284,.161,.59,.198],[.036,.148,.429,.192],[.162,.157,.494,.181],[.254,.172,.606,.201],[.319,.236,.696,.221],[.411,.395,.798,.213]])
   hull(graphite,[[.113,.233,.457,.15],[.25,.208,.623,.22],[.343,.25,.771,.24],[.414,.432,.867,.25],[.558,.607,.805,.229],[.681,.667,.729,.141],[.721,.685,.705,.056]])
   hull(ink,[[.311,.751,.821,.089],[.353,.751,.912,.114],[.441,.77,.896,.147],[.511,.736,.856,.188],[.665,.717,.765,.108],[.711,.718,.731,.056]])
  }else{
   hull(seat,[[-.749,.746,.781,.066],[-.692,.718,.79,.11],[-.589,.704,.801,.136],[-.454,.681,.787,.163],[-.322,.649,.759,.163],[-.143,.633,.754,.154],[-.086,.636,.745,.145],[-.034,.643,.724,.112],[-.011,.663,.692,.057]])
   hull(graphite,[[-.847,.684,.775,.082],[-.704,.594,.761,.15],[-.461,.466,.695,.166],[-.153,.269,.673,.168],[-.053,.227,.651,.134],[.027,.212,.304,.126]])
   hull(ink,[[-.442,.266,.445,.126],[-.155,.158,.373,.153],[.003,.137,.243,.167],[.241,.135,.231,.169],[.315,.166,.307,.157],[.416,.308,.626,.176]])
   hull(graphite,[[.227,.157,.227,.142],[.29,.168,.441,.155],[.38,.251,.853,.179],[.432,.441,.883,.172],[.51,.578,.827,.189],[.61,.584,.706,.155],[.675,.604,.643,.081]])
   box(flat,[0,.23,.136],[.302,.018,.289],.008)
   for(const s of sides){
    tube(graphite,[[s*.139,.231,.21],[s*.155,.296,-.086],[s*.183,.434,-.25],[s*.169,.514,-.383]],.039)
    rod(ink,[s*.076,.261,.077],[s*.077,.178,.072],.023)
   }
  }
  for(const s of sides){
   if(maxi){
    rod(bronze,[s*.153,.498,-.554],[s*.153,.621,-.548],.031)
    box(15,[s*.198,.353,-.182],[.055,.151,.17],.026,[-12,0,0])
    rod(steel,[s*.229,.557,.365],[s*.251,.557,.365],.029,12)
   }
   tube(mio?metal:ink,[[s*.149,.733,-.615],[s*.118,mio?.8:.864,-.821],[s*.07,mio?.794:.853,-.867]],.017)
  }
  rod(mio?metal:ink,[-.071,mio?.794:.853,-.867],[.071,mio?.794:.853,-.867],.017)
  if(maxi){
   // Coolant fan grille just ahead of the silencer.
   rod(ink,[-.205,.341,-.244],[-.242,.341,-.244],.102,12)
   rod(black,[-.24,.341,-.244],[-.249,.341,-.244],.081,12)
   for(let j=-3;j<=3;j++){
    const width=Math.sqrt(.082**2-(.019*j)**2)
    rod(alloy,[-.253,.341+.019*j,-.244-width],[-.253,.341+.019*j,-.244+width],.004,5)
   }
   for(const s of sides)tube(graphite,[[s*.176,.18,.254],[s*.201,.184,.021],[s*.191,.207,-.149]],.021)
  }
  const tail=mio?-.843:maxi?-.916:-.929
  hull(graphite,[[tail-.012,.683,.751,.075],[tail+.068,.611,.797,.127],[tail+.153,.605,.783,.143]])
  box(brake,[0,.478,tail+.003],[.091,.029,.022],.007)
  for(const s of sides)tube(ink,[[s*.101,.658,tail+.064],[s*.117,.675,tail+.09],[s*.129,.619,tail+.211]],.012)
  box(brake,[0,mio?.708:maxi?.837:.798,tail],[.159,.081,.055],.019,[-18,0,0])
  box(ink,[0,.576,tail+.041],[.115,.384,.038],.014,[24,0,0])
  box(flat,[0,.595,tail+.029],[.214,.094,.024],.009,[24,0,0])
  box(flat,[0,.681,tail+.056],[.122,.093,.092],.018)
  rod(ink,[-.104,.687,tail+.023],[.104,.687,tail+.023],.014)
  rod(ink,[0,.687,tail+.023],[0,.698,tail+.111],.028)
  if(!mio)rod(flat,[0,.288,.077],[0,.216,.077],.029)
  for(const s of sides)box(orange,[s*.117,.687,tail+.023],[.056,.031,.045],.012)
  if(maxi)for(const s of sides){
   box(ink,[s*.208,.606,.506],[.088,.127,.096],.017,[14,0,0])
   box(orange,[s*.211,.604,.556],[.053,.072,.021],.009,[14,0,0])
  }
  if(!cub){
   hull(graphite,[[-.7,r,.442,.091],[-.524,.328,.501,.138],[-.347,.42,.596,.161],[-.139,.348,.511,.151]])
   box(15,[0,.349,-.231],[.297,.216,.265],.028)
   rod(ink,[.131,r,-f],[.131,.359,-.19],.101,12)
   rod(alloy,[.139,r,-f],[.139,.36,-.211],.079,10)
   rod(flat,[.125,.341,-.291],[.229,.341,-.291],.114,16)
   if(maxi)box(15,[-.165,.355,-.168],[.044,.143,.149],.016)
   if(mio)for(const s of sides){
    box(ink,[s*.159,.381,-.182],[.051,.172,.231],.023,[28,0,0])
    tube(alloy,[[s*.158,.24,-.08],[s*.172,.39,-.218],[s*.156,.486,-.368]],.019)
   }
   tube(ink,[[.157,r+.057,-f-.067],[.165,.428,-.527],[.172,.434,-.292]],.054,8)
   rod(alloy,[.13,.323,-.392],[.22,.323,-.391],.093,14)
  }
  tube(alloy,[[-.073,.309,.011],[-.11,.199,-.074],[-.158,.192,-.293],[-.193,.231,-.413]],.024)
  const a=[-.196,.235,-.387],b=[-.196,maxi?.477:.423,-.864]
  rod(ink,a,b,maxi?.089:.063,12)
  rod(flat,b,[-.196,b[1]+.008,-.886],maxi?.042:.03)
  box(maxi?graphite:metal,[-.252,(a[1]+b[1])*.5,-.631],[.048,maxi?.144:.08,.436],.023,[maxi?27:21,0,0])
  for(let i=0;i<2;i++)rod(steel,[-.273,.308+i*.108,-.538-i*.204],[-.282,.308+i*.108,-.538-i*.204],.009)
 }
 for(const s of sides){
  const low=[s*.105,r+.012,-f],high=[s*.142,rx?.728:.666,-.484]
  rod(steel,low,high,.026)
  rod(ink,[s*.089,r,-f],[s*.112,.311,-.187],.028)
  for(let j=0;j<8;j++){
   const at=t=>low.map((v,k)=>v+(high[k]-v)*t)
   rod(j===7&&rx?metal:flat,at(.212+j*.081),at(.248+j*.081),.039,7)
  }
  rod(alloy,[s*.089,.252,.08],[s*.199,.252,.08],.021)
  if(rx){
   rod(alloy,[s*.049,.327,-.219],[s*.081,.532,-.294],.022)
   rod(steel,[s*.058,.564,-.037],[s*.072,.59,-.164],.039)
   tube(ink,[[s*.075,.589,-.147],[s*.064,.393,-.149],[s*.047,.349,-.298]],.012,6)
   for(let j=0;j<6;j++){
    const a=j*tau/6,cy=.39+.071*Math.sin(a),cz=-.086+.071*Math.cos(a)
    rod(alloy,[s*.156,cy,cz],[s*.162,cy,cz],.008,6)
   }
  }
  rod(steel,[s*.091,.338,-.346],[s*.218,.338,-.346],.019)
 }
 // Fork, front fender and handlebar rotate about the inclined steering axis.
 rig('fork')
 const guard=rx?blue:ink
 hull(guard,[[f-.272,r+.097,r+.163,.052],[f-.211,r+.187,r+.244,.073],[f-.135,2*r-.016,2*r+.028,.082],[f-.071,2*r+.007,2*r+.045,.086],[f,2*r+.017,2*r+.053,.09],[f+.075,2*r+.007,2*r+.047,.087],[f+.141,2*r-.013,2*r+.025,.083],[f+.214,2*r-.05,2*r-.016,.072],[f+.257,2*r-.073,2*r-.064,.043]],64)
 for(const s of sides){
  const a=[s*.081,r,f],b=[s*.081,y-.097,z+.027]
  rod(rx||mio?metal:alloy,a,b,rx?.023:.022,10)
  rod(rx||mio?metal:ink,[s*.081,r-.011,f],[s*.081,r+.236,f-.062],.034,9)
  rod(steel,[s*.069,r,f],[s*.117,r,f],.019)
  tube(rx?metal:ink,[[0,y-.063,z+.049],[s*.113,y-.034,z+.015],[s*.178,y,z],[s*.321,y,z-.029]],.015)
  rod(flat,[s*.204,y,z-.006],[s*.329,y,z-.031],.022)
  box(ink,[s*.196,y,z-.004],[.058,.054,.055],.009)
  tube(steel,[[s*.178,y,z],[s*.221,y-.016,z+.061],[s*.309,y-.019,z+.053]],.006,6)
  if(!rx){
   tube(ink,[[s*.164,y,z],[s*.208,y+.12,z+.034],[s*.287,y+.184,z+.069]],.008)
   const ry=s*(maxi?23:32)
   shop.emit(ink,'sphere(1,segs=12,rings=6) | scale('+(mio?.062:.073)+','+(maxi?.035:.048)+',0.028) | rot(0,'+ry+','+s*(mio?5:20)+') | move('+[s*.308,y+.19,z+.07]+')',74)
   shop.emit(metal,'sphere(1,segs=12,rings=5) | scale('+(mio?.052:.061)+','+(maxi?.026:.037)+',0.007) | rot(0,'+ry+','+s*(mio?5:20)+') | move('+[s*.308-s*.01,y+.19,z+.049]+')',74)
  }else{
   tube(black,[[s*.224,y,z+.024],[s*.104,.915,.522],[s*.107,.779,.542],[s*.083,.577,.621],[s*.084,.414,.59]],.007)
  }
 }
 rod(ink,[-.118,.858,z+.044],[.118,.858,z+.044],.034)
 rod(alloy,[0,.8,z+.065],[0,y,z],.061)
 box(ink,[-.09,r+.065,f-.071],[.054,.105,.067],.017)
 if(rx){
  box(ink,[0,.841,.463],[.131,.125,.072],.024,[10,0,0])
  for(const s of sides)tube(ink,[[s*.098,.95,.426],[s*.14,.91,.484],[s*.128,.861,.528],[s*.111,.713,.553],[s*.083,.584,.553]],.006)
  box(ink,[-.173,y+.061,z],[.051,.067,.047],.008)
  box(red,[-.173,y+.092,z],[.057,.014,.052],.004)
 }else{
  hull(graphite,[[z-.074,y-.029,y+.024,.111],[z-.003,y-.042,y+.044,.171],[z+.081,y-.049,y+.027,.153],[z+.142,y-.063,y+.009,.106],[z+.161,y-.059,y-.002,.051]])
  if(maxi)hull(ink,[[z-.046,y-.029,y+.061,.104],[z+.048,y-.038,y+.025,.128],[z+.14,y-.071,y-.007,.062]])
 }
 box(ink,[0,y+.016,z-.053],[.191,.097,.099],.019,[-32,0,0])
 box([14,0xffffff,'front'],[0,y+.045,z-.104],[.148,.061,.019],.008,[-32,0,0])
 shop.finish({radius:r,front:f,rear:-f,y,z,seat:rx?.79:mio?.752:maxi?.76:.78})
}
motorcycle('aerox',.279,.675,1.041,.409)
motorcycle('supra',.293,.618,1.029,.416)
motorcycle('rxking',.309,.669,1.008,.39)
motorcycle('mio',.254,.619,1.005,.405)

function mpv(kind){
 const shop=workshop(kind),{rig,box,rod,tube,hull,panel}=shop
 const big=kind==='innova'
 const L=big?2.367:2.114,w=big?.914:.84,h=big?1.79:1.695,r=big?.346:.314
 const front=big?1.44:1.283,rear=big?-1.322:-1.283,track=w-.116
 for(const s of sides)for(const ahead of [true,false])wheels(shop,kind,ahead,r,s*track)
 const paint=big?1:3,shade=big?[1,0xb8b8bd]:[3,0xb2b3b5]
 const belt=big?1.163:1.078,wind=big?1.298:1.201,lip=big?.242:.382
 const hinge=big?.984:.856,post=big?-.184:-.127,top=h-.096
 const cut=[front,rear].map(z=>' | cut(cyl('+(r+.046)+',2.28,segs=32,axis=x),at=(0,'+r+','+z+'))').join('')
 const door=' | cut(box(2.28,1.28,'+(hinge-post)+'),at=(0,0.981,'+(hinge+post)*.5+'))'
 rig('body')
 hull(paint,[[-L,.349,belt+.023,w-.162,.88,.85,.77],[-L+.048,.266,belt+.051,w-.066,.92,.87,.77],
  [-L+.255,.232,belt+.063,w,.93,.9,.79],[rear,.231,belt+.031,w,.934,.91,.775],[post-.052,.214,belt+.005,w,.929,.936,.764],
  [hinge+.043,.214,belt,w,.932,.94,.755],[wind,.226,belt-.009,w,.93,.932,.73],[front+.168,.244,belt-.047,w,.888,.904,.69],
  [L-.299,.264,big?1.032:.961,w-.018,.831,.929,.761],[L-.119,.289,big?.968:.895,w-.08,.852,.928,.74],
  [L,.314,big?.93:.867,w-.232,.947,.91,.767]],46,cut+door)
 // Real wheel cutouts, tyre liners and a shallow floor below both doors.
 box(flat,[0,.26,0],[1.39,.112,1.75],.032)
 for(const z of [front,rear]){
  rod(black,[-track,r,z],[track,r,z],.048,12)
  // Wheel wells are closed above the axle and clipped at the sill.
  for(const s of sides)shop.emit(black,'cyl('+(r+.05)+',0.123,segs=32,axis=x) | cut(box(1,0.8,1.1),at=(0,-0.49,0)) | move('+[s*(track-.157),r,z]+')',53)
 }
 // A tapered apron rounds off the bumper into the wings.
 hull(paint,[[L-.343,.288,.739,w-.023,.975,.915],[L-.207,.28,.725,w-.043,.966,.908],
  [L-.095,.298,.729,w-.076,.961,.93],[L-.007,.311,.723,w-.16,.968,.93],[L+.016,.333,.702,w-.225,.971,.941]],53)
 const t=w-.153
 hull(paint,[[-L+.191,top-.046,top+.017,t-.068],[-L+.362,top-.014,h-.031,t-.009],
  [-1.355,top,h-.008,t+.026],[-.646,top+.019,h,t+.026],[lip-.315,top+.005,h-.007,t+.003],[lip-.073,top-.003,h-.032,t-.015],[lip+.051,top-.014,top+.021,t-.027]],54)
 const p=(s,y,z)=>[s*(w-.057-(y-belt)*.186),y,z]
 const a=-L+.094,b=-L+.398,last=big?-1.059:-.99
 for(const s of sides){
  for(const z of [front,rear]){
   const path=[]
   for(let i=0;i<=16;i++)path.push([s*(w-.016),r+(r+.052)*Math.sin(i*Math.PI/16),z+(r+.052)*Math.cos(i*Math.PI/16)])
   tube(paint,path,.022,6)
  }
  // Rear door, swept C and D pillars, belt trim and fuel flap.
  panel(14,[[p(s,belt+.066,a),p(s,top-.046,b)],[p(s,belt+.066,last-.088),p(s,top,last-.129)]])
  panel(14,[[p(s,belt+.052,last-.037),p(s,top+.012,last-.091)],[p(s,belt+.003,post),p(s,top+.012,post)]])
  panel(paint,[[p(s,belt+.029,a-.033),p(s,top-.012,b-.148)],[p(s,belt+.08,a+.341),p(s,top-.023,b+.008)]],.051)
  rod(ink,p(s,belt+.035,last-.041),p(s,top+.006,last-.116),.042)
  rod(ink,p(s,belt+.004,post),p(s,top+.022,post-.03),.047)
  rod(metal,p(s,belt+.056,last-.052),p(s,belt+.004,post),.012)
  rod(ink,p(s,belt+.063,a),p(s,belt+.057,last-.056),.021)
  tube(ink,[p(s,top-.035,b),p(s,top+.009,last),p(s,top+.018,post),p(s,top-.001,lip)],.023)
  rod(paint,p(s,belt-.006,wind+.041),p(s,top+.012,lip),.041)
  panel(14,[[p(s,belt,hinge-.003),p(s,belt+.159,hinge-.002)],[p(s,belt,wind+.026),p(s,belt+.017,wind+.03)]])
  box(metal,[s*(w+(big?.016:-.006)),belt-.134,last+.142],[.056,.042,.184],.015)
  for(const edge of [post,hinge])box(flat,[s*(w-.078),.716,edge],[.064,.749,.041],.008)
  box(shade,[s*(w-.01),.29,0],[.05,.098,1.724],.018)
  box(ink,[s*w,.241,0],[.077,.047,1.739],.014)
  tube(ink,[[s*w,.713,last-.213],[s*(w+.002),.912,last-.179],[s*(w-.018),belt+.01,last-.07]],.006)
  if(s<0)box(big?alloy:paint,[s*w,.894,-1.657],[.012,.141,.167],.005)
  // Lamps wrap across the corners instead of hovering beyond the hood.
  const W=w-.008,F=L-.012,Y=big?.829:.784
  // Upper fog-lamp surround and short bumper wings.
  box(flat,[s*(w-.232),.494,L-.085],[.135,.155,.047],.019,[5,-s*18,0])
  tube(steel,[[s*.602,.358,L+.022],[s*(w-.146),.33,L-.058],[s*(w-.102),.352,L-.121]],.016)
  panel(lamp,[[[s*.415,Y-.066,F+.02],[s*.431,Y+.074,F+.016]],
   [[s*(W-.143),Y-.039,F-.087],[s*(W-.171),Y+.089,F-.117]],
   [[s*(W-.045),Y+.019,F-.202],[s*(W-.077),Y+.133,F-.231]],
   [[s*W,Y+.093,F-.399],[s*(W-.033),Y+.166,F-.535]]],.012)
  tube(metal,[[s*.43,Y+.071,F+.027],[s*(W-.164),Y+.098,F-.117],[s*(W-.066),Y+.147,F-.234],[s*(W-.03),Y+.185,F-.518]],.012)
  panel(flat,[[[s*.563,.356,F+.017],[s*.611,.642,F+.003]],[[s*(W-.101),.354,F-.112],[s*(W-.091),.624,F-.114]]],.018)
  rod(steel,[s*.607,.358,F+.022],[s*(W-.091),.333,F-.078],.023)
  const Y2=belt-.11
  panel(brake,[[[s*.322,Y2-.082,-L-.019],[s*.382,Y2+.072,-L-.013]],
   [[s*(w-.173),Y2-.115,-L-.008],[s*(w-.155),Y2+.112,-L-.004]],
   [[s*(w-.021),Y2-.08,-L+.078],[s*(w-.073),Y2+.129,-L+.078]],
   [[s*(w+.003),Y2-.038,-L+.274],[s*(w-.041),Y2+.152,-L+.327]]],.021)
  panel(lamp,[[[s*.402,Y2-.059,-L-.031],[s*.412,Y2+.022,-L-.03]],[[s*.599,Y2-.055,-L-.027],[s*.609,Y2+.029,-L-.021]]])
  box(brake,[s*(w-.209),.432,-L-.003],[.161,.031,.021],.006)
  rod(shade,[s*.664,.534,-L-.005],[s*.764,.939,-L+.001],.01)
 }
 // Lower grille, bumper diffuser, horizontal grille blades and chrome surround.
 const lower=big?.529:.319,upper=big?.925:.789
 const gz=L+.019
 panel([13,0xd3d6dc,'front'],[[[-.546,lower,gz],[-.431,upper,gz]],[[.546,lower,gz],[.431,upper,gz]]],.018)
 for(const s of sides)tube(big?metal:steel,[[0,upper,gz+.021],[s*.438,upper,gz+.021],[s*.543,lower+.055,gz+.024],[s*.486,lower,gz+.024],[0,lower,gz+.024]],big?.018:.011)
 if(big){
  box(black,[0,.396,L+.004],[1.113,.176,.049],.023)
  box(steel,[0,.331,L+.012],[.824,.075,.071],.02)
 }else box(metal,[0,.834,L+.016],[.965,.051,.034],.014)
 for(const d of sides){
  if(big&&d<0)continue
  const y=d<0?belt-.014:big?.814:.844
  rod(metal,[0,y,d*(L-.012)],[0,y,d*(L+.061)],.066,14)
  rod(flat,[0,y,d*(L+.061)],[0,y,d*(L+.068)],.048,14)
  box(metal,[0,y,d*(L+.073)],[.014,.078,.014],.004)
  const py=d<0?belt-.283:big?.448:.537
  box(flat,[0,py,d*(L+.027)],[.433,.121,.089],.009)
  if(!big){
   // Small pressed licence characters, legible in the garage and both mirrors.
   const strokes=[[0,1,1,0],[0,0,1,0],[0,-1,1,0],[-.5,.5,0,1],[.5,.5,0,1],[-.5,-.5,0,1],[.5,-.5,0,1]]
   ;['13456','46','01346','046','01236','01345','13456'].forEach((code,i)=>{
    for(const k of code){
     const [u,v,a,b]=strokes[k]
     box(3,[d*(.048*(i-3)+u*.027),py+v*.028,d*(L+.074)],[.006+a*.017,.006+b*.018,.008])
    }
   })
  }
 }
 box(ink,[0,.58,-L],[1.298,.027,.037],.01)
 box(flat,[0,.748,-L-.003],[1.111,.389,.048],.021)
 if(!big)box(paint,[0,.749,-L-.02],[1.176,.362,.045],.021)
 box(steel,[0,.299,-L+.083],[1.242,.055,.122],.024)
 box(paint,[0,top+.021,-L+.177],[t*2,.065,.292],.022,[-3,0,0])
 box(brake,[0,top+.002,-L+.016],[.381,.036,.039],.009)
 for(const x of [-.442,-.213,.213,.442])box(shade,[x,h-.006,-1.139],[.033,.024,1.443],.009)
 box(ink,[0,h-.012,big?-1.847:-1.527],[.052,.09,.153],.022,[-21,0,0])
 rig('glass')
 const window=[14,0xe7e9eb,'front']
 panel(window,[[p(-1,belt-.014,wind+.087),p(-1,top+.006,lip+.009)],[[0,belt-.016,wind+.126],[0,top+.011,lip+.072]],[p(1,belt-.014,wind+.087),p(1,top+.006,lip+.009)]],.017)
 panel(window,[[p(-1,belt+.017,-L+.019),p(-1,top-.011,b-.137)],[[0,belt+.013,-L+.009],[0,top+.014,b-.173]],[p(1,belt+.017,-L+.019),p(1,top-.011,b-.137)]],.021)
 rod(ink,[0,belt+.031,-L-.001],[.441,belt+.074,-L+.004],.013)
 for(const s of sides){
  rig(s<0?'driver':'exit')
  const x=s*w
  const edge=(y,z,f)=>[s*(w-f),y,z]
  panel(paint,[[edge(.332,post+.009,.033),edge(.502,post+.009,.009),edge(.914,post+.009,.005),edge(belt,post+.009,.052)],
   [edge(.332,hinge-.005,.033),edge(.502,hinge-.005,.009),edge(.914,hinge-.005,.005),edge(belt,hinge-.005,.052)]],.034)
  if(!big)box(metal,[s*(w-.005),belt-.144,post+.189],[.053,.041,.193],.016)
  rod(shade,[x,.468,post+.017],[x,.468,hinge-.024],.014)
  panel(14,[[p(s,belt,post+.011),p(s,top+.016,post+.01)],
   [p(s,belt,lip),p(s,top+.001,lip)],[p(s,belt,hinge),p(s,belt+.161,hinge)]],.011)
  rod(ink,p(s,belt,hinge),p(s,belt+.182,hinge),.012)
  rod(metal,p(s,belt,post),p(s,belt,hinge),.012)
  rod(flat,[s*(w-.079),belt,hinge-.08],[s*(w+.094),belt+.071,hinge-.13],.042)
  box(big?metal:paint,[s*(w+.097),belt+.104,hinge-.143],[.201,.125,.161],.033)
  box(ink,[s*(w+.097),belt+.073,hinge-.163],[.198,.051,.146],.014)
  box(steel,[s*(w+.097),belt+.113,hinge-.229],[.166,.084,.019],.008)
 }
 shop.finish({front,rear,radius:r,track,hinge,post,h,w,L})
}
mpv('innova')
mpv('veloz')
exportFleet()
