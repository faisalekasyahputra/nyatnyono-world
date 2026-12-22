const goods=[
 ['Air mineral',3000,'600 ml','#348acc'],['Teh melati',4500,'350 ml','#c6742b'],
 ['Roti cokelat',6000,'1 bungkus','#a54a38'],['Biskuit kelapa',8000,'120 g','#238363'],
 ['Keripik singkong',9500,'100 g','#de9935'],['Susu UHT',6500,'200 ml','#516fb1']
]
const format=n=>'Rp'+n.toLocaleString('id-ID')
const key='nw-belanja-1'
function read(){
 try{
  const v=JSON.parse(localStorage.getItem(key))
  if(Number.isSafeInteger(v?.money)&&v.money>=0&&v.items?.length===goods.length&&v.items.every(n=>Number.isSafeInteger(n)&&n>=0))return v
 }catch{}
 return {money:100000,items:goods.map(()=>0)}
}
export function shopping(show,onSale){
 let wallet=read()
 open.balance=()=>wallet.money
 open.change=amount=>{
  if(!Number.isSafeInteger(amount)||wallet.money+amount<0)return false
  wallet.money+=amount
  try{localStorage.setItem(key,JSON.stringify(wallet))}catch{}
  return true
 }
 return open
 function open(shop=true){
  const box=show(shop?'SM Mart':'Tas bekal')
  const cart=goods.map(()=>0)
  box.innerHTML='<div class="funds"><span>Saldo permainan</span><strong></strong></div><p class="micro"></p><div class="merch"></div><div class="checkout" role="status"></div><button class="primary"></button>'
  const balance=box.querySelector('strong'),list=box.querySelector('.merch'),cta=box.querySelector('button'),note=box.querySelector('.checkout')
  box.querySelector('p').textContent=shop?'Sendangrejo · Harga simulasi. Pilih jumlah barang untuk dibawa.':'Gunakan bekal selama perjalanan. Beli lagi di SM Mart, Sendangrejo.'
  const total=()=>goods.reduce((n,v,i)=>n+v[1]*cart[i],0)
  let saved=true
  function save(){
   try{localStorage.setItem(key,JSON.stringify(wallet))}catch{saved=false}
  }
  function draw(){
   balance.textContent=format(wallet.money)
   list.replaceChildren()
   goods.forEach(([name,price,size,color],i)=>{
    if(!shop&&!wallet.items[i])return
    const row=document.createElement('div')
    row.style.setProperty('--pack',color)
    row.innerHTML='<i></i><span>'+name+'<small>'+size+' · '+(shop?format(price):wallet.items[i]+' tersisa')+'</small></span>'
    function button(text,action,disabled=false){
     const b=document.createElement('button')
     b.textContent=text;b.type='button';b.setAttribute('aria-label',text+' '+name)
     b.disabled=disabled;b.onclick=action;row.append(b)
    }
    if(shop){
     button('−',()=>{cart[i]--;draw()},cart[i]===0)
     const n=document.createElement('b');n.textContent=cart[i];row.append(n)
     button('+',()=>{cart[i]++;draw()},total()+price>wallet.money)
    }else button(i<2||i===5?'Minum':'Makan',()=>{
     wallet.items[i]--;save();draw();note.textContent=name+' digunakan.'+(saved?'':' Perubahan hanya untuk sesi ini.')
    })
    list.append(row)
   })
   if(!list.children.length)list.textContent='Tas masih kosong.'
   cta.hidden=!shop
   cta.disabled=!total()
   cta.textContent='Bayar · '+format(total())
   note.textContent=shop?cart.reduce((a,b)=>a+b,0)+' barang · Sisa saldo '+format(wallet.money-total()):''
  }
  cta.onclick=()=>{
   const due=total()
   if(due<=0||due>wallet.money)return
   wallet.money-=due
   wallet.items=wallet.items.map((v,i)=>v+cart[i]);save();onSale?.()
   box.querySelector('p').textContent='Pembelian berhasil'
   list.replaceChildren()
   cart.forEach((n,i)=>{
    if(!n)return
    const row=document.createElement('div')
    row.textContent=n+' × '+goods[i][0]+' · '+format(n*goods[i][1]);list.append(row)
   })
   balance.textContent=format(wallet.money)
   note.textContent=format(due)+' dibayar. Barang masuk ke tas.'+(saved?'':' Hanya tersimpan untuk sesi ini.')
   cta.textContent='Buka tas bekal';cta.onclick=()=>open(false)
  }
  draw()
 }
}
