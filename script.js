const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem('nz_'+k))??d}catch{return d}};
const save=()=>{try{for(const k in S)localStorage.setItem('nz_'+k,JSON.stringify(S[k]));return true}catch{toast('Could not save changes. Browser storage may be full.');return false}};
const backendConfig=window.NIMOZI_SUPABASE_CONFIG||{};
const supabaseClient=window.supabase?.createClient&&backendConfig.url&&backendConfig.anonKey?window.supabase.createClient(backendConfig.url,backendConfig.anonKey):null;
const palette={Black:'#242321',White:'#f5f2eb',Navy:'#25334c',Beige:'#c8b79c',Olive:'#656c48',Rose:'#bb7d7b',Red:'#b5443d',Blue:'#527aa3',Green:'#527b55',Yellow:'#e1bb4e',Purple:'#80579b',Pink:'#df9eae',Orange:'#d78345',Brown:'#795944',Grey:'#8b8b87',Cream:'#eee3c5',Teal:'#378985',Burgundy:'#712f42',Mint:'#a6c5a5',Lavender:'#b8a4d5',Gold:'#c69b42'};
const paletteShade={Black:'#121a16',White:'#c8c8bd',Navy:'#172338',Beige:'#9b896d',Olive:'#444d32',Rose:'#895958',Red:'#782c2b',Blue:'#315577',Green:'#2c5438',Yellow:'#9a7b27',Purple:'#543568',Pink:'#a75f72',Orange:'#92522c',Brown:'#49301f',Grey:'#50514f',Cream:'#aea17d',Teal:'#205755',Burgundy:'#461d2b',Mint:'#557c66',Lavender:'#716184',Gold:'#806021'};
const defaultColors=['Black','White','Navy','Beige','Rose','Olive'];
const artByName={'Linen shirt':'shirt','Cotton tee':'tee','Summer dress':'dress','Silk saree':'saree','Kids jacket':'jacket','Denim jeans':'trousers','Sneakers':'sneaker','Heels':'heels','Cotton kurta':'kurta','Ribbed cardigan':'cardigan','Tailored blazer':'blazer','Canvas tote':'tote','Kids co-ord set':'kidsset','Leather loafers':'loafers','Printed maxi dress':'maxi','Polo knit':'polo','Pleated skirt':'skirt','Ankle boots':'boots','Everyday tote':'tote','Crossbody bag':'tote','Mini handbag':'tote'};
const artByCategory={Women:'dress',Men:'shirt',Kids:'jacket',Shoes:'sneaker',Bags:'tote'};
const artShapes={
  shirt:`<path d="M112 116 158 89l22 24h18l22-24 47 27 31 68-40 20-20-35 8 153H132l8-153-20 35-40-20z" fill="@FABRIC" stroke="#304034" stroke-width="4" stroke-linejoin="round"/><path d="m158 89 31 24 31-24-15-20h-32z" fill="#f3f0e5" stroke="#304034" stroke-width="4"/><path d="M189 113v192m-1-164 18-21m-18 21-18-21" fill="none" stroke="#f3f0e5" stroke-width="3"/><g fill="#e9e2d4"><circle cx="189" cy="151" r="3"/><circle cx="189" cy="178" r="3"/><circle cx="189" cy="205" r="3"/><circle cx="189" cy="232" r="3"/></g>`,
  tee:`<path d="m124 108 37-20 28 24 28-24 38 20 34 57-39 22-18-28 7 145H140l7-145-18 28-39-22z" fill="@FABRIC" stroke="#304034" stroke-width="4" stroke-linejoin="round"/><path d="M161 88c2 18 11 28 28 28s27-10 28-28" fill="none" stroke="#e9e2d4" stroke-width="5"/>`,
  dress:`<path d="m151 81 38 17 38-17 30 31-25 43 52 156-95 34-95-34 51-156-25-43z" fill="@FABRIC" stroke="#304034" stroke-width="4" stroke-linejoin="round"/><path d="m151 81 38 17 38-17-14 40-24 18-24-18z" fill="#f0eadc" stroke="#304034" stroke-width="4"/><path d="M109 227c50 17 110 17 160 0" fill="none" stroke="@DETAIL" stroke-width="5" opacity=".8"/>`,
  saree:`<path d="M148 87h82l14 73 67 147-67 42-49-91-50 91-67-42 68-147z" fill="@FABRIC" stroke="#304034" stroke-width="4" stroke-linejoin="round"/><path d="m148 87 82 0 29 38-48 54-45-38-39 44-28-31z" fill="@DETAIL" stroke="#304034" stroke-width="3"/><path d="M109 277c44 21 91 29 140 18m-161 6c38 30 87 45 131 42" fill="none" stroke="#efe7d5" stroke-width="4" opacity=".8"/>`,
  jacket:`<path d="m133 99 42-21 14 25 14-25 42 21 35 59-33 25-18-29 12 147H119l12-147-18 29-33-25z" fill="@FABRIC" stroke="#304034" stroke-width="4" stroke-linejoin="round"/><path d="m175 78 14 25 14-25-14 55z" fill="#e9e2d4" stroke="#304034" stroke-width="3"/><path d="M189 133v171m-47-107h22m53 0h22" stroke="#e9e2d4" stroke-width="4"/><g fill="#e9e2d4"><circle cx="189" cy="165" r="3"/><circle cx="189" cy="193" r="3"/><circle cx="189" cy="221" r="3"/></g>`,
  trousers:`<path d="M126 81h126l-8 124 29 126-62 13-22-117-22 117-62-13 29-126z" fill="@FABRIC" stroke="#304034" stroke-width="4" stroke-linejoin="round"/><path d="M126 81h126v42H126zM189 123v105" fill="none" stroke="@DETAIL" stroke-width="5"/><path d="M151 99h24m52 0h-24" stroke="#e9e2d4" stroke-width="3"/>`,
  sneaker:`<path d="M86 236c28 4 57-10 77-41l28-47 37 25c7 36 29 62 68 75 20 7 34 20 38 38l4 24H82c-17 0-24-13-19-28z" fill="@FABRIC" stroke="#304034" stroke-width="5" stroke-linejoin="round"/><path d="M65 291h273c4 20-7 34-27 34H83c-18 0-24-14-18-34z" fill="#f3f0e5" stroke="#304034" stroke-width="4"/><path d="m171 207 55 18m-70-1 48 19m19-57 37 20" fill="none" stroke="#f3f0e5" stroke-width="6" stroke-linecap="round"/>`,
  heels:`<path d="M90 254c37-2 64-12 87-33l38-39 34 27c6 32 28 48 62 57 21 6 36 18 40 36H99c-17 0-23-12-9-24z" fill="@FABRIC" stroke="#304034" stroke-width="5"/><path d="M79 299h275c6 14-4 26-21 26H100c-17 0-25-10-21-26z" fill="#f3f0e5" stroke="#304034" stroke-width="4"/><path d="M272 248v71" stroke="#304034" stroke-width="8"/><path d="M195 225c20 17 42 25 65 26" fill="none" stroke="@DETAIL" stroke-width="5"/>`,
  kurta:`<path d="m148 79 41 18 41-18 32 31-22 48 36 153H102l36-153-22-48z" fill="@FABRIC" stroke="#304034" stroke-width="4" stroke-linejoin="round"/><path d="M172 89c1 26 6 41 17 50 11-9 16-24 17-50" fill="#f3f0e5" stroke="#304034" stroke-width="3"/><path d="M189 140v153m-48-90h25m47 0h25" stroke="@DETAIL" stroke-width="4"/>`,
  cardigan:`<path d="m132 92 44-18 13 25 13-25 44 18 33 51-28 21-20-25 9 170H138l9-170-20 25-28-21z" fill="@FABRIC" stroke="#304034" stroke-width="4" stroke-linejoin="round"/><path d="m176 74 13 25 13-25v235h-26z" fill="@DETAIL" stroke="#304034" stroke-width="3"/><g fill="#f3f0e5"><circle cx="189" cy="148" r="3"/><circle cx="189" cy="180" r="3"/><circle cx="189" cy="212" r="3"/></g>`,
  blazer:`<path d="m128 94 48-20 13 27 13-27 48 20 32 52-31 23-19-27 14 168H132l14-168-19 27-31-23z" fill="@FABRIC" stroke="#304034" stroke-width="4" stroke-linejoin="round"/><path d="m176 74 13 27 13-27-10 76 41-47 18 21-45 63v104h-34V187l-45-63 18-21 41 47z" fill="#f3f0e5" stroke="#304034" stroke-width="3"/><path d="M156 218h20m46 0h20" stroke="@DETAIL" stroke-width="4"/>`,
  tote:`<path d="M104 145h170l18 166H86z" fill="@FABRIC" stroke="#304034" stroke-width="5" stroke-linejoin="round"/><path d="M139 151v-43c0-36 19-56 50-56s50 20 50 56v43" fill="none" stroke="#304034" stroke-width="12"/><path d="M117 184h143m-131 94h118" stroke="@DETAIL" stroke-width="5"/><path d="M173 224h32" stroke="#f3f0e5" stroke-width="4"/>`,
  kidsset:`<path d="m124 94 35-20 30 22 30-22 35 20 26 47-31 18-17-22 6 109H140l6-109-17 22-31-18z" fill="@FABRIC" stroke="#304034" stroke-width="4"/><path d="M140 245h98l-8 63-28 4-13-43-13 43-28-4z" fill="@DETAIL" stroke="#304034" stroke-width="4" stroke-linejoin="round"/><path d="M169 76c2 15 9 23 20 23s18-8 20-23" fill="none" stroke="#f3f0e5" stroke-width="4"/>`,
  loafers:`<path d="M80 239c37 4 61-10 86-44l29-39 36 23c8 34 31 53 69 67 20 7 33 20 36 38H78c-18 0-24-13-19-28z" fill="@FABRIC" stroke="#304034" stroke-width="5"/><path d="M66 288h270c7 18-4 34-24 34H84c-17 0-23-14-18-34z" fill="#f3f0e5" stroke="#304034" stroke-width="4"/><path d="M166 226c22 9 46 12 70 8m-48-23 23 8" fill="none" stroke="@DETAIL" stroke-width="5" stroke-linecap="round"/>`,
  maxi:`<path d="m150 78 39 19 39-19 30 34-23 47 66 181-112 35-112-35 66-181-23-47z" fill="@FABRIC" stroke="#304034" stroke-width="4" stroke-linejoin="round"/><path d="m150 78 39 19 39-19-12 38-27 17-27-17z" fill="#f3f0e5" stroke="#304034" stroke-width="3"/><path d="M112 232c49 17 104 17 154 0m-176 61c64 24 133 25 198 0" fill="none" stroke="@DETAIL" stroke-width="5"/>`,
  polo:`<path d="m126 100 39-20 24 24 24-24 39 20 31 54-35 22-17-27 9 147H149l9-147-17 27-35-22z" fill="@FABRIC" stroke="#304034" stroke-width="4"/><path d="m165 80 24 24 24-24-7 41-17 20-17-20z" fill="#f3f0e5" stroke="#304034" stroke-width="3"/><path d="M189 141v50" stroke="@DETAIL" stroke-width="4"/>`,
  skirt:`<path d="M142 92h94l-9 60 58 154-96 35-96-35 58-154z" fill="@FABRIC" stroke="#304034" stroke-width="4" stroke-linejoin="round"/><path d="M142 92h94v43h-94z" fill="@DETAIL" stroke="#304034" stroke-width="3"/><path d="m132 177-24 112m57-115-9 128m61-128 9 128m38-125 24 112" stroke="#f3f0e5" stroke-width="3" opacity=".8"/>`,
  boots:`<path d="M135 82h91v156l49 35c25 18 43 29 48 54H94c-16 0-22-11-17-25l58-65z" fill="@FABRIC" stroke="#304034" stroke-width="5" stroke-linejoin="round"/><path d="M94 295h230c8 16-4 31-24 31H94c-16 0-22-13-17-26z" fill="#f3f0e5" stroke="#304034" stroke-width="4"/><path d="M153 105v112m43-112v112" stroke="@DETAIL" stroke-width="4"/><path d="M143 137h17m26 0h17m-60 31h17m26 0h17" stroke="#f3f0e5" stroke-width="3"/>`
};
const artCache=new Map();
function originalProductArt(product,colorName){
  const style=product.art||artByName[product.n]||artByCategory[product.c]||'shirt';
  const selected=product.colors?.find(item=>item.name===colorName)||product.colors?.[0];
  const raw=selected?.hex||palette[colorName]||palette.Beige;
  const fabric=/^#[0-9a-f]{6}$/i.test(raw)?raw:palette.Beige;
  const detail=paletteShade[colorName]||'#4b5948';
  const key=`${style}:${fabric}`;
  if(artCache.has(key))return artCache.get(key);
  const index=Math.max(0,(Number.parseInt(String(product.id),10)||0))%4;
  const backgrounds=[['#eef2e8','#d3dfd0'],['#f1e9df','#d9c8b6'],['#e7eceb','#c9d8d1'],['#f1ebdf','#ded9c8']][index];
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 480"><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="${backgrounds[0]}"/><stop offset="1" stop-color="${backgrounds[1]}"/></linearGradient><filter id="shadow" x="-30%" y="-25%" width="160%" height="165%"><feGaussianBlur in="SourceAlpha" stdDeviation="10"/><feOffset dy="9"/><feComponentTransfer><feFuncA type="linear" slope=".18"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><rect width="360" height="480" fill="url(#bg)"/><circle cx="286" cy="104" r="72" fill="#fff" opacity=".26"/><path d="M34 370c43-34 77-42 108-22m90 28c40-35 63-44 97-38" fill="none" stroke="#9eae99" stroke-width="2" opacity=".36"/><ellipse cx="190" cy="354" rx="112" ry="15" fill="#354839" opacity=".12"/><g filter="url(#shadow)">${(artShapes[style]||artShapes.shirt).replaceAll('@FABRIC',fabric).replaceAll('@DETAIL',detail)}</g><text x="22" y="452" fill="#536751" font-family="Arial,sans-serif" font-size="9" letter-spacing="3">NIMOZI  /  CONSIDERED STYLE</text></svg>`;
  const image=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  artCache.set(key,image);
  return image;
}
const productImage=(product,color)=>product?.artImage?originalProductArt(product,color):product?.img||originalProductArt(product,color);
window.nimoziProductImage=productImage;
const photoByName={'Linen shirt':'images/editorial-beige.jpg','Cotton tee':'images/editorial-men-hoodie.jpg','Summer dress':'images/hero-mobile.jpg','Silk saree':'images/editorial-beige.jpg','Kids jacket':'images/editorial-store.jpg','Denim jeans':'images/editorial-men-denim.jpg','Sneakers':'images/editorial-accessories.jpg','Heels':'images/editorial-heels.jpg','Cotton kurta':'images/editorial-beige.jpg','Ribbed cardigan':'images/editorial-pink.jpg','Tailored blazer':'images/editorial-men-denim.jpg','Canvas tote':'images/editorial-shopping.jpg','Kids co-ord set':'images/editorial-store.jpg','Leather loafers':'images/editorial-men-denim.jpg','Printed maxi dress':'images/hero-mobile.jpg','Polo knit':'images/editorial-men-hoodie.jpg','Pleated skirt':'images/hero-desktop.jpg','Ankle boots':'images/editorial-accessories.jpg','Everyday tote':'images/editorial-shopping.jpg','Crossbody bag':'images/editorial-accessories.jpg','Mini handbag':'images/editorial-accessories.jpg'};
const P=(id,n,c,p,e,nw,stock=10,colors=defaultColors,art='')=>{const product={id,n,c,p,e,nw,art:art||artByName[n]||artByCategory[c]||'shirt',colors:colors.map(name=>({name,hex:palette[name]||'#88847d',stock})),artImage:!photoByName[n]};product.img=photoByName[n]||originalProductArt(product,product.colors[0]?.name);return product};
const normalizeProduct=p=>{const product={...p,art:p.art||artByName[p.n]||artByCategory[p.c]||'shirt',colors:Array.isArray(p.colors)&&p.colors.length?p.colors.map(v=>({name:String(v.name||'Black'),hex:palette[v.name]||v.hex||'#88847d',stock:Math.max(0,Number(v.stock)||0)})):[{name:'Black',hex:palette.Black,stock:Number.isFinite(Number(p.stock))?Math.max(0,Number(p.stock)):10}]};product.artImage=p.artImage===true||!p.img;product.img=product.img||originalProductArt(product,product.colors[0]?.name);return product};
const seedProducts=[
  P(1,'Linen shirt','Men',1299,'👔',1,12,['White','Beige','Olive','Black','Navy','Blue','Grey']),
  P(2,'Cotton tee','Men',499,'👕',0,18,['Black','White','Rose','Navy','Red','Green','Grey','Yellow']),
  P(3,'Summer dress','Women',1799,'👗',1,9,['Rose','Beige','Navy','Black','Red','Blue','Purple','Green','Pink','Cream']),
  P(4,'Silk saree','Women',2999,'🥻',0,7,['Navy','Rose','Olive','Red','Purple','Blue','Green','Gold','Teal']),
  P(5,'Kids jacket','Kids',999,'🧥',1,11,['Navy','Beige','Rose','Red','Blue','Green','Yellow','Purple']),
  P(6,'Denim jeans','Men',1499,'👖',0,14,['Navy','Black','Blue','Grey','White']),
  P(7,'Sneakers','Shoes',2199,'👟',0,8,['White','Black','Rose','Navy','Blue','Red','Green','Grey']),
  P(8,'Heels','Shoes',1899,'👠',1,6,['Black','Rose','Beige','Red','Blue','Navy','Brown','Cream']),
  P(9,'Cotton kurta','Women',1399,'👘',1,12,['Olive','Beige','Navy','White','Rose','Green','Blue','Yellow']),
  P(10,'Ribbed cardigan','Women',1799,'🧶',0,8,['Rose','Beige','Olive','Black','Navy','Pink','Cream','Lavender']),
  P(11,'Tailored blazer','Men',2899,'🧥',1,6,['Navy','Black','Beige','Grey','Blue','Brown','Burgundy']),
  P(12,'Canvas tote','Women',799,'👜',0,15,['Beige','Olive','Black','White','Brown','Red','Blue']),
  P(13,'Kids co-ord set','Kids',1199,'🧒',1,10,['Rose','Navy','Beige','Red','Blue','Green','Yellow','Mint']),
  P(14,'Leather loafers','Shoes',2499,'👞',0,5,['Black','Beige','Brown','Navy','Burgundy']),
  P(15,'Printed maxi dress','Women',2099,'👗',1,7,['Rose','Olive','Navy','Red','Blue','Green','Purple','Pink','Mint']),
  P(16,'Polo knit','Men',1199,'👕',0,13,['Olive','Navy','White','Black','Blue','Red','Grey','Teal']),
  P(17,'Pleated skirt','Women',1499,'🩱',0,8,['Navy','Rose','Beige','Black','Red','Blue','Purple','Yellow']),
  P(18,'Ankle boots','Shoes',3199,'🥾',1,4,['Black','Beige','Brown','Navy','Grey','Burgundy']),
  P(19,'Everyday tote','Bags',899,'👜',1,12,['Beige','Black','Olive','Brown']),
  P(20,'Crossbody bag','Bags',1299,'👜',0,9,['Black','Beige','Brown','Burgundy']),
  P(21,'Mini handbag','Bags',1699,'👝',1,7,['Black','Rose','Beige','Blue'])
];
function loadProducts(){
  const stored=load('products',null);
  if(!Array.isArray(stored))return seedProducts.map(normalizeProduct);
  const products=stored.map(normalizeProduct);
  if(!load('catalog-v5',false)){
    const seedsById=new Map(seedProducts.map(product=>[String(product.id),product]));
    for(const product of products){
      const seed=seedsById.get(String(product.id));
      if(seed&&seed.img!==product.img&&product.artImage){
        product.img=seed.img;
        product.artImage=seed.artImage;
      }
      if(seed){
        const existingColors=new Set(product.colors.map(color=>color.name));
        for(const color of seed.colors){
          if(!existingColors.has(color.name))product.colors.push({...color});
        }
      }
    }
    if(products.some(product=>Number(product.id)>=1&&Number(product.id)<=8)){
      for(const seed of seedProducts){
        if(!products.some(product=>String(product.id)===String(seed.id)))products.push(seed);
      }
    }
    try{
      localStorage.setItem('nz_products',JSON.stringify(products));
      localStorage.setItem('nz_catalog-v4','true');
      localStorage.setItem('nz_catalog-v5','true');
    }catch{setTimeout(()=>toast('New styles could not be saved in this browser. Check available storage.'),0)}
  }
  return products;
}
let language=load('language','en');if(!LANGUAGES.some(item=>item.code===language))language='en';
const S={products:loadProducts(),cart:load('cart',[]),orders:[],sellerOrderLines:[],user:null,banners:load('banners',[]),storefrontProducts:[],store:null,brand:null,brands:load('brands',[]),supplierContacts:[],vendorProfiles:[],customerProfiles:[],customerPointAwards:[],purchaseLeaderboard:[]};
let cat='All',q='',sl=0,minPrice='',maxPrice='',sort='featured',inStockOnly=false,picked={},currentView='home',currentProductId=null,authMode='login';
const STEPS=['placed','packed','shipped','delivered'],rs=n=>money(n);
function toast(t){const e=$('#toast');e.textContent=t;e.className='s';clearTimeout(e.t);e.t=setTimeout(()=>e.className='',2400)}
function head(){const count=S.cart.reduce((a,i)=>a+i.q,0),picker=$('#language-picker'),portal=$('#portalb');$('#ordersb').textContent=tr('orders');$('#cartb').innerHTML=`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg><span>${tr('bag')}</span><span class="bag-count">${count}</span>`;$('#cartb').setAttribute('aria-label',`${tr('bag')}, ${count} ${tr('itemsSold')}`);$('#acc').textContent=S.user?S.user.n:tr('login');portal.hidden=!S.user||!['admin','supplier','dropshipper'].includes(S.user.role);portal.textContent=S.user?.role==='admin'?'Admin dashboard':S.user?.role==='supplier'?'Supplier portal':'My storefront';portal.onclick=()=>go(S.user?.role==='admin'?'admin':S.user?.role==='supplier'?'supplier':'dropshipper');picker.setAttribute('aria-label',tr('language'));picker.innerHTML=LANGUAGES.map(item=>`<option value="${item.code}">${item.name} · ${item.code}</option>`).join('');picker.value=language}
const productEmoji={Men:'👔',Women:'👗',Kids:'🧥',Shoes:'👟',Bags:'👜'};
const fromDatabaseProduct=row=>{const product={id:row.id,n:row.name,c:row.category,p:Number(row.price),basePrice:Number(row.price),e:productEmoji[row.category]||'🛍️',img:row.image_url||'',art:artByName[row.name]||artByCategory[row.category]||'shirt',nw:row.is_new?1:0,active:row.active,approval_status:row.approval_status,supplier_id:row.supplier_id,dropshipper_id:row.dropshipper_id,colors:(row.product_variants||[]).map(v=>({id:v.id,name:v.color,hex:v.hex||palette[v.color]||'#88847d',stock:Number(v.stock)||0}))};product.artImage=!product.img;product.img=product.img||originalProductArt(product,product.colors[0]?.name);return product};
const fromDatabaseOrder=row=>({id:row.id,t:Number(row.total),pay:row.payment_method,ad:row.shipping_address,name:row.user_id,customerName:'',s:Math.max(0,STEPS.indexOf(row.status)),status:row.status,created_at:row.created_at,dropshipper_id:row.dropshipper_id,lines:(row.order_items||[]).map(line=>({id:line.product_id,name:line.product_name,color:line.color,q:Number(line.quantity),p:Number(line.unit_price),status:line.status,s:Math.max(0,STEPS.indexOf(line.status||row.status))}))});
async function loadRemoteData(){
  if(!supabaseClient)return;
  const {data:{user},error:userError}=await supabaseClient.auth.getUser();
  if(userError)throw userError;
  S.user=null;S.store=null;S.brand=null;S.storefrontProducts=[];S.orders=[];S.sellerOrderLines=[];S.supplierContacts=[];S.vendorProfiles=[];
  if(user){
    const {data:profile,error:profileError}=await supabaseClient.from('profiles').select('id,role,display_name,business_name,phone_number').eq('id',user.id).single();
    if(profileError)throw profileError;
    S.user={id:user.id,n:profile.display_name||user.email,e:user.email,role:profile.role,businessName:profile.business_name,phone:profile.phone_number||''};
    if(profile.role==='dropshipper'){
      const {data:store,error:storeError}=await supabaseClient.from('dropshipper_stores').select('dropshipper_id,slug,display_name,active').eq('dropshipper_id',user.id).single();
      if(storeError)throw storeError;
      S.store=store;
      const {data:items,error:itemsError}=await supabaseClient.from('storefront_products').select('product_id,retail_price,active,products(*,product_variants(*))').eq('dropshipper_id',user.id).eq('active',true);
      if(itemsError)throw itemsError;
      S.storefrontProducts=items;
    }
    if(profile.role!=='supplier'){
      const {data:orders,error:ordersError}=await supabaseClient.from('orders').select('id,user_id,total,shipping_address,payment_method,status,created_at,dropshipper_id,order_items(product_id,product_name,color,unit_price,quantity,status)').order('created_at',{ascending:false});
      if(ordersError)throw ordersError;
      S.orders=orders.map(fromDatabaseOrder);
    }
  }
  const storeSlug=new URLSearchParams(location.search).get('store');
  if(storeSlug){
    const {data:store,error:storeError}=await supabaseClient.from('dropshipper_stores').select('dropshipper_id,slug,display_name,active').eq('slug',storeSlug).eq('active',true).maybeSingle();
    if(storeError)throw storeError;
    S.store=store;
    if(store){
      const {data:items,error:itemsError}=await supabaseClient.from('storefront_products').select('product_id,retail_price,active,products(*,product_variants(*))').eq('dropshipper_id',store.dropshipper_id).eq('active',true);
      if(itemsError)throw itemsError;
      S.storefrontProducts=items;
      S.products=items.map(item=>({...fromDatabaseProduct(item.products),p:Number(item.retail_price),basePrice:Number(item.products.price)}));
    }else{
      S.products=[];
    }
  }else{
    const {data:products,error:productsError}=await supabaseClient.from('products').select('*,product_variants(*)').is('dropshipper_id',null).order('created_at',{ascending:false});
    if(productsError)throw productsError;
    S.products=products.map(fromDatabaseProduct);
  }
  const {data:banners,error:bannersError}=await supabaseClient.from('store_banners').select('slot,image_url,mobile_image_url,alt_text').order('slot');
  if(bannersError)throw bannersError;
  S.banners=banners;
  const [contactsResult,leaderboardResult,brandsResult]=await Promise.all([
    supabaseClient.rpc('get_public_supplier_contacts'),
    supabaseClient.rpc('get_public_purchase_leaderboard'),
    supabaseClient.from('brands').select('supplier_id,display_name,slug,description,logo_url,cover_image_url,featured_product_ids,active').eq('active',true).order('display_name')
  ]);
  if(contactsResult.error)throw contactsResult.error;
  if(leaderboardResult.error)throw leaderboardResult.error;
  if(brandsResult.error)throw brandsResult.error;
  S.supplierContacts=contactsResult.data||[];
  S.purchaseLeaderboard=leaderboardResult.data||[];
  S.brands=brandsResult.data||[];
  const routeBrandSlug=new URLSearchParams(location.search).get('slug')||location.pathname.match(/^\/brand\/([^/]+)\/?$/)?.[1];
  if(routeBrandSlug){
    const slug=decodeURIComponent(routeBrandSlug);
    const {data:brand,error:brandError}=await supabaseClient.from('brands').select('supplier_id,display_name,slug,description,logo_url,cover_image_url,featured_product_ids,active').eq('slug',slug).eq('active',true).maybeSingle();
    if(brandError)throw brandError;
    S.brand=brand;
    if(brand){
      const {data:products,error:brandProductsError}=await supabaseClient.from('products').select('*,product_variants(*)').eq('supplier_id',brand.supplier_id).eq('active',true).eq('approval_status','approved').order('created_at',{ascending:false});
      if(brandProductsError)throw brandProductsError;
      S.products=products.map(fromDatabaseProduct);
    }else S.products=[];
  }
  head();
}
async function refreshRemoteView(){
  try{await loadRemoteData();go(currentView)}catch(error){toast(`Could not load store data: ${error.message}`)}
}
function initializeSupabase(){
  if(!supabaseClient)return;
  supabaseClient.auth.getSession().then(async({data,error})=>{
    if(error){toast(`Could not restore sign-in: ${error.message}`);return}
    if(data.session)await refreshRemoteView();
  });
  supabaseClient.auth.onAuthStateChange((event,session)=>{
    if(event==='SIGNED_IN'||event==='SIGNED_OUT'||event==='USER_UPDATED'){
      setTimeout(()=>{if(session)refreshRemoteView();else{S.user=null;S.orders=[];head();go('home')}},0);
    }
  });
}
const variant=(p,color)=>p?.colors.find(v=>v.name===color)||p?.colors[0];
const items=()=>S.cart.map(i=>{const p=S.products.find(x=>x.id===i.id),v=variant(p,i.color);return p&&v?{...p,img:productImage(p,v.name),color:v.name,colorHex:v.hex,stock:v.stock,q:i.q}:null}).filter(Boolean);
const total=()=>items().reduce((a,i)=>a+i.p*i.q,0);
function shop(){document.querySelector('#catalog').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'})}
function applyTranslations(root=$('#m')){
  const reverse=Object.fromEntries(Object.entries(COPY.en).map(([key,value])=>[value,key]));
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){const node=walker.currentNode,raw=node.nodeValue,trimmed=raw.trim(),key=reverse[trimmed];if(key&&COPY[language]?.[key])node.nodeValue=raw.replace(trimmed,tr(key))}
  root.querySelectorAll('[placeholder],[aria-label],[title]').forEach(el=>{for(const attr of ['placeholder','aria-label','title']){const value=el.getAttribute(attr),key=reverse[value];if(key&&COPY[language]?.[key])el.setAttribute(attr,tr(key))}});
}
const revealSelector='.catalog-heading,.shop-tools,.item,.category-tile,.collection-hero,.product-page,.account-view,.cart-view,.cart-item,.checkout-card,.order-card,.admin-heading,.stat-card,.analytics-grid>.panel,.admin-view>.panel';
const revealObserver=matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window)?null:new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){entry.target.classList.add('is-visible');revealObserver.unobserve(entry.target)}}},{threshold:.12,rootMargin:'0px 0px -48px 0px'});
function observeScrollReveal(root){
  if(!root)return;
  root.querySelectorAll(revealSelector).forEach((element,index)=>{
    if(element.dataset.revealReady)return;
    element.dataset.revealReady='true';
    element.style.setProperty('--reveal-delay',`${Math.min(index*45,225)}ms`);
    element.classList.add('scroll-reveal');
    if(revealObserver)revealObserver.observe(element);else element.classList.add('is-visible');
  });
}
function grid(){
  const l=S.products.filter(p=>p.active!==false&&(!p.approval_status||p.approval_status==='approved')&&(cat==='All'||(cat==='New'?p.nw:p.c===cat))&&p.n.toLowerCase().includes(q.toLowerCase())&&(!minPrice||p.p>=Number(minPrice))&&(!maxPrice||p.p<=Number(maxPrice))&&(!inStockOnly||p.colors.some(v=>v.stock>0)));
  if(sort==='price-low')l.sort((a,b)=>a.p-b.p);if(sort==='price-high')l.sort((a,b)=>b.p-a.p);if(sort==='name')l.sort((a,b)=>a.n.localeCompare(b.n));
  $('#g').innerHTML=l.map((p,index)=>{const color=picked[p.id]||p.colors[0].name,v=variant(p,color),id=esc(p.id),brand=S.brands.find(item=>item.supplier_id===p.supplier_id);return `<article class="item" style="--item-index:${index}"><button class="product-photo" onclick="selectProduct('${id}')" aria-label="${esc(p.n)}"><div class="pic"><span>${esc(p.e)}</span><img src="${esc(productImage(p,color))}" alt="${esc(p.n)}"></div></button>${p.nw?`<span class="product-badge">${tr('newArrival')}</span>`:''}<b>${esc(p.n)}</b>${brand?`<a class="brand-link" href="/brand/${encodeURIComponent(brand.slug)}">${esc(brand.display_name)}</a>`:''}<div class="product-category">${p.c==='Bags'?'Bags':tr(p.c.toLowerCase())}</div><div class="product-price">${rs(p.p)}</div><label class="color-pick">${tr('color')}<select aria-label="${tr('color')} · ${esc(p.n)}" onchange="pickColor('${id}',this.value)">${p.colors.map(x=>`<option value="${esc(x.name)}" ${x.name===color?'selected':''}>${esc(x.name)}${x.stock===0?' · '+tr('outStock'):''}</option>`).join('')}</select><i style="--swatch:${esc(v.hex)}"></label><div class="stock-note">${v.stock>0?(v.stock<=4?tr('onlyLeft',{count:v.stock}):tr('inStock')):tr('outStock')}</div><button class="add-button" onclick="add('${id}',this)" ${v.stock<1?'disabled':''}>${tr('addBag')}</button></article>`}).join('')||`<p class="empty-result">${tr('noResults')}</p>`;
  $('#result-count').textContent=`${l.length} ${l.length===1?tr('piece'):tr('pieces')}`;applyTranslations($('#g'));observeScrollReveal($('#g'));
}
function pickColor(id,color){picked[id]=color;grid()}
function add(id,b){
  const p=S.products.find(x=>x.id===id),color=picked[id]||p?.colors[0].name,v=variant(p,color);if(!p||!v)return;
  const i=S.cart.find(x=>x.id===id&&x.color===color);if(v.stock<1||i?.q>=v.stock)return toast(tr('noMoreStock'));
  const oldCart=S.cart.map(x=>({...x}));i?i.q++:S.cart.push({id,q:1,color});if(!save()){S.cart=oldCart;return}head();toast(`${p.n} · ${color} · ${tr('addedToBag')}`);
  if(b&&!matchMedia('(prefers-reduced-motion:reduce)').matches){const a=b.getBoundingClientRect(),z=$('#cartb').getBoundingClientRect(),d=document.createElement('div');d.className='bag-flight';d.style.left=`${a.x+a.width/2}px`;d.style.top=`${a.y}px`;document.body.append(d);d.animate([{opacity:1,transform:'translate(0,0) scale(1)'},{opacity:0,transform:`translate(${z.x-a.x}px,${z.y-a.y}px) scale(.25)`}],{duration:560,easing:'ease-in'}).onfinish=()=>d.remove()}
}
function selectProduct(id){if(!S.products.some(product=>String(product.id)===String(id)))return;currentProductId=id;go('product')}
function detailColor(id,color){picked[id]=color;if(currentView==='product')go('product')}
function closeProduct(){$('#product-dialog').close()}
function qty(id,color,n){const i=S.cart.find(x=>x.id===id&&x.color===color),p=S.products.find(x=>x.id===id),v=variant(p,color);if(!i)return;if(n>0&&i.q>=v.stock)return toast(tr('noMoreStock'));i.q+=n;S.cart=S.cart.filter(x=>x.q>0);if(save())go('cart')}
function catalogMarkup(title,category='All'){
  cat=category;
  return `<section id="catalog" class="catalog"><div class="catalog-heading"><div><span class="eyebrow">CURATED FOR YOU</span><h2>${title}</h2></div><span id="result-count"></span></div>
<div class="shop-tools"><label class="search-box"><span aria-hidden="true">⌕</span><input id="search-input" placeholder="Search styles, categories..." aria-label="Search products" value="${esc(q)}" oninput="q=this.value;grid()"></label><label>Category<select aria-label="Filter by category" onchange="cat=this.value;grid()">${['All','New','Men','Women','Kids','Shoes'].map(c=>`<option ${c===cat?'selected':''}>${c}</option>`).join('')}</select></label><label>Min price<input type="number" min="0" placeholder="₹ min" aria-label="Minimum price" value="${esc(minPrice)}" oninput="minPrice=this.value;grid()"></label><label>Max price<input type="number" min="0" placeholder="₹ max" aria-label="Maximum price" value="${esc(maxPrice)}" oninput="maxPrice=this.value;grid()"></label><label>Sort by<select aria-label="Sort products" onchange="sort=this.value;grid()"><option value="featured">Featured</option><option value="price-low" ${sort==='price-low'?'selected':''}>Price: low to high</option><option value="price-high" ${sort==='price-high'?'selected':''}>Price: high to low</option><option value="name" ${sort==='name'?'selected':''}>Name</option></select></label><label class="check-filter"><input type="checkbox" ${inStockOnly?'checked':''} onchange="inStockOnly=this.checked;grid()"> In stock</label><button class="g reset-filter" onclick="resetFilters()">Reset</button></div><div class="grid" id="g"></div></section>`;
}
function categoryCard(category,product){
  return `<button class="category-tile" onclick="go('${category.toLowerCase()}')"><img src="${esc(productImage(product,product.colors[0].name))}" alt="" loading="lazy"><span>${category}</span></button>`;
}
function collectionPage(category,title,tagline){
  const links=[['Shop all','shop'],['New in','new'],['Women','women'],['Men','men'],['Kids','kids'],['Shoes','shoes']];
  return `<section class="collection-hero"><div><span class="eyebrow">NIMOZI · THE COLLECTION</span><h1>${title}</h1><p>${tagline}</p><div class="collection-links">${links.map(([label,view])=>`<button class="${view===currentView?'':'g'}" onclick="go('${view}')">${label}</button>`).join('')}</div></div></section>${catalogMarkup(`Shop ${title.toLowerCase()}`,category)}<footer><span class="footer-logo">NIMOZI</span><span>Considered style for everyday living.</span><button class="g" onclick="go('home')">Back home</button></footer>`;
}
const views={
home(){return `<div class="hero"><div class="track" id="t">${[['New season, new you','Thoughtful pieces. Timeless style.'],['The occasion edit','Find the look that feels like you.'],['Made for every day','Discover your new wardrobe favourites.']].map((s,i)=>`<section class="slide"><img src="images/hero${i+1}.jpg" alt="" onerror="this.remove()"><span class="eyebrow">NIMOZI · THE NEW COLLECTION</span><h1>${s[0]}</h1><p>${s[1]}</p><button class="shop-now" onclick="shop()">Shop now <span aria-hidden="true">→</span></button></section>`).join('')}</div><div class="hero-dots" aria-hidden="true"><i></i><i></i><i></i></div></div>
<section id="catalog" class="catalog"><div class="catalog-heading"><div><span class="eyebrow">CURATED FOR YOU</span><h2>Shop the collection</h2></div><span id="result-count"></span></div>
<div class="shop-tools"><label class="search-box"><span aria-hidden="true">⌕</span><input id="search-input" placeholder="Search styles, categories..." aria-label="Search products" value="${esc(q)}" oninput="q=this.value;grid()"></label><label>Category<select aria-label="Filter by category" onchange="cat=this.value;grid()">${['All','New','Men','Women','Kids','Shoes'].map(c=>`<option ${c===cat?'selected':''}>${c}</option>`).join('')}</select></label><label>Min price<input type="number" min="0" placeholder="₹ min" aria-label="Minimum price" value="${esc(minPrice)}" oninput="minPrice=this.value;grid()"></label><label>Max price<input type="number" min="0" placeholder="₹ max" aria-label="Maximum price" value="${esc(maxPrice)}" oninput="maxPrice=this.value;grid()"></label><label>Sort by<select aria-label="Sort products" onchange="sort=this.value;grid()"><option value="featured">Featured</option><option value="price-low" ${sort==='price-low'?'selected':''}>Price: low to high</option><option value="price-high" ${sort==='price-high'?'selected':''}>Price: high to low</option><option value="name" ${sort==='name'?'selected':''}>Name</option></select></label><label class="check-filter"><input type="checkbox" ${inStockOnly?'checked':''} onchange="inStockOnly=this.checked;grid()"> In stock</label><button class="g reset-filter" onclick="resetFilters()">Reset</button></div>
<div class="grid" id="g"></div></section><footer><span class="footer-logo">NIMOZI</span><span>Considered style for everyday living.</span><button class="g" onclick="go('admin')">Store management</button></footer>`},
login(){return S.user?`<section class="account-view"><span class="eyebrow">YOUR ACCOUNT</span><h2>Hello, ${esc(S.user.n)}</h2><p>Welcome back to Nimozi.</p><button onclick="S.user=null;save();go('home')">Log out</button></section>`:`<section class="account-view"><span class="eyebrow">WELCOME TO NIMOZI</span><h2>Log in</h2><p>Demo login. No password needed.</p><div class="form"><input id="n" placeholder="Your name" autocomplete="name"><input id="e" type="email" placeholder="Email" autocomplete="email"><button onclick="login()">Continue</button></div></section>`},
cart(){const current=items();if(!current.length)return '<section class="account-view"><span class="eyebrow">YOUR SELECTION</span><h2>Your bag is waiting</h2><p>Explore the collection and find something you love.</p><button onclick="go(\'home\');setTimeout(shop,40)">Shop now</button></section>';
return `<section class="cart-view"><span class="eyebrow">YOUR SELECTION</span><h2>Your shopping bag</h2><div class="cart-layout"><div>${current.map(i=>`<article class="cart-item"><div class="cart-thumb"><span>${esc(i.e)}</span><img src="${esc(i.img||'images/'+i.id+'.jpg')}" alt="" onerror="this.remove()"></div><div class="cart-item-info"><b>${esc(i.n)}</b><span>${esc(i.c)} · ${esc(i.color)}</span><span>${rs(i.p)} each</span><div class="quantity"><button class="g" aria-label="Remove one ${esc(i.n)}" onclick="qty(${i.id},'${esc(i.color)}',-1)">−</button><span>${i.q}</span><button class="g" aria-label="Add one ${esc(i.n)}" onclick="qty(${i.id},'${esc(i.color)}',1)">+</button><button class="remove-item" onclick="qty(${i.id},'${esc(i.color)}',-${i.q})">Remove</button></div></div><strong>${rs(i.p*i.q)}</strong></article>`).join('')}</div><aside class="checkout-card"><h3>Order summary</h3><div class="summary-row"><span>Subtotal</span><b>${rs(total())}</b></div><div class="summary-row"><span>Shipping</span><span>Calculated at checkout</span></div><div class="summary-row summary-total"><span>Total</span><b>${rs(total())}</b></div><div class="form"><input id="ad" placeholder="Delivery address" autocomplete="street-address"><select id="pay" aria-label="Payment"><option>Cash on delivery</option><option>Online payment (demo)</option></select><button onclick="order()">Continue to checkout</button></div><small>Demo checkout only. No payment is processed.</small></aside></div></section>`},
orders(){return `<section class="account-view"><span class="eyebrow">YOUR ACCOUNT</span><h2>Order history</h2>${S.orders.map(o=>`<article class="order-card"><div class="row"><b>Order #${o.id}</b><span>${rs(o.t)} · ${esc(o.pay)}</span></div>${o.lines?.length?o.lines.map(i=>`<div class="order-line-tracking"><p>${esc(i.name)} · ${esc(i.color)} × ${i.q}</p><div class="steps">${STEPS.map((step,index)=>`<span class="${index<=(i.s??o.s??0)?'d':''}">${tr(step)}</span>`).join('')}</div></div>`).join(''):`<div class="steps">${STEPS.map((step,index)=>`<span class="${index<=(o.s||0)?'d':''}">${tr(step)}</span>`).join('')}</div>`}</article>`).join('')||`<p>${tr('noOrders')}</p>`}</section>`},
admin(){const revenue=S.orders.reduce((a,o)=>a+o.t,0),units=S.orders.reduce((a,o)=>a+(o.lines||[]).reduce((n,i)=>n+i.q,0),0),stock=S.products.reduce((a,p)=>a+p.colors.reduce((n,v)=>n+v.stock,0),0),low=S.products.flatMap(p=>p.colors.filter(v=>v.stock>0&&v.stock<=4).map(v=>`${p.n} · ${v.name}`)),catTotals=['Men','Women','Kids','Shoes'].map(c=>({name:c,value:S.orders.reduce((sum,o)=>sum+(o.lines||[]).filter(i=>i.category===c).reduce((n,i)=>n+i.p*i.q,0),0)})),maxCat=Math.max(1,...catTotals.map(c=>c.value)),best=S.orders.flatMap(o=>o.lines||[]).reduce((acc,i)=>(acc[i.name]=(acc[i.name]||0)+i.q,acc),{}),bestEntry=Object.entries(best).sort((a,b)=>b[1]-a[1])[0];
return `<section class="admin-view"><span class="eyebrow">STORE MANAGEMENT</span><div class="admin-heading"><div><h2>Dashboard</h2><p>Sales, inventory and catalogue overview</p></div><button class="g" onclick="go('home')">View storefront ↗</button></div><div class="stat-grid"><article class="stat-card"><span>Gross sales</span><strong>${rs(revenue)}</strong><small>All recorded demo orders</small></article><article class="stat-card"><span>Orders</span><strong>${S.orders.length}</strong><small>${units} items sold</small></article><article class="stat-card"><span>Products</span><strong>${S.products.length}</strong><small>Across ${new Set(S.products.map(p=>p.c)).size} categories</small></article><article class="stat-card ${stock<10?'stat-alert':''}"><span>Units in stock</span><strong>${stock}</strong><small>${low.length} low-stock variants</small></article></div>
<div class="analytics-grid"><section class="panel"><div class="panel-heading"><div><span class="eyebrow">SALES MIX</span><h3>Revenue by category</h3></div><span class="chart-caption">All-time</span></div><div class="bar-chart">${catTotals.map(c=>`<div class="bar-row"><span>${c.name}</span><div class="bar-track"><i style="width:${c.value/maxCat*100}%"></i></div><b>${rs(c.value)}</b></div>`).join('')}</div></section><section class="panel"><span class="eyebrow">TOP SELLER</span><h3>${bestEntry?esc(bestEntry[0]):'Waiting for first sale'}</h3><p>${bestEntry?`${bestEntry[1]} units sold`:'Completed orders will show your bestselling product here.'}</p><span class="eyebrow">STOCK WATCH</span><p>${low.length?low.map(esc).join(' · '):'No low-stock variants'}</p></section></div>
<section class="panel"><div class="panel-heading"><div><span class="eyebrow">FULFILMENT</span><h3>Recent orders & purchase details</h3></div><span class="chart-caption">${S.orders.length} total</span></div>${S.orders.map(o=>`<article class="row admin-order"><div><b>#${esc(o.id)}</b><small>Customer: ${esc(o.customerName||'Customer account')} · ${esc(o.ad)}</small><small>${(o.lines||[]).map(line=>`${esc(line.name)} · ${esc(line.color)} × ${line.q}`).join(' | ')||'No item details'}</small></div><span>${rs(o.t)}</span><button onclick="next('${esc(o.id)}')" ${o.s>=3?'disabled':''}>${o.s>=3?tr('delivered'):tr('mark',{step:tr(STEPS[(o.s||0)+1])})}</button></article>`).join('')||`<p class="muted">${tr('noOrdersShort')}</p>`}</section>
<section class="panel add-product-panel"><span class="eyebrow">CATALOGUE</span><h3>Add a product</h3><form id="product-form" class="product-form" onsubmit="event.preventDefault();addP()"><label>Product name<input id="pn" required placeholder="e.g. Tailored linen blazer"></label><label>Price (₹)<input id="pp" type="number" min="1" required placeholder="2499"></label><label>Category<select id="pc"><option>Women</option><option>Men</option><option>Kids</option><option>Shoes</option></select></label><label>Color options<input id="pcolors" required value="Black, White, Navy, Beige, Rose, Olive" placeholder="Black, White, Navy"><small>Available: ${Object.keys(palette).join(', ')}</small></label><label>Stock per color<input id="pstock" type="number" min="0" value="10" required></label><label class="upload-field">Product image<input id="pimage" type="file" accept="image/*"><small>Optional · Image is resized for local demo storage</small></label><label class="new-arrival"><input id="pnew" type="checkbox"> Mark as new arrival</label><button type="submit">Add product</button></form></section>
<section class="panel inventory-panel"><div class="panel-heading"><div><span class="eyebrow">INVENTORY</span><h3>Products, colors & images</h3></div><span class="chart-caption">${stock} units</span></div>${S.products.map(p=>{const availableColors=Object.keys(palette).filter(color=>!p.colors.some(option=>option.name===color));return `<article class="inventory-item"><div class="inventory-product"><div class="inventory-thumb"><span>${esc(p.e)}</span><img src="${esc(p.img||'images/'+p.id+'.jpg')}" alt="" onerror="this.remove()"></div><div><b>${esc(p.n)}</b><small>${esc(p.c)} · ${rs(p.p)}</small></div></div><div class="inventory-colors">${p.colors.map(v=>`<label class="inventory-variant"><i style="--swatch:${esc(v.hex)}"></i>${esc(v.name)}<input type="number" min="0" value="${v.stock}" aria-label="${esc(p.n)} ${esc(v.name)} stock" onchange="setStock('${esc(v.id||p.id)}','${esc(v.name)}',this.value)"><span>units</span></label>`).join('')}</div><div class="inventory-actions"><label class="add-color-control">Add color<select id="color-option-${esc(p.id)}" ${availableColors.length?'':'disabled'}>${availableColors.map(color=>`<option value="${esc(color)}">${esc(color)}</option>`).join('')||'<option value="">All colors added</option>'}</select></label><button onclick="addColor('${esc(p.id)}')" ${availableColors.length?'':'disabled'}>Add color</button><label class="upload-button">Change photo<input type="file" accept="image/*" onchange="setPhoto('${esc(p.id)}',this)"></label><button class="g" onclick="del('${esc(p.id)}')">Remove</button></div></article>`}).join('')||'<p>No products yet.</p>'}</section></section>`}
};
views.home=()=>{cat='All';return `<div class="hero"><div class="track" id="t">${[['New season, new you','Thoughtful pieces. Timeless style.'],['The occasion edit','Find the look that feels like you.'],['Made for every day','Discover your new wardrobe favourites.']].map(([title,copy])=>`<section class="slide"><img src="nimozi-hero.svg" alt=""><span class="eyebrow">NIMOZI · THE NEW COLLECTION</span><h1>${title}</h1><p>${copy}</p><button class="shop-now" onclick="go('shop')">Shop now <span aria-hidden="true">→</span></button></section>`).join('')}</div><div class="hero-dots" aria-hidden="true"><i></i><i></i><i></i></div></div><section class="home-categories"><span class="eyebrow">FIND YOUR EDIT</span><h2>Shop by collection</h2><div class="category-grid">${categoryCard('Women',seedProducts[2])}${categoryCard('Men',seedProducts[0])}${categoryCard('Kids',seedProducts[4])}${categoryCard('Shoes',seedProducts[6])}</div></section>${catalogMarkup('Shop the collection','All')}<footer><span class="footer-logo">NIMOZI</span><span>Considered style for everyday living.</span><button class="g" onclick="go('admin')">Store management</button></footer>`};
views.shop=()=>collectionPage('All','Shop all','Discover thoughtfully designed pieces for every day and every occasion.');
views.women=()=>collectionPage('Women','Women','Modern silhouettes, soft textures and considered details for your wardrobe.');
views.men=()=>collectionPage('Men','Men','Easy layers and well-made essentials, from weekday to weekend.');
views.kids=()=>collectionPage('Kids','Kids','Comfortable favourites made for little everyday adventures.');
views.shoes=()=>collectionPage('Shoes','Shoes','Finishing touches for every look, from everyday comfort to occasion-ready.');
views.new=()=>collectionPage('New','New arrivals','Meet the latest pieces, selected for the season ahead.');
views.product=()=>{
  const p=S.products.find(item=>String(item.id)===String(currentProductId));
  if(!p)return `<section class="account-view"><h2>Product unavailable</h2><button onclick="go('shop')">Back to shop</button></section>`;
  const color=picked[p.id]||p.colors[0].name,v=variant(p,color),back={Women:'women',Men:'men',Kids:'kids',Shoes:'shoes'}[p.c]||'shop';
  const brand=S.brands.find(item=>item.supplier_id===p.supplier_id);
  return `<button class="g back-link" onclick="go('${back}')">← Back to ${esc(p.c)} collection</button><section class="product-page"><div class="product-page-photo"><img src="${esc(productImage(p,color))}" alt="${esc(p.n)}"></div><div class="product-page-info"><span class="eyebrow">${esc(p.c)}${p.nw?' · NEW ARRIVAL':''}</span><h1>${esc(p.n)}</h1>${brand?`<a class="brand-link" href="/brand/${encodeURIComponent(brand.slug)}">${esc(brand.display_name)}</a>`:''}<strong class="product-price">${rs(p.p)}</strong><p>Choose a color, check the available stock, and add your selection to your bag.</p><span class="eyebrow">SELECT A COLOR</span><div class="detail-swatches" role="group" aria-label="Choose a color">${p.colors.map(option=>`<button class="detail-swatch ${option.name===color?'selected':''}" style="--swatch:${esc(option.hex)}" aria-label="${esc(option.name)}" aria-pressed="${option.name===color}" title="${esc(option.name)}" onclick="detailColor('${esc(p.id)}','${esc(option.name)}')"></button>`).join('')}</div><p id="selected-color-label">Selected: <b>${esc(color)}</b></p><p class="stock-note">${v.stock>0?`${v.stock} in stock`:'Currently sold out'}</p><button onclick="add('${esc(p.id)}');go('cart')" ${v.stock<1?'disabled':''}>Add to bag</button><p class="product-assurance">Secure checkout · Delivery tracking</p></div></section>`;
};
function go(v){
  const requiredRole={admin:'admin',inventory:'admin',supplier:'supplier',dropshipper:'dropshipper'}[v];
  if((requiredRole&&S.user?.role!==requiredRole)||(v==='orders'&&!S.user)){toast('Sign in with an authorized account to open this page');v='login'}
  currentView=v;document.documentElement.lang=LANGUAGES.find(item=>item.code===language)?.locale||'en-IN';document.documentElement.dir=language==='ur'?'rtl':'ltr';$('#m').innerHTML=views[v]().replaceAll('src="nimozi-hero.svg"','src="images/nimozi-hero.svg"');if(['home','shop','women','men','kids','shoes','new'].includes(v))grid();if(v==='admin')adminExtras();head();applyTranslations($('#m'));observeScrollReveal($('#m'));window.scrollTo(0,0)
}
function setLanguage(code){if(!LANGUAGES.some(item=>item.code===code))return;language=code;try{localStorage.setItem('nz_language',code)}catch{toast('Language could not be saved in this browser')}go(currentView)}
function resetFilters(){cat='All';q='';minPrice='';maxPrice='';sort='featured';inStockOnly=false;go('home')}
function toggleAuthMode(){authMode=authMode==='login'?'signup':'login';go('login')}
function updateSignupFields(){const role=$('#account-type')?.value,field=$('#business-field'),input=$('#business-name');if(!field||!input)return;field.hidden=role==='customer';input.required=role!=='customer'}
async function login(){
  if(!supabaseClient)return toast('Supabase is not configured. Add the project URL and public anon key to supabase-config.js.');
  const email=$('#e').value.trim(),password=$('#password').value;
  if(!email||password.length<8)return toast('Enter a valid email and a password of at least 8 characters');
  try{
    if(authMode==='signup'){
      const name=$('#display-name').value.trim(),role=$('#account-type').value,businessName=$('#business-name').value.trim();
      if(!name)return toast('Enter your name');
      if(!['customer','dropshipper','supplier'].includes(role))return toast('Choose a valid account type');
      if(role!=='customer'&&!businessName)return toast('Enter your business or store name');
      const {data,error}=await supabaseClient.auth.signUp({email,password,options:{data:{display_name:name,account_type:role,business_name:businessName,store_slug:businessName}}});
      if(error)throw error;
      if(!data.session){toast('Check your email to confirm your new account, then log in.');return}
    }else{
      const {error}=await supabaseClient.auth.signInWithPassword({email,password});
      if(error)throw error;
    }
    await loadRemoteData();
    go(S.user?.role==='admin'?'admin':S.user?.role==='supplier'?'supplier':S.user?.role==='dropshipper'?'dropshipper':'home');
  }catch(error){toast(`Sign-in failed: ${error.message}`)}
}
async function signOut(){
  if(!supabaseClient)return;
  const {error}=await supabaseClient.auth.signOut();
  if(error)return toast(`Could not sign out: ${error.message}`);
  S.user=null;S.orders=[];S.store=null;head();go('home');
}
function order(){
  if(!S.user){go('login');return toast('Log in to place your order')}
  const ad=$('#ad').value.trim();if(!ad)return toast('Enter a delivery address');
  const lines=items().map(i=>({id:i.id,name:i.n,category:i.c,color:i.color,q:i.q,p:i.p}));
  for(const line of lines){const p=S.products.find(x=>x.id===line.id),v=variant(p,line.color);if(!v||v.stock<line.q)return toast(`Not enough ${line.color} stock for ${line.name}`)}
  const oldOrders=S.orders,oldCart=S.cart,oldStock=lines.map(line=>variant(S.products.find(p=>p.id===line.id),line.color).stock);
  const order={id:Date.now()%100000,t:total(),pay:$('#pay').value,ad,name:S.user.n,s:0,lines};
  lines.forEach(line=>variant(S.products.find(p=>p.id===line.id),line.color).stock-=line.q);S.orders=[order,...S.orders];S.cart=[];
  if(!save()){lines.forEach((line,i)=>variant(S.products.find(p=>p.id===line.id),line.color).stock=oldStock[i]);S.orders=oldOrders;S.cart=oldCart;return}
  go('orders');toast('Order placed');
}
function next(id){const o=S.orders.find(x=>x.id===id);if(!o||(o.s||0)>=3)return;o.s=(o.s||0)+1;if(save())go('admin')}
function addP(){
  const n=$('#pn').value.trim(),p=Number($('#pp').value),stock=Number($('#pstock').value),category=$('#pc').value,newArrival=$('#pnew').checked,entered=$('#pcolors').value.split(',').map(x=>x.trim()).filter(Boolean),file=$('#pimage').files[0];
  if(!n||!(p>0)||!Number.isInteger(stock)||stock<0||!entered.length)return toast('Enter a product name, price, colors, and valid stock');
  const colors=[...new Set(entered)];if(colors.some(x=>!Object.prototype.hasOwnProperty.call(palette,x)))return toast(`Use supported color names: ${Object.keys(palette).join(', ')}`);
  const product=P(Date.now(),n,category,p,'🛍️',newArrival,stock,colors);
  const commit=image=>{if(image){product.img=image;product.artImage=false}S.products.push(product);if(!save()){S.products.pop();return}go('admin');toast('Product added to your catalogue')};
  if(file)readImage(file,commit);else commit('');
}
function setStock(id,color,value){const p=S.products.find(x=>x.id===id),v=variant(p,color),stock=Number(value);if(!v||!Number.isInteger(stock)||stock<0){toast('Enter a valid stock count');go('admin');return}v.stock=stock;if(save()){go('admin');toast('Inventory updated')}}
function addColor(id){
  const product=S.products.find(item=>String(item.id)===String(id)),field=document.getElementById(`color-option-${id}`),name=field?.value;
  if(!product||!name||!Object.prototype.hasOwnProperty.call(palette,name))return toast('Choose a supported color.');
  if(product.colors.some(color=>color.name===name))return toast(`${name} is already available for this product.`);
  product.colors.push({name,hex:palette[name],stock:0});
  if(save()){go('admin');toast(`${name} added. Set its stock in inventory.`)}
  else product.colors.pop();
}
function del(id){const oldProducts=S.products,oldCart=S.cart;S.products=S.products.filter(p=>p.id!==id);S.cart=S.cart.filter(i=>i.id!==id);if(save())go('admin');else{S.products=oldProducts;S.cart=oldCart}}
function readImage(file,done){
  if(!file.type.startsWith('image/'))return toast('Choose an image file');
  const url=URL.createObjectURL(file),im=new Image();im.onload=()=>{const c=document.createElement('canvas'),k=Math.min(1,900/im.width);c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);const ctx=c.getContext('2d');if(!ctx){URL.revokeObjectURL(url);return toast('Could not process this image')}ctx.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(url);done(c.toDataURL('image/jpeg',.78))};im.onerror=()=>{URL.revokeObjectURL(url);toast('Could not read this image')};im.src=url;
}
function setPhoto(id,el){const f=el.files[0];if(!f)return;readImage(f,image=>{const p=S.products.find(x=>x.id===id);if(!p)return;const old=p.img,oldArt=p.artImage;p.img=image;p.artImage=false;if(save()){go('admin');toast('Product photo saved')}else{p.img=old;p.artImage=oldArt}})}
setInterval(()=>{const t=$('#t');if(t)t.style.transform=`translateX(-${(sl=(sl+1)%3)*100}%)`},4600);
go('home');
