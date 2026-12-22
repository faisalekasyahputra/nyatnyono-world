import {T,PI,sin,cos,box,pole,rod,group,blob,Patch} from './kit.js'
import {label,wood,hip,scooter,screen} from './ziarah.js'
import {ceramic,patina,roofPlane} from './umi-surface.js'

const lime=0x97c356,mint=0xc0ed9b,white=0xfffaeb,grey=0x94968c,teak=0x713e28,glass=0x233032
const yaw=1.18,origin=[173.4,-31.59,-115.81]
function local(x,z){
 const u=x-origin[0],v=z-origin[2]
 return [u*cos(yaw)-v*sin(yaw),u*sin(yaw)+v*cos(yaw)]
}
export function laneFloor(x,z,base){
 const [a,b]=local(x,z)
 if(Math.abs(a)<5.52&&b>0&&b<2.21)return origin[1]-(b>1.83?.157:0)
 return base
}

function woodPanel(g,x,door){
 const y=door?0:.662
 box(g,teak,x,1.32+y/2,.063,.739,2.624-y,.119)
 box(g,glass,x,2.4,.128,.598,.248,.022)
 box(g,glass,x,1.501,.128,.593,1.311,.022)
 for(const s of [-1,1]){
 box(g,teak,x+s*.167,1.505,.153,.034,1.335,.033)
 box(g,wood,x+s*.141,2.393,.153,.028,.237,.032)
 }
 for(let j=0;j<3;j++)box(g,teak,x,1.119+.283*j,.154,.6,.04,.057)
 if(door){
 box(g,wood,x,.412,.133,.556,.608,.036)
 pole(g,0xc4aa67,x+.231,1.22,.19,.018,.269)
 }
}
function prayerHall(root){
 const g=group(root,...origin,yaw)
 const facade=ceramic('#c0b79c','#aea98e',38,6)
 const veranda=ceramic('#ebae60','#f7bd78',24,4)
 box(g,lime,0,.91,-3.39,10.91,5.74,6.78)
 box(g,facade,0,1.414,.016,9.21,2.828,.071)
 box(g,mint,0,-.782,1.089,11.02,1.284,2.205)
 box(g,veranda,0,-.075,.906,11,.151,1.846)
 box(g,veranda,0,-.179,2.01,11,.044,.393)
 box(g,white,0,-.022,1.794,10.94,.053,.034)
 for(const i of [-6,-5,-1.5,-.5,.5,1.5,5,6])woodPanel(g,i*.704,Math.abs(i)===6||Math.abs(i)===.5)
 for(const i of [-1,1]){
 const x=i*3.41
 pole(g,teak,x,3.189,.098,.224,.061).rotation.x=PI/2
 pole(g,white,x,3.189,.132,.205,.02).rotation.x=PI/2
 rod(g,glass,[x,3.189,.15],[x+.039,3.332,.15],.011)
 rod(g,glass,[x,3.189,.15],[x-.096,3.138,.15],.014)
 }
 label(g,['MUSALA'],0,3.127,.131,1.73,.503,'#25472e','#f6dc8e')
 // Faceted canopy, with a projecting centre bay and stepped fascia.
 const lip=[[-5.83,1.92],[-4.64,1.92],[-4.13,2.2],[-2.57,2.2],[-1.92,2.49],[1.92,2.49],[2.57,2.2],[4.13,2.2],[4.64,1.92],[5.83,1.92]]
 box(g,mint,0,3.57,.914,11.68,.169,2.22)
 for(let i=1;i<lip.length;i++){
 const [a,b]=lip[i-1],[c,d]=lip[i],L=Math.hypot(a-c,b-d)
 const f=group(g,(a+c)/2,3.561,(b+d)/2,Math.atan2(b-d,c-a))
 box(f,mint,0,0,0,L+.03,.584,.153)
 box(f,0xa8da86,0,.252,.044,L+.037,.063,.183)
 box(f,mint,0,.324,.032,L+.064,.064,.21)
 box(f,0xe8deb5,0,-.236,-.384,L,.061,.73)
 }
 for(const i of [-5.44,-2.41,2.41,5.44]){
 box(g,lime,i,3.223,.985,.215,.311,1.97)
 box(g,lime,i,3.004,.616,.165,.163,1.211)
 }
 box(g,lime,5.835,1.055,1.02,.136,2.82,1.78)
 box(g,0x65704d,5.839,2.475,1.354,.232,.065,2.771)
 box(g,lime,5.731,2.914,1.268,.241,.859,2.595)
 box(g,lime,5.003,1.386,.47,1.12,2.772,.23)
 label(g,['PUTRI  ⌄'],5.017,2.247,.619,.89,.262,'#fff9ec','#34362d')
 box(g,0x32422a,5.028,1.027,.59,.763,2.026,.04)
 hip(g,0,3.873,-3.056,11.741,7.913,1.563,.34)
 const cap=group(g,1.88,0,-1.67)
 box(cap,0x5c9c3c,0,4.943,0,3.847,1.622,3.476)
 for(let j=0;j<4;j++){
 const f=group(cap,0,0,0,j*PI/2)
 box(f,glass,0,5.335,1.824,1.417,.799,.226)
 for(let x of [-.41,0,.41])box(f,teak,x,5.34,1.945,.049,.832,.054)
 }
 for(const [y,w,h] of [[5.81,5.24,.945],[7.189,3.048,1.105]]){
 box(cap,lime,0,y-.101,0,w+.02,.259,w+.02)
 hip(cap,0,y+.155,0,w,w,h,.08)
 }
 box(cap,teak,0,6.931,0,1.966,.79,1.97)
 const horn=group(cap,.5,6.699,1.39,.289)
 pole(horn,white,0,0,0,.369,.58,true).rotation.x=-PI/2
 pole(horn,0xbeb8a0,0,0,.292,.329,.034).rotation.x=PI/2
 blob(horn,0x433930,0,0,.321,.163,.163,.091)
 pole(cap,grey,0,8.892,0,.034,1.067)
 blob(cap,0xcdd3d0,0,8.688,0,.308,.249,.315)
 const annex=group(g,-7.4,-.058,0)
 box(annex,0x32998d,0,1.13,-2.569,3.68,4.985,5.137)
 box(annex,white,.5,1.42,.052,1.55,2.83,.164)
 for(let k=0;k<2;k++)box(annex,0xc3c4b4,.14+.721*k,1.28,.162,.673,2.422,.098)
 for(let k=0;k<12;k++)for(let j=0;j<4;j++)box(annex,white,-1.58+k*.12,1.78+j*.239,.09,.107,.108,.074).rotation.z=PI/4
 box(annex,white,0,3.433,.62,4.174,.165,3.347).rotation.x=.071
 box(annex,0x62c8ab,0,.057,1.877,3.715,1.086,.174)
 for(let i=-1;i<=1;i++)box(annex,0x54c6ac,i*1.737,.377,1.877,.273,2.221,.256)
 for(let j=0;j<2;j++){
 const f=group(annex,j*1.74-.87,.96,1.872)
 for(let i=-3;i<=3;i++)pole(f,0xf3c944,i*.21,0,0,.018,.82)
 for(let s of [-1,1])box(f,0xfaca42,0,s*.415,0,1.622,.044,.045)
 }
}

function houseAcross(root){
 // The smaller of the two gables shelters the entrance. The plot lies between
 // two streets: the veranda stops at the verge and the rear wall clears the lane.
 const h=group(root,187.38,-31.91,-116.09,-1.742)
 box(h,patina(0xe4e9e4,.75,.43,.38,2),0,.72,-2.87,7.65,4.77,5.75)
 for(const side of [-1,1]){
 const wall=group(h,side*3.825,0,-2.87,side*PI/2)
 box(wall,grey,0,.3,.02,5.75,.86,.05)
 for(const x of [-1.45,1.45]){
 box(wall,wood,x,1.72,.03,1.34,1.36,.1);box(wall,glass,x,1.72,.085,1.18,1.2,.04)
 for(const k of [-.29,0,.29])box(wall,white,x+k,1.72,.11,.04,1.2,.04)
 box(wall,white,x,1,.1,1.5,.09,.24)
 }
 }
 box(h,grey,0,-.714,1.303,7.74,1.431,2.711)
 box(h,wood,1.62,1.147,.03,2.07,2.294,.119)
 box(h,white,-1.804,1.537,1.214,3.984,3.074,2.457)
 box(h,glass,-1.838,1.516,2.447,1.64,1.021,.101)
 for(const [x,y,z,w,d] of [[0,3.11,2.83,4.249,9.25],[1.786,2.942,3.446,2.435,4.492]]){
 const p=new Patch()
 p.tri([x-w,y,z],[x+w,y,z],[x,y+w*.583,z],0xe9ede2);p.build(h)
 for(const s of [-1,1]){
 roofPlane(h,[x+s*w,y,z-d/2],d,w,-s,0,w*.583)
 box(h,0xc9d9d5,x+s*w/2,y+w*.289,z+.04,w*1.174,.147,.156).rotation.z=-s*.528
 box(h,glass,x+s*.24,y+.539,z+.048,.323,.323,.088).rotation.z=PI/4
 }
 }
 for(const i of [.056,3.57]){
 box(h,0xe5e7e1,i,1.491,2.88,.247,2.97,.247)
 box(h,grey,i,.435,2.88,.354,.871,.354)
 }
 scooter(h,1.16,.014,1.215,.58,glass)
}

export function neighborhood(root,collect){
 const row=new T.Group()
 prayerHall(row);houseAcross(row)
 const garage=group(row,198.23,-33.19,-130.95,-2.743)
 box(garage,0xd2d9da,0,1.119,-2.647,5.84,4.54,5.327)
 box(garage,0xa32c29,0,3.025,.141,6.053,.319,.301)
 box(garage,0x584f4b,0,3.608,-.014,5.827,.817,.186)
 for(const y of [3.235,4.063])box(garage,0xb54138,0,y,.069,5.922,.095,.125)
 for(let i=-3;i<=3;i++){
 box(garage,0x211f21,i*.717,1.265,.031,.711,2.926,.153)
 for(let j=0;j<4;j++)box(garage,0x383536,i*.717,.29+j*.649,.114,.626,.595,.032)
 }
 collect?.(row)
 root.add(row)
}
