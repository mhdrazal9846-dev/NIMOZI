(() => {
  const $mp = selector => document.querySelector(selector);
  const escMp = value => esc(String(value ?? ''));
  const isAdminEntry = document.body.dataset.adminEntry==='true';
  const isBrandEntry = document.body.dataset.brandEntry==='true';
  const defaultView = () => isBrandEntry?'brand':isAdminEntry?'login':location.pathname.replace(/\/+$/,'')==='/bags'?'bags':'home';
  const postAuthView = () => isBrandEntry?'brand':isAdminEntry
    ? S.user?.role==='admin'?'admin':'login'
    : S.user?.role==='admin'?'admin':S.user?.role==='supplier'?'supplier':S.user?.role==='dropshipper'?'dropshipper':location.pathname.replace(/\/+$/,'')==='/bags'?'bags':'home';
  const statusLabel = status => ({pending:'Awaiting admin approval',approved:'Approved',rejected:'Not approved'}[status]||status);
  const isLocalDemoUser = () => String(S.user?.id||'').startsWith('local-demo-');
  const isLocalAdminDemo = () => isLocalDemoUser()&&S.user?.role==='admin';
  const defaultBannerUrl = slot => ({1:'images/hero-desktop.jpg',2:'images/editorial-shopping.jpg',3:'images/editorial-beige.jpg'}[slot]||'images/hero-desktop.jpg');
  function scrollToAdminSection(id){
    const section=document.getElementById(id);
    if(!section)return toast('Product section could not be found.');
    const root=document.documentElement,previousBehavior=root.style.scrollBehavior;
    root.style.scrollBehavior='auto';
    section.scrollIntoView({behavior:'auto',block:'start'});
    root.style.scrollBehavior=previousBehavior;
  }
  const bannerUrl = (slot,device='desktop') => {
    const banner=S.banners?.find(item=>Number(item.slot)===slot);
    const mobileImage=banner?.mobile_image_url&&banner.mobile_image_url!=='images/hero-mobile.jpg'?banner.mobile_image_url:'';
    return (device==='mobile'?mobileImage||banner?.image_url:banner?.image_url)||defaultBannerUrl(slot);
  };

  function applyBanners(){
    document.querySelectorAll('.slide img').forEach((image,index)=>{
      const current=S.banners?.find(item=>Number(item.slot)===index+1);
      let picture=image.parentElement;
      if(picture?.tagName!=='PICTURE'){
        picture=document.createElement('picture');
        picture.className='hero-picture';
        image.replaceWith(picture);
        picture.append(image);
      }
      let mobileSource=picture.querySelector('source[data-mobile-banner]');
      if(!mobileSource){
        mobileSource=document.createElement('source');
        mobileSource.media='(max-width: 650px)';
        mobileSource.dataset.mobileBanner='true';
        picture.prepend(mobileSource);
      }
      image.src=current?.image_url||defaultBannerUrl(index+1);
      mobileSource.srcset=current?.mobile_image_url&&current.mobile_image_url!=='images/hero-mobile.jpg'?current.mobile_image_url:image.src;
    });
    if(S.store){
      const hero=$mp('#m .hero');
      if(hero&&!$mp('#m .storefront-title')){
        hero.insertAdjacentHTML('beforebegin',`<p class="storefront-title eyebrow">${escMp(S.store.display_name)}</p>`);
      }
    }
  }

  async function reviewSupplierApplication(id,approved){
    if(!supabaseClient||S.user?.role!=='admin')return toast('Only an authenticated admin can review supplier applications.');
    try{
      const {error}=await supabaseClient.rpc('review_supplier_application',{p_supplier_id:id,p_approved:approved});
      if(error)throw error;
      await loadStore();marketplaceGo(currentView);
      toast(approved?'Supplier application approved.':'Supplier application rejected.');
    }catch(error){toast(`Supplier application review could not be saved: ${error.message}`)}
  }

  async function saveBrand(id){
    if(S.user?.role!=='admin'||(!supabaseClient&&!isLocalAdminDemo()))return toast('Only an admin can edit brand pages.');
    const selectorId=CSS.escape(id);
    const name=$mp(`#mp-brand-name-${selectorId}`)?.value.trim();
    const slug=$mp(`#mp-brand-slug-${selectorId}`)?.value.trim().toLowerCase();
    const description=$mp(`#mp-brand-description-${selectorId}`)?.value.trim()||'';
    const featuredProductIds=Array.from(document.querySelectorAll(`#mp-brand-featured-${selectorId} input:checked`)).map(input=>input.value);
    if(!name||name.length>100)return toast('Enter a brand name from 1 to 100 characters.');
    if(!slug||slug.length>80||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))return toast('Use a page slug with lowercase letters, numbers, and single hyphens.');
    if(description.length>1000)return toast('Keep the brand description under 1000 characters.');
    if(featuredProductIds.length>6)return toast('Choose up to 6 featured products.');
    if(isLocalAdminDemo()){
      const brand=S.brands.find(item=>item.supplier_id===id);
      if(!brand)return toast('Demo brand could not be found.');
      const oldBrands=S.brands;
      S.brands=S.brands.map(item=>item.supplier_id===id?{...item,display_name:name,slug,description,featured_product_ids:featuredProductIds}:item);
      if(save()){marketplaceGo('admin');toast('Demo brand page updated in this browser.')}
      else S.brands=oldBrands;
      return;
    }
    try{
      const {data:brand,error}=await supabaseClient.from('brands').update({display_name:name,slug,description,featured_product_ids:featuredProductIds,updated_at:new Date().toISOString()}).eq('supplier_id',id).select('supplier_id').maybeSingle();
      if(error)throw error;
      if(!brand)throw new Error('Brand record not found. Approve the supplier application first.');
      await loadStore();marketplaceGo('admin');toast('Brand page updated.');
    }catch(error){toast(`Brand page could not be saved: ${error.message}`)}
  }

  async function uploadBrandImage(id,input,kind){
    const file=input.files?.[0];
    if(!file)return;
    if(!['logo','cover'].includes(kind))return toast('Choose a valid brand image type.');
    if(!file.type.startsWith('image/')||file.size>5*1024*1024)return toast('Choose an image smaller than 5 MB.');
    const field=kind==='logo'?'logo_url':'cover_image_url';
    if(isLocalAdminDemo()){
      const brand=S.brands.find(item=>item.supplier_id===id);
      if(!brand)return toast('Demo brand could not be found.');
      const oldBrands=S.brands;
      return readImage(file,imageUrl=>{
        S.brands=S.brands.map(item=>item.supplier_id===id?{...item,[field]:imageUrl}:item);
        if(save()){marketplaceGo('admin');toast(`Demo brand ${kind} saved in this browser.`)}
        else S.brands=oldBrands;
      });
    }
    if(!supabaseClient||S.user?.role!=='admin')return toast('Only an authenticated admin can change brand images.');
    try{
      const extension=({ 'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','image/avif':'avif' })[file.type];
      if(!extension)throw new Error('Use a JPEG, PNG, WebP, GIF, or AVIF image.');
      const path=`brands/${id}/${kind}-${Date.now()}.${extension}`;
      const {error:uploadError}=await supabaseClient.storage.from('banner-images').upload(path,file,{contentType:file.type,upsert:true});
      if(uploadError)throw uploadError;
      const imageUrl=supabaseClient.storage.from('banner-images').getPublicUrl(path).data.publicUrl;
      const {data:brand,error:saveError}=await supabaseClient.from('brands').update({[field]:imageUrl,updated_at:new Date().toISOString()}).eq('supplier_id',id).select('supplier_id').maybeSingle();
      if(saveError)throw saveError;
      if(!brand)throw new Error('Brand record not found. Approve the supplier application first.');
      await loadStore();marketplaceGo('admin');toast(`Brand ${kind} image updated.`);
    }catch(error){toast(`Brand image could not be updated: ${error.message}`)}
  }

  async function awardCustomerPoints(id){
    if(!supabaseClient||S.user?.role!=='admin')return toast('Only an authenticated admin can award customer points.');
    const points=Number($mp(`#mp-award-points-${CSS.escape(id)}`)?.value);
    const reason=$mp(`#mp-award-reason-${CSS.escape(id)}`)?.value.trim()||'';
    if(!Number.isInteger(points)||points<1||points>100000)return toast('Enter points from 1 to 100000.');
    if(!reason||reason.length>200)return toast('Enter a reason of 1 to 200 characters.');
    try{
      const {error}=await supabaseClient.rpc('award_customer_points',{p_customer_id:id,p_points:points,p_reason:reason});
      if(error)throw error;
      await loadStore();marketplaceGo('admin');toast(`${points} points awarded.`);
    }catch(error){toast(`Points could not be awarded: ${error.message}`)}
  }

  function cartItems(){
    return S.cart.map(item=>{
      const product=S.products.find(candidate=>String(candidate.id)===String(item.id));
      const selected=product?.colors.find(color=>color.name===item.color)||product?.colors[0];
      return product&&selected?{...product,img:window.nimoziProductImage(product,selected.name),color:selected.name,colorHex:selected.hex,variantId:selected.id,stock:selected.stock,q:item.q}:null;
    }).filter(Boolean);
  }

  function renderCart(){
    const current=cartItems();
    if(!current.length)return `<section class="account-view"><span class="eyebrow">YOUR SELECTION</span><h2>Your bag is waiting</h2><p>Explore the collection and find something you love.</p><button onclick="go('home');setTimeout(shop,40)">Shop now</button></section>`;
    return `<section class="cart-view"><span class="eyebrow">YOUR SELECTION</span><h2>Your shopping bag</h2><div class="cart-layout"><div>${current.map(item=>`<article class="cart-item"><div class="cart-thumb"><span>${escMp(item.e)}</span><img src="${escMp(item.img||'')}" alt="" onerror="this.remove()"></div><div class="cart-item-info"><b>${escMp(item.n)}</b><span>${escMp(item.c)} · ${escMp(item.color)}</span><span>${rs(item.p)} each</span><div class="quantity"><button class="g" aria-label="Remove one" onclick="qty('${escMp(item.id)}','${escMp(item.color)}',-1)">−</button><span>${item.q}</span><button class="g" aria-label="Add one" onclick="qty('${escMp(item.id)}','${escMp(item.color)}',1)">+</button><button class="remove-item" onclick="qty('${escMp(item.id)}','${escMp(item.color)}',-${item.q})">Remove</button></div></div><strong>${rs(item.p*item.q)}</strong></article>`).join('')}</div><aside class="checkout-card"><h3>Order summary</h3><div class="summary-row"><span>Subtotal</span><b>${rs(current.reduce((sum,item)=>sum+item.p*item.q,0))}</b></div><div class="summary-row"><span>Shipping</span><span>Calculated at checkout</span></div><div class="summary-row summary-total"><span>Total</span><b>${rs(current.reduce((sum,item)=>sum+item.p*item.q,0))}</b></div><form class="form" onsubmit="event.preventDefault();marketplaceCheckout()"><label>Delivery address<input id="mp-address" autocomplete="street-address" required></label><label>Payment<select id="mp-payment"><option>Cash on delivery</option><option>Online payment (demo)</option></select></label><button ${supabaseClient&&S.user?'':'disabled'}>Continue to checkout</button></form><small>Demo checkout only. No payment is processed.</small></aside></div></section>`;
  }

  function brandView(){
    if(!supabaseClient){
      if(!S.brand)return `<section class="account-view"><span class="eyebrow">BRAND STOREFRONT</span><h2>Brand page not found</h2><p>This brand may be inactive or its page address may be incorrect.</p><a href="/">Back to Nimozi</a></section>`;
      const featuredIds=(S.brand.featured_product_ids||[]).map(String);
      const featured=(S.products||[]).filter(product=>featuredIds.includes(String(product.id)));
      return `<section class="brand-hero">${S.brand.cover_image_url?`<div class="brand-cover"><img src="${escMp(S.brand.cover_image_url)}" alt=""></div>`:''}<div class="brand-identity">${S.brand.logo_url?`<img class="brand-logo" src="${escMp(S.brand.logo_url)}" alt="${escMp(S.brand.display_name)} logo">`:''}<div><span class="eyebrow">NIMOZI · SAMPLE BRAND COLLECTION</span><h1>${escMp(S.brand.display_name)}</h1><p>${escMp(S.brand.description||`Explore the collection from ${S.brand.display_name}.`)}</p></div></div><a class="g" href="/brands">Back to all brands</a></section>${featured.length?`<section class="brand-featured"><div class="panel-heading"><div><span class="eyebrow">HANDPICKED</span><h2>Featured products</h2></div></div><div class="brand-featured-grid">${featured.map(product=>`<button class="brand-featured-card" onclick="selectProduct('${escMp(product.id)}')"><img src="${escMp(product.img||'')}" alt="${escMp(product.n)}" onerror="this.remove()"><span><b>${escMp(product.n)}</b><small>${rs(product.p)}</small></span></button>`).join('')}</div></section>`:''}`;
    }
    if(!S.brand)return `<section class="account-view"><span class="eyebrow">BRAND STOREFRONT</span><h2>Brand page not found</h2><p>This brand may be inactive or its page address may be incorrect.</p><a href="/">Back to Nimozi</a></section>`;
    const featuredIds=(S.brand.featured_product_ids||[]).map(String);
    const featured=(S.products||[]).filter(product=>featuredIds.includes(String(product.id)));
    return `<section class="brand-hero">${S.brand.cover_image_url?`<div class="brand-cover"><img src="${escMp(S.brand.cover_image_url)}" alt=""></div>`:''}<div class="brand-identity">${S.brand.logo_url?`<img class="brand-logo" src="${escMp(S.brand.logo_url)}" alt="${escMp(S.brand.display_name)} logo">`:''}<div><span class="eyebrow">NIMOZI · BRAND COLLECTION</span><h1>${escMp(S.brand.display_name)}</h1><p>${escMp(S.brand.description||`Explore approved products from ${S.brand.display_name}.`)}</p></div></div><a class="g" href="/">Back to Nimozi</a></section>${featured.length?`<section class="brand-featured"><div class="panel-heading"><div><span class="eyebrow">HANDPICKED</span><h2>Featured products</h2></div></div><div class="brand-featured-grid">${featured.map(product=>`<button class="brand-featured-card" onclick="selectProduct('${escMp(product.id)}')"><img src="${escMp(product.img||'')}" alt="${escMp(product.n)}" onerror="this.remove()"><span><b>${escMp(product.n)}</b><small>${rs(product.p)}</small></span></button>`).join('')}</div></section>`:''}${catalogMarkup(`Shop ${escMp(S.brand.display_name)}`,'All')}`;
  }

  function brandsDirectoryView(){
    const brands=(S.brands||[])
      .filter(brand=>brand.active)
      .slice()
      .sort((left,right)=>String(left.display_name).localeCompare(String(right.display_name)));
    const cards=brands.map(brand=>{
      const name=escMp(brand.display_name);
      const cover=escMp(brand.cover_image_url||'images/editorial-shopping.jpg');
      const logo=escMp(brand.logo_url||'images/nimozi-icon.svg');
      const description=escMp(brand.description||`Explore the approved collection from ${brand.display_name}.`);
      return `<a class="brand-directory-card" href="/brand/${encodeURIComponent(brand.slug)}"><img class="brand-directory-cover" src="${cover}" alt="" loading="lazy" onerror="this.src='images/editorial-shopping.jpg'"><div class="brand-directory-content"><img class="brand-directory-logo" src="${logo}" alt="" loading="lazy" onerror="this.src='images/nimozi-icon.svg'"><div><h2>${name}</h2><p>${description}</p><span>Explore collection <b aria-hidden="true">→</b></span></div></div></a>`;
    }).join('');
    const sideLinks=brands.map(brand=>`<a href="/brand/${encodeURIComponent(brand.slug)}">${escMp(brand.display_name)}<span aria-hidden="true">→</span></a>`).join('');
    const empty=!supabaseClient
      ? 'Sample brand collections are being prepared.'
      : 'New brand collections will appear here after they are approved and published.';
    return `<section class="brands-directory"><aside class="brand-side-nav" aria-label="Brand navigation"><div><span class="eyebrow">EXPLORE</span><h2>Brands</h2></div><a class="brand-side-active" href="/brands">See all brands<span aria-hidden="true">→</span></a><div class="brand-side-links">${sideLinks}</div></aside><div class="brands-directory-main"><header class="brands-directory-heading"><span class="eyebrow">NIMOZI · BRAND COLLECTIONS</span><h1>All brands</h1><p>Discover collections from Nimozi’s curated sellers.</p></header>${brands.length?`<div class="brand-directory-grid">${cards}</div>`:`<div class="brands-directory-empty"><h2>No brands to show yet</h2><p>${empty}</p><button class="g" onclick="go('shop')">Explore the shop</button></div>`}</div></section>`;
  }

  function inventoryView(){
    const products=isLocalAdminDemo()?S.products:S.catalogProducts||[];
    const units=products.reduce((total,product)=>total+product.colors.reduce((sum,color)=>sum+Number(color.stock||0),0),0);
    return `<section class="admin-view inventory-page"><span class="eyebrow">STORE MANAGEMENT</span><div class="admin-heading"><div><h2>Products & stock</h2><p>Edit stock counts for every product or remove products from the storefront.</p></div><button class="g" onclick="marketplaceBackToAdmin()">Back to dashboard</button></div><div class="inventory-page-actions"><button onclick="marketplaceBackToAddProduct()">Add product</button><span class="chart-caption">${products.length} products · ${units} units</span></div><section class="panel inventory-panel"><div class="panel-heading"><div><span class="eyebrow">INVENTORY</span><h3>All products</h3></div><span class="chart-caption">${products.length} products</span></div>${products.map(product=>`<article class="inventory-item"><div class="inventory-product"><div class="inventory-thumb"><span>${escMp(product.e)}</span><img src="${escMp(product.img||'')}" alt="" onerror="this.remove()"></div><div><b>${escMp(product.n)}</b><small>${escMp(product.c)} · ${rs(product.p)}${product.approval_status?` · ${escMp(statusLabel(product.approval_status))}`:''}${product.active===false?' · Removed':''}</small></div></div><div class="inventory-colors">${product.colors.map(color=>`<label class="inventory-variant"><i style="--swatch:${escMp(color.hex)}"></i>${escMp(color.name)}<input type="number" min="0" value="${Number(color.stock)||0}" aria-label="${escMp(product.n)} ${escMp(color.name)} stock" onchange="setStock('${escMp(color.id||product.id)}','${escMp(color.name)}',this.value)"><span>units</span></label>`).join('')}</div><div class="inventory-actions"><button class="g" onclick="del('${escMp(product.id)}')" ${product.active===false?'disabled':''}>${product.active===false?'Removed':'Remove'}</button></div></article>`).join('')||'<p class="muted">No products in the catalogue yet.</p>'}</section></section>`;
  }

  function backToAddProduct(){
    marketplaceGo('admin');
    setTimeout(()=>scrollToAdminSection('admin-add-product'),0);
  }

  function renderAdminDemoPanel(){
    return `<aside class="admin-demo-panel"><span class="eyebrow">SAMPLE SELLER DASHBOARDS</span><h2>Explore seller previews</h2><p>These previews use sample data only and do not change the live store.</p><button class="g" onclick="marketplaceLocalSupplierDemo()">Supplier demo</button><button class="g" onclick="marketplaceLocalDropshipperDemo()">Dropshipper demo</button></aside>`;
  }

  function renderLogin(){
    if(isAdminEntry&&!supabaseClient)return `<section class="admin-entry-layout"><div class="account-view"><span class="eyebrow">DATABASE NOT CONNECTED</span><h2>Admin sign-in unavailable</h2><p>Connect Supabase to enable secure admin sign-in and live store management. Admin access requires an account assigned the admin role by the project owner.</p><a href="index.html">Back to storefront</a></div>${renderAdminDemoPanel()}</section>`;
    if(isAdminEntry&&S.user&&S.user.role!=='admin')return `<section class="admin-entry-layout"><div class="account-view"><span class="eyebrow">ADMIN ACCESS</span><h2>This account is not an administrator</h2><p>Sign in with an account assigned the admin role by the project owner.</p><button onclick="marketplaceSignOut()">Log out</button> <a class="g" href="index.html">Back to storefront</a></div>${renderAdminDemoPanel()}</section>`;
    if(S.user){
      const awards=(S.customerPointAwards||[]).filter(award=>award.customer_id===S.user.id);
      const total=awards.reduce((sum,award)=>sum+Number(award.points||0),0);
      const rewards=['customer','dropshipper'].includes(S.user.role)?`<section class="panel"><span class="eyebrow">NIMOZI REWARDS</span><h3>${total} points</h3><p>Points are awarded by the store admin and are not currently redeemable as discounts.</p>${awards.map(award=>`<div class="row"><span>${escMp(award.reason)}</span><b>+${award.points}</b></div>`).join('')||'<p class="muted">No points have been awarded yet.</p>'}</section>`:'';
      const account=`<section class="account-view"><span class="eyebrow">YOUR ACCOUNT</span><h2>Hello, ${escMp(S.user.n)}</h2><p>${escMp(S.user.e)} · ${escMp(S.user.role)}</p>${rewards}<button onclick="marketplaceSignOut()">Log out</button></section>`;
      return isAdminEntry?`<section class="admin-entry-layout">${account}${renderAdminDemoPanel()}</section>`:account;
    }
    const configured=Boolean(supabaseClient);
    const form=`<section class="account-view"><span class="eyebrow">${isAdminEntry?'NIMOZI ADMIN':'WELCOME TO NIMOZI'}</span><h2>${isAdminEntry?'Admin sign in':authMode==='signup'?'Create your account':'Log in'}</h2><p>${isAdminEntry?'Sign in with the email and password for an account assigned the admin role. Other accounts cannot open the admin dashboard.':configured?(authMode==='signup'?'Create an account and choose Supplier to apply to sell on Nimozi. An admin must approve your application before you can submit products. Admin access is assigned by the project owner in Supabase; it cannot be granted through public signup.':'Sign in to your account. Supplier applications and product listings are managed from your supplier portal. Admin access is assigned by the project owner in Supabase.'):'The account form is available. To enable live admin access and shared uploads, connect Supabase using the project URL and public anon key, run the shared schema setup, then sign in with an account assigned the admin role by the project owner.'}</p><form class="form" onsubmit="event.preventDefault();marketplaceSubmitAuth()"><div id="mp-signup-fields" ${authMode==='signup'?'':'hidden'}><label>Your name<input id="mp-name" autocomplete="name" ${authMode==='signup'?'required':''}></label><label>Account type<select id="mp-role" onchange="marketplaceRoleChanged()"><option value="customer">Customer</option><option value="dropshipper">Dropshipper</option><option value="supplier">Supplier</option></select></label><label id="mp-business-field" hidden>Business or store name<input id="mp-business" autocomplete="organization"></label><label id="mp-phone-field" hidden>Mobile number<input id="mp-phone" type="tel" inputmode="tel" autocomplete="tel" minlength="8" maxlength="24"><small>Suppliers should include their country code for WhatsApp contact.</small></label></div><label>Email<input id="mp-email" type="email" autocomplete="email" required></label><label>Password<input id="mp-password" type="password" minlength="8" autocomplete="${authMode==='signup'?'new-password':'current-password'}" required></label><button>${authMode==='signup'?'Create account':'Log in'}</button>${isAdminEntry?'':`<button type="button" class="g" onclick="marketplaceToggleAuth()">${authMode==='signup'?'I already have an account':'Create an account'}</button>`}</form></section>`;
    return isAdminEntry?`<section class="admin-entry-layout">${form}${renderAdminDemoPanel()}</section>`:form;
  }

  function contactPanel(){
    return `<section class="panel"><h3>Business contact</h3><p>Your approved product listings show this number publicly as a WhatsApp contact. Include your country code (for example, +91).</p><form class="form" onsubmit="event.preventDefault();marketplaceSaveContact()"><label>Mobile number<input id="mp-contact-phone" type="tel" inputmode="tel" autocomplete="tel" minlength="8" maxlength="24" value="${escMp(S.user?.phone||'')}" required></label><button type="submit">Save contact</button></form></section>`;
  }

  function supplierContact(product){
    const contact=(S.supplierContacts||[]).find(item=>String(item.product_id)===String(product.id));
    if(!contact)return '<span class="supplier-contact">Supplier contact unavailable</span>';
    const number=String(contact.phone_number||'');
    const dial=number.replace(/\D/g,'');
    const name=contact.business_name||contact.supplier_name||'Supplier';
    if(!number.trim().startsWith('+')||dial.length<8)return `<span class="supplier-contact">Supplier: ${escMp(name)} · Contact unavailable</span>`;
    const message=encodeURIComponent(`Hi, I'm interested in ${product.n} on Nimozi.`);
    return `<span class="supplier-contact">Supplier: ${escMp(name)}</span><a class="contact-now" href="https://wa.me/${dial}?text=${message}" target="_blank" rel="noopener noreferrer" aria-label="Contact ${escMp(name)} on WhatsApp">Contact now · WhatsApp</a>`;
  }

  function sellerInsights(){
    const supplier=S.user?.role==='supplier';
    const lines=supplier
      ?(S.sellerOrderLines||[]).map(line=>({orderId:line.order_id,createdAt:line.created_at,status:line.order_status,name:line.product_name,color:line.color,quantity:Number(line.quantity),price:Number(line.unit_price)}))
      :(S.orders||[]).flatMap(order=>(order.lines||[]).map(line=>({orderId:order.id,createdAt:order.created_at,status:line.status||order.status||STEPS[order.s]||'placed',name:line.name,color:line.color,quantity:Number(line.q),price:Number(line.p)})));
    const orders=new Map();
    for(const line of lines){
      const key=String(line.orderId);
      if(!orders.has(key))orders.set(key,{id:key,createdAt:line.createdAt,status:line.status,lines:[]});
      const order=orders.get(key);
      if(STEPS.indexOf(line.status)<STEPS.indexOf(order.status))order.status=line.status;
      order.lines.push(line);
    }
    const products=(S.catalogProducts||[]).filter(product=>supplier?product.supplier_id===S.user?.id:product.dropshipper_id===S.user?.id);
    const orderList=[...orders.values()].sort((a,b)=>new Date(b.createdAt||0)-new Date(a.createdAt||0));
    const units=lines.reduce((total,line)=>total+line.quantity,0);
    const sales=lines.reduce((total,line)=>total+line.price*line.quantity,0);
    const stock=products.reduce((total,product)=>total+product.colors.reduce((sum,color)=>sum+Number(color.stock||0),0),0);
    return `<div class="stat-grid seller-stat-grid"><article class="stat-card"><span>Orders</span><strong>${orderList.length}</strong><small>Orders containing your products</small></article><article class="stat-card"><span>Units sold</span><strong>${units}</strong><small>Across tracked orders</small></article><article class="stat-card"><span>Sales value</span><strong>${rs(sales)}</strong><small>Gross order line value, not payouts</small></article><article class="stat-card ${stock<10?'stat-alert':''}"><span>Your stock</span><strong>${stock}</strong><small>${products.length} submitted products</small></article></div><section class="panel seller-orders"><div class="panel-heading"><div><span class="eyebrow">ORDER TRACKING</span><h3>Recent orders</h3></div><span class="chart-caption">${orderList.length} total</span></div>${orderList.map(order=>{const step=Math.max(0,STEPS.indexOf(order.status));const next=STEPS[step+1];const orderTotal=order.lines.reduce((sum,line)=>sum+line.price*line.quantity,0);return `<article class="seller-order"><div class="seller-order-heading"><div><b>Order #${escMp(order.id.slice(-8))}</b><small>${order.createdAt?new Date(order.createdAt).toLocaleDateString():'Sample order'} · ${rs(orderTotal)}</small></div><div><strong>${escMp(tr(order.status||'placed'))}</strong>${supplier&&next?`<button class="g" onclick="marketplaceAdvanceSupplierOrder('${escMp(order.id)}','${next}')">Mark ${escMp(tr(next))}</button>`:''}</div></div><p>${order.lines.map(line=>`${escMp(line.name)} · ${escMp(line.color)} × ${line.quantity} · ${rs(line.price*line.quantity)} · ${escMp(tr(line.status||order.status||'placed'))}`).join('<br>')}</p><div class="steps">${STEPS.map((status,index)=>`<span class="${index<=step?'d':''}">${escMp(tr(status))}</span>`).join('')}</div></article>`}).join('')||'<p class="muted">Your orders will appear here after a customer purchases your products.</p>'}</section>`;
  }

  function renderLeaderboard(){
    const entries=S.purchaseLeaderboard||[];
    return `<section class="purchase-leaderboard"><div class="panel-heading"><div><span class="eyebrow">COMMUNITY SHOPPING</span><h2>Recent purchases</h2></div><span class="chart-caption">Customer identities stay anonymous</span></div>${entries.map(entry=>`<article class="purchase-entry"><span class="purchase-rank">#${entry.position}</span><div><b>${escMp(entry.buyer_label)}</b><small>${escMp(entry.product_name)} · ${entry.quantity} ${Number(entry.quantity)===1?'piece':'pieces'}</small></div><time datetime="${escMp(entry.purchased_at)}">${new Date(entry.purchased_at).toLocaleDateString()}</time></article>`).join('')||'<p class="muted">Customer purchases will appear here.</p>'}</section>`;
  }

  function supplierView(){
    const mine=(S.catalogProducts||[]).filter(product=>product.supplier_id===S.user?.id);
    if(isLocalDemoUser()&&S.user?.role==='supplier')return `<section class="admin-view"><div class="local-demo-notice"><b>Supplier demo only</b> Product, stock, and order examples are preview-only and never change the live store.</div><span class="eyebrow">SUPPLIER PORTAL</span><div class="admin-heading"><div><h2>${escMp(S.user.businessName)}</h2><p>Application approved · Manage submitted products and stock.</p></div></div>${sellerInsights()}<section class="panel"><h3>Product status</h3>${mine.map(product=>`<article class="inventory-item"><div class="inventory-product"><div class="inventory-thumb"><span>${escMp(product.e)}</span><img src="${escMp(product.img||'')}" alt="" onerror="this.remove()"></div><div><b>${escMp(product.n)}</b><small>${escMp(product.c)} · ${rs(product.p)} · ${escMp(statusLabel(product.approval_status))}</small></div></div><div class="inventory-colors">${product.colors.map(color=>`<label class="inventory-variant"><i style="--swatch:${escMp(color.hex)}"></i>${escMp(color.name)}<input type="number" min="0" value="${color.stock}" aria-label="${escMp(product.n)} ${escMp(color.name)} stock" onchange="marketplaceSetStock('${escMp(color.id)}',this.value)"><span>units</span></label>`).join('')}</div></article>`).join('')||'<p class="muted">No supplier products submitted yet.</p>'}</section><section class="panel"><h3>Add a product</h3>${productForm('Add sample product')}</section></section>`;
    const applicationStatus=S.supplierApplication?.status||'pending';
    const applicationPanel=applicationStatus==='approved'
      ? `<section class="panel"><h3>Submit a product</h3>${productForm('Submit for review')}</section>`
      : `<section class="panel"><h3>${applicationStatus==='rejected'?'Application not approved':'Application awaiting review'}</h3><p>${applicationStatus==='rejected'?'Your supplier application was not approved. Please contact the store administrator if you need help.':'Your supplier application is with the store administrator. You can submit products after it is approved.'}</p></section>`;
    const brand=(S.brands||[]).find(item=>item.supplier_id===S.user?.id);
    const brandPanel=brand?`<section class="panel"><span class="eyebrow">YOUR BRAND</span><h3>${escMp(brand.display_name)}</h3><p>Approved products are shown on your brand page.</p><a class="g" href="/brand/${encodeURIComponent(brand.slug)}">View brand page</a></section>`:'';
    return `<section class="admin-view"><span class="eyebrow">SUPPLIER PORTAL</span><div class="admin-heading"><div><h2>${escMp(S.user?.businessName||'Supplier portal')}</h2><p>${applicationStatus==='approved'?'Submit products for admin approval and manage your product stock.':'Supplier application: '+escMp(statusLabel(applicationStatus))}</p></div></div>${applicationStatus==='approved'?sellerInsights():''}${brandPanel}${contactPanel()}${applicationPanel}<section class="panel"><h3>Product status</h3>${mine.map(product=>`<article class="inventory-item"><div class="inventory-product"><div class="inventory-thumb"><span>${escMp(product.e)}</span><img src="${escMp(product.img||'')}" alt="" onerror="this.remove()"></div><div><b>${escMp(product.n)}</b><small>${escMp(product.c)} · ${rs(product.p)} · ${escMp(statusLabel(product.approval_status))}</small></div></div><div class="inventory-colors">${product.colors.map(color=>`<label class="inventory-variant"><i style="--swatch:${escMp(color.hex)}"></i>${escMp(color.name)}<input type="number" min="0" value="${color.stock}" aria-label="${escMp(product.n)} ${escMp(color.name)} stock" onchange="marketplaceSetStock('${escMp(color.id)}',this.value)"><span>units</span></label>`).join('')}</div></article>`).join('')||'<p class="muted">No supplier products submitted yet.</p>'}</section></section>`;
  }

  function productForm(buttonLabel){
    return `<form class="product-form" onsubmit="event.preventDefault();marketplaceAddProduct()"><label>Product name<input id="mp-product-name" required></label><label>Price (₹)<input id="mp-product-price" type="number" min="1" required></label><label>Category<select id="mp-product-category"><option>Women</option><option>Men</option><option>Kids</option><option>Shoes</option></select></label><label>Colors<input id="mp-product-colors" value="Black, White, Navy, Beige, Rose, Olive" required><small>Available: ${Object.keys(palette).join(', ')}</small></label><label>Stock per color<input id="mp-product-stock" type="number" min="0" value="10" required></label><label>Product image<input id="mp-product-image" type="file" accept="image/*"></label><label class="new-arrival"><input id="mp-product-new" type="checkbox"> New arrival</label><button type="submit">${buttonLabel}</button></form>`;
  }

  function dropshipperView(){
    if(isLocalDemoUser()&&S.user?.role==='dropshipper'){
      const mine=(S.catalogProducts||[]).filter(product=>product.dropshipper_id===S.user.id);
      const listed=(S.storefrontProducts||[]).map(item=>(S.catalogProducts||[]).find(product=>String(product.id)===String(item.product_id))).filter(Boolean);
      const catalog=(S.catalogProducts||[]).filter(product=>product.supplier_id&&product.approval_status==='approved');
      return `<section class="admin-view"><div class="local-demo-notice"><b>Dropshipper demo only</b> Product, stock, and order examples are preview-only and never change the live store.</div><span class="eyebrow">DROPSHIPPER PORTAL</span><div class="admin-heading"><div><h2>${escMp(S.store?.display_name||S.user.businessName)}</h2><p>Application approved · Manage a sample storefront.</p></div></div>${sellerInsights()}<section class="panel"><span class="eyebrow">SHARE YOUR STORE</span><h3>Storefront link</h3><p class="muted">A live store link is available after connecting Supabase.</p></section><section class="panel"><h3>Your submitted products</h3>${mine.map(product=>`<article class="inventory-item"><div class="inventory-product"><div class="inventory-thumb"><span>${escMp(product.e)}</span><img src="${escMp(product.img||'')}" alt="" onerror="this.remove()"></div><div><b>${escMp(product.n)}</b><small>${escMp(product.c)} · ${rs(product.p)} · ${escMp(statusLabel(product.approval_status))}</small></div></div><div class="inventory-colors">${product.colors.map(color=>`<label class="inventory-variant"><i style="--swatch:${escMp(color.hex)}"></i>${escMp(color.name)}<input type="number" min="0" value="${color.stock}" aria-label="${escMp(product.n)} ${escMp(color.name)} stock" onchange="marketplaceSetStock('${escMp(color.id)}',this.value)"><span>units</span></label>`).join('')}</div></article>`).join('')||'<p class="muted">No submitted demo products.</p>'}</section><section class="panel"><h3>Add a product</h3>${productForm('Add sample product')}</section><section class="panel"><h3>Products in your storefront</h3>${listed.map(product=>`<article class="inventory-item"><div><b>${escMp(product.n)}</b><small>Catalog price ${rs(product.p)} · Sample retail price ${rs(product.p+300)}</small></div></article>`).join('')||'<p class="muted">No demo storefront listings.</p>'}</section><section class="panel"><h3>Approved supplier catalog</h3>${catalog.map(product=>`<article class="inventory-item"><div><b>${escMp(product.n)}</b><small>${escMp(product.c)} · ${rs(product.p)}</small></div></article>`).join('')||'<p class="muted">No approved demo products.</p>'}<p>Connect Supabase to publish a live storefront and manage real orders.</p></section></section>`;
    }
    if(S.store?.active===false){
      const rejected=S.dropshipperApplication?.status==='rejected';
      return `<section class="account-view"><span class="eyebrow">DROPSHIPPER APPLICATION</span><h2>${escMp(S.store.display_name||S.user?.businessName||'Your storefront')}</h2><p>${rejected?'Your application was not approved. Please contact the store administrator.':'Your storefront is waiting for admin approval. Once approved, you can add products and share your store.'}</p>${contactPanel()}</section>`;
    }
    const catalog=(S.catalogProducts||[]).filter(product=>product.active!==false&&product.approval_status==='approved');
    const mine=(S.catalogProducts||[]).filter(product=>product.dropshipper_id===S.user?.id);
    const listed=new Map((S.storefrontProducts||[]).map(item=>[item.product_id,item]));
    let shareUrl='';
    if(S.store?.slug){
      const url=new URL(location.href);
      url.searchParams.set('store',S.store.slug);
      url.hash='';
      shareUrl=url.toString();
    }
    const storeProducts=[...listed.values()].map(item=>{
      const product=catalog.find(candidate=>candidate.id===item.product_id)||fromDatabaseProduct(item.products);
      return {item,product};
    });
    return `<section class="admin-view"><span class="eyebrow">DROPSHIPPER PORTAL</span><div class="admin-heading"><div><h2>${escMp(S.store?.display_name||'My storefront')}</h2><p>Build your store, submit your own products for review, or resell approved supplier products.</p></div></div>${sellerInsights()}${contactPanel()}<section class="panel"><span class="eyebrow">SHARE YOUR STORE</span><h3>Your storefront link</h3>${shareUrl?`<p><a href="${escMp(shareUrl)}" target="_blank" rel="noopener">${escMp(shareUrl)}</a></p>`:'<p class="muted">Your storefront link will appear here after setup.</p>'}</section><section class="panel"><h3>Your submitted products</h3>${mine.map(product=>`<article class="inventory-item"><div class="inventory-product"><div class="inventory-thumb"><span>${escMp(product.e)}</span><img src="${escMp(product.img||'')}" alt="" onerror="this.remove()"></div><div><b>${escMp(product.n)}</b><small>${escMp(product.c)} · ${rs(product.p)} · ${escMp(statusLabel(product.approval_status))}</small></div></div><div class="inventory-colors">${product.colors.map(color=>`<label class="inventory-variant"><i style="--swatch:${escMp(color.hex)}"></i>${escMp(color.name)}<input type="number" min="0" value="${color.stock}" aria-label="${escMp(product.n)} ${escMp(color.name)} stock" onchange="marketplaceSetStock('${escMp(color.id)}',this.value)"><span>units</span></label>`).join('')}</div></article>`).join('')||'<p class="muted">You have not submitted any products yet.</p>'}</section><section class="panel"><h3>Submit your own product</h3>${productForm('Submit for admin approval')}</section><section class="panel"><h3>Products in your storefront</h3>${storeProducts.map(({item,product})=>`<article class="inventory-item"><div class="inventory-product"><div class="inventory-thumb"><span>${escMp(product.e)}</span><img src="${escMp(product.img||'')}" alt="" onerror="this.remove()"></div><div><b>${escMp(product.n)}</b><small>Catalog price ${rs(product.basePrice||product.p)} · Store price ${rs(item.retail_price)}${supplierContact(product)}</small></div></div><div class="inventory-actions"><label>Retail price<input type="number" min="${product.basePrice||product.p}" value="${item.retail_price}" id="mp-price-${escMp(product.id)}"></label><button onclick="marketplacePublish('${escMp(product.id)}')">Save price</button><button class="g" onclick="marketplaceRemove('${escMp(product.id)}')">Remove</button></div></article>`).join('')||'<p class="muted">No products in your storefront yet.</p>'}</section><section class="panel"><h3>Add from the approved catalog</h3>${catalog.filter(product=>!listed.has(product.id)).map(product=>`<article class="inventory-item"><div class="inventory-product"><div class="inventory-thumb"><span>${escMp(product.e)}</span><img src="${escMp(product.img||'')}" alt="" onerror="this.remove()"></div><div><b>${escMp(product.n)}</b><small>${escMp(product.c)} · Catalog price ${rs(product.p)}${supplierContact(product)}</small></div></div><div class="inventory-actions"><label>Retail price<input type="number" min="${product.p}" value="${product.p}" id="mp-price-${escMp(product.id)}"></label><button onclick="marketplacePublish('${escMp(product.id)}')">Add to storefront</button></div></article>`).join('')||'<p class="muted">No other approved supplier products are available.</p>'}</section></section>`;
  }

  function adminExtras(){
    const admin=$mp('#m .admin-view');
    if(!admin)return;
    if(isLocalAdminDemo())admin.insertAdjacentHTML('afterbegin','<div class="local-demo-notice"><b>Local demo only</b> Changes are saved in this browser and do not update a live store.</div>');
    const addProductPanel=admin.querySelector('.add-product-panel');
    const productInventory=admin.querySelector('.inventory-panel');
    if(addProductPanel)addProductPanel.id='admin-add-product';
    if(productInventory)productInventory.id='admin-product-inventory';
    const pending=(S.catalogProducts||[]).filter(product=>(product.supplier_id||product.dropshipper_id)&&product.approval_status==='pending');
    const applications=S.dropshipperApplications||[];
    const supplierApplications=S.supplierApplications||[];
    const profiles=new Map((S.vendorProfiles||[]).map(profile=>[profile.id,profile]));
    const supplierApplicationPanel=`<section class="panel"><div class="panel-heading"><div><span class="eyebrow">SUPPLIER REVIEW</span><h3>Supplier applications</h3></div><span class="chart-caption">${supplierApplications.length} awaiting review</span></div>${supplierApplications.map(application=>{const profile=profiles.get(application.supplier_id);return `<article class="inventory-item"><div class="inventory-product"><div><b>${escMp(application.business_name||profile?.display_name||'New supplier')}</b><small>${escMp(application.email)} · ${escMp(profile?.phone_number||'No mobile number')} · Applied ${new Date(application.created_at).toLocaleDateString()}</small></div></div><div class="inventory-actions"><button onclick="marketplaceReviewSupplier('${escMp(application.supplier_id)}',true)">Approve supplier</button><button class="g" onclick="marketplaceReviewSupplier('${escMp(application.supplier_id)}',false)">Reject</button></div></article>`}).join('')||'<p class="muted">No supplier applications need review.</p>'}</section>`;
    const brandPanel=`<section class="panel brand-management-panel"><div class="panel-heading"><div><span class="eyebrow">BRAND STOREFRONTS</span><h3>Manage brand pages</h3></div><span class="chart-caption">${(S.brands||[]).length} brands</span></div><p>Edit each storefront's details, logo, cover image, and up to six featured products. Live pages show only that approved supplier's products.</p>${isLocalAdminDemo()?'<button class="g" onclick="marketplaceAddDemoBrand()">Add demo brand</button>':''}${(S.brands||[]).map(brand=>{const profile=profiles.get(brand.supplier_id),selectorId=escMp(brand.supplier_id),productSource=isLocalAdminDemo()&&!(S.catalogProducts||[]).length?S.products:S.catalogProducts||[],brandProducts=productSource.filter(product=>(brand.is_demo||product.supplier_id===brand.supplier_id)&&(isLocalAdminDemo()||product.active!==false&&product.approval_status==='approved')),featuredIds=(brand.featured_product_ids||[]).map(String);return `<article class="inventory-item brand-admin-item"><div class="inventory-product"><div><b>${escMp(brand.is_demo?'Sample brand · preview only':profile?.business_name||profile?.display_name||'Brand owner')}</b><small>${brand.is_demo?'Local demo brand':brand.active?'Public brand page':'Inactive until supplier approval'} · ${escMp(brand.slug)}</small></div></div><div class="inventory-actions brand-admin-fields"><label>Brand name<input id="mp-brand-name-${selectorId}" maxlength="100" value="${escMp(brand.display_name)}"></label><label>Page slug<input id="mp-brand-slug-${selectorId}" maxlength="80" pattern="[a-z0-9]+(-[a-z0-9]+)*" value="${escMp(brand.slug)}"></label><label class="brand-description-field">Description<textarea id="mp-brand-description-${selectorId}" maxlength="1000" rows="3">${escMp(brand.description||'')}</textarea></label><div class="brand-image-fields"><label>Logo (max 5 MB)<input type="file" accept="image/*" onchange="marketplaceUploadBrandImage('${selectorId}',this,'logo')">${brand.logo_url?`<img class="brand-admin-logo" src="${escMp(brand.logo_url)}" alt="Current brand logo" onerror="this.remove()">`:''}</label><label>Cover image (max 5 MB)<input type="file" accept="image/*" onchange="marketplaceUploadBrandImage('${selectorId}',this,'cover')">${brand.cover_image_url?`<img class="brand-admin-cover" src="${escMp(brand.cover_image_url)}" alt="Current brand cover" onerror="this.remove()">`:''}</label></div><fieldset class="brand-featured" id="mp-brand-featured-${selectorId}"><legend>Featured products (up to 6)</legend>${brandProducts.map(product=>`<label><input type="checkbox" value="${escMp(product.id)}" ${featuredIds.includes(String(product.id))?'checked':''}>${escMp(product.n)}</label>`).join('')||'<small class="muted">No approved products to feature yet.</small>'}</fieldset><button onclick="marketplaceSaveBrand('${selectorId}')">Save brand details</button>${brand.active?`<a class="g" href="/brand/${encodeURIComponent(brand.slug)}" target="_blank" rel="noopener">View page</a>`:''}</div></article>`}).join('')||'<p class="muted">Approve a supplier application to create its brand page.</p>'}</section>`;
    const applicationPanel=`<section class="panel"><div class="panel-heading"><div><span class="eyebrow">DROPSHIPPER REVIEW</span><h3>Store applications</h3></div><span class="chart-caption">${applications.length} awaiting review</span></div>${applications.map(application=>{const profile=profiles.get(application.dropshipper_id);return `<article class="inventory-item"><div class="inventory-product"><div><b>${escMp(application.business_name||'New storefront')}</b><small>${escMp(application.email)} · ${escMp(profile?.phone_number||'No mobile number')} · Applied ${new Date(application.created_at).toLocaleDateString()}</small></div></div><div class="inventory-actions"><button onclick="marketplaceReviewDropshipper('${escMp(application.dropshipper_id)}',true)">Approve store</button><button class="g" onclick="marketplaceReviewDropshipper('${escMp(application.dropshipper_id)}',false)">Reject</button></div></article>`}).join('')||'<p class="muted">No dropshipper applications need review.</p>'}</section>`;
    const reviewPanel=`<section class="panel"><div class="panel-heading"><div><span class="eyebrow">PRODUCT REVIEW</span><h3>Pending product approvals</h3></div><span class="chart-caption">${pending.length} pending</span></div>${pending.map(product=>{const owner=profiles.get(product.supplier_id||product.dropshipper_id);return `<article class="inventory-item"><div class="inventory-product"><div class="inventory-thumb"><span>${escMp(product.e)}</span><img src="${escMp(product.img||'')}" alt="" onerror="this.remove()"></div><div><b>${escMp(product.n)}</b><small>${escMp(owner?.business_name||owner?.display_name||'Seller')} · ${escMp(product.c)} · ${rs(product.p)} · ${product.colors.length} color options</small></div></div><div class="inventory-actions"><button onclick="marketplaceReview('${escMp(product.id)}',true)">Approve</button><button class="g" onclick="marketplaceReview('${escMp(product.id)}',false)">Reject</button></div></article>`}).join('')||'<p class="muted">No seller listings need review.</p>'}</section>`;
    const pointTotals=new Map();
    for(const award of S.customerPointAwards||[])pointTotals.set(award.customer_id,(pointTotals.get(award.customer_id)||0)+Number(award.points||0));
    const rewardsPanel=`<section class="panel"><div class="panel-heading"><div><span class="eyebrow">CUSTOMER REWARDS</span><h3>Award points</h3></div><span class="chart-caption">${(S.customerProfiles||[]).length} customer accounts</span></div><p>Manually award points and add a reason. Customers can see their balance; points are not redeemable discounts.</p>${(S.customerProfiles||[]).map(customer=>`<article class="inventory-item reward-customer"><div class="inventory-product"><div><b>${escMp(customer.display_name||'Customer')}</b><small>${customer.role==='dropshipper'?'Dropshipper':'Customer'} · ${pointTotals.get(customer.id)||0} points</small></div></div><div class="inventory-actions"><label>Points<input id="mp-award-points-${escMp(customer.id)}" type="number" min="1" max="100000" value="100" aria-label="Points to award ${escMp(customer.display_name||'customer')}"></label><label>Reason<input id="mp-award-reason-${escMp(customer.id)}" maxlength="200" placeholder="Offer or purchase reward" aria-label="Reason for points award"></label><button onclick="marketplaceAwardPoints('${escMp(customer.id)}')">Give points</button></div></article>`).join('')||'<p class="muted">Customer accounts will appear here.</p>'}</section>`;
    const reportPanel=supabaseClient&&!isLocalAdminDemo()?'<section class="panel"><div class="panel-heading"><div><span class="eyebrow">GOOGLE SHEETS REPORT</span><h3>Seller & catalogue export</h3></div></div><p>Download supplier, dropshipper, product, stock, and storefront-link records as CSV, then import the file into Google Sheets. Supabase remains the live database.</p><button onclick="marketplaceExportReport()">Download CSV report</button></section>':'';
    const bannerPanel=`<section class="panel"><div class="panel-heading"><div><span class="eyebrow">HOMEPAGE</span><h3>Banner image manager</h3></div><span class="chart-caption">3 horizontal slides · desktop + phone</span></div><div class="banner-editor">${[1,2,3].map(slot=>`<article class="banner-slot"><b>Banner ${slot}</b><div class="banner-previews"><div><span>Desktop</span><img src="${escMp(bannerUrl(slot))}" alt="Desktop banner ${slot}" onerror="this.remove()"></div><div><span>Phone</span><img class="banner-mobile-preview" src="${escMp(bannerUrl(slot,'mobile'))}" alt="Phone banner ${slot}" onerror="this.remove()"></div></div><label>Desktop image<input type="file" accept="image/*" aria-label="Replace desktop banner ${slot}" onchange="marketplaceUploadBanner(${slot},this,'desktop')"></label><label>Phone crop (optional)<input type="file" accept="image/*" aria-label="Replace phone crop for banner ${slot}" onchange="marketplaceUploadBanner(${slot},this,'mobile')"></label></article>`).join('')}</div><p class="muted">Each slide uses one horizontal photo on both screen sizes by default. Upload an optional phone crop only when you want a different photo. Replace every product photo in the Products, colors & images inventory below.</p></section>`;
    const inventory=admin.querySelector('.inventory-panel');
    if(inventory){
      inventory.insertAdjacentHTML('beforebegin',reportPanel+supplierApplicationPanel+brandPanel+applicationPanel+reviewPanel+rewardsPanel+bannerPanel);
      const brandManagement=admin.querySelector('.brand-management-panel');
      if(brandManagement&&addProductPanel){
        brandManagement.insertAdjacentElement('afterend',addProductPanel);
        if(productInventory)addProductPanel.insertAdjacentElement('afterend',productInventory);
      }
    }
    const panels=Array.from(admin.querySelectorAll(':scope > .panel'));
    if(panels.length){
      const links=panels.map((panel,index)=>{
        const id=`admin-section-${index+1}`;
        panel.id=id;
        const label=panel.querySelector('h3')?.textContent.trim()||`Section ${index+1}`;
        return `<a href="#${id}">${escMp(label)}</a>`;
      }).join('');
      admin.querySelector('.admin-heading')?.insertAdjacentHTML('afterend',`<nav class="admin-dashboard-nav" aria-label="Admin dashboard sections"><span class="eyebrow">JUMP TO SECTION</span><div>${links}</div></nav>`);
    }
  }

  function marketplaceGo(view){
    const required={admin:'admin',inventory:'admin',supplier:'supplier',dropshipper:'dropshipper'}[view];
    if((required&&S.user?.role!==required)||(view==='orders'&&(!S.user||!['customer','dropshipper','admin'].includes(S.user.role)))){
      toast('Sign in with an authorized account to open this page.');
      view='login';
    }
    if(!views[view])view='home';
    currentView=view;
    document.documentElement.lang=LANGUAGES.find(item=>item.code===language)?.locale||'en-IN';
    document.documentElement.dir=language==='ur'?'rtl':'ltr';
    $('#m').innerHTML=views[view]();
    document.querySelectorAll('.shop-tools select,#pc,#mp-product-category').forEach(select=>{
      if(select.matches('.shop-tools select')&&!Array.from(select.options).some(option=>option.value==='All'))return;
      if(!Array.from(select.options).some(option=>option.value==='Bags')){
        const option=document.createElement('option');
        option.value='Bags';
        option.textContent='Bags';
        select.append(option);
      }
    });
    document.querySelectorAll('.collection-links').forEach(links=>{
      if(!links.querySelector('[data-bags-link]')){
        links.insertAdjacentHTML('beforeend','<button class="g" data-bags-link onclick="go(\'bags\')">Bags</button>');
      }
    });
    if(view==='home'){
      const categoryGrid=$mp('#m .category-grid');
      const bagProduct=S.products.find(product=>product.c==='Bags');
      if(categoryGrid&&bagProduct)categoryGrid.insertAdjacentHTML('beforeend',categoryCard('Bags',bagProduct));
    }
    if(['home','shop','women','men','kids','shoes','bags','new','brand','brands'].includes(view)){
      if($mp('#g'))grid();
      if(view==='home')applyBanners();
      const adminLink=$mp('#m footer button[onclick*="admin"]');
      if(adminLink&&S.user?.role!=='admin')adminLink.remove();
    }
    if(view==='home'){
      const hero=$mp('#m .hero');
      if(hero)hero.insertAdjacentHTML('afterend',renderLeaderboard());
    }
    if(view==='admin')adminExtras();
    head();
    const portal=$mp('#portalb');
    if(portal)portal.onclick=()=>marketplaceGo(S.user?.role==='admin'?'admin':S.user?.role==='supplier'?'supplier':'dropshipper');
    applyTranslations($('#m'));
    observeScrollReveal($('#m'));
    window.scrollTo(0,0);
  }

  function openInventory(){marketplaceGo('inventory')}
  function backToAdmin(){marketplaceGo('admin')}

  async function loadStore(){
    await loadRemoteData();
    if(supabaseClient&&S.user&&['admin','supplier','dropshipper'].includes(S.user.role)){
      const {data:products,error:productsError}=await supabaseClient.from('products').select('*,product_variants(*)').order('created_at',{ascending:false});
      if(productsError)throw productsError;
      S.catalogProducts=products.map(fromDatabaseProduct);
    }else{
      S.catalogProducts=Array.isArray(S.products)?S.products.slice():[];
    }
    if(supabaseClient&&S.user?.role==='admin'){
      const {data:applications,error:applicationsError}=await supabaseClient.from('dropshipper_applications').select('dropshipper_id,email,business_name,status,created_at').eq('status','pending').order('created_at',{ascending:true});
      if(applicationsError)throw applicationsError;
      S.dropshipperApplications=applications;
      const {data:supplierApplications,error:supplierApplicationsError}=await supabaseClient.from('supplier_applications').select('supplier_id,email,business_name,status,created_at').eq('status','pending').order('created_at',{ascending:true});
      if(supplierApplicationsError)throw supplierApplicationsError;
      S.supplierApplications=supplierApplications;
      const {data:profiles,error:profilesError}=await supabaseClient.from('profiles').select('id,role,display_name,business_name,phone_number,created_at').in('role',['supplier','dropshipper']);
      if(profilesError)throw profilesError;
      S.vendorProfiles=profiles;
      const {data:brands,error:brandsError}=await supabaseClient.from('brands').select('supplier_id,display_name,slug,description,logo_url,cover_image_url,featured_product_ids,active').order('display_name');
      if(brandsError)throw brandsError;
      S.brands=brands;
      const {data:customers,error:customersError}=await supabaseClient.from('profiles').select('id,role,display_name,created_at').in('role',['customer','dropshipper']).order('created_at',{ascending:false});
      if(customersError)throw customersError;
      S.customerProfiles=customers;
      const {data:awards,error:awardsError}=await supabaseClient.from('customer_point_awards').select('customer_id,points,reason,created_at').order('created_at',{ascending:false});
      if(awardsError)throw awardsError;
      S.customerPointAwards=awards;
      const customerNames=new Map(customers.map(customer=>[customer.id,customer.display_name]));
      for(const order of S.orders)order.customerName=customerNames.get(order.name)||'Customer account';
    }else if(supabaseClient&&S.user?.role==='supplier'){
      const {data:application,error:applicationError}=await supabaseClient.from('supplier_applications').select('status').eq('supplier_id',S.user.id).maybeSingle();
      if(applicationError)throw applicationError;
      S.supplierApplication=application;
      if(application?.status==='approved'){
        const {data:orderLines,error:orderLinesError}=await supabaseClient.rpc('get_supplier_order_items');
        if(orderLinesError)throw orderLinesError;
        S.sellerOrderLines=orderLines||[];
      }else S.sellerOrderLines=[];
      S.customerPointAwards=[];
    }else if(supabaseClient&&S.user?.role==='dropshipper'){
      const {data:application,error:applicationError}=await supabaseClient.from('dropshipper_applications').select('status').eq('dropshipper_id',S.user.id).maybeSingle();
      if(applicationError)throw applicationError;
      S.dropshipperApplication=application;
      const {data:awards,error:awardsError}=await supabaseClient.from('customer_point_awards').select('customer_id,points,reason,created_at').eq('customer_id',S.user.id).order('created_at',{ascending:false});
      if(awardsError)throw awardsError;
      S.customerPointAwards=awards;
    }else if(supabaseClient&&S.user?.role==='customer'){
      const {data:awards,error:awardsError}=await supabaseClient.from('customer_point_awards').select('customer_id,points,reason,created_at').eq('customer_id',S.user.id).order('created_at',{ascending:false});
      if(awardsError)throw awardsError;
      S.customerPointAwards=awards;
    }else{
      S.dropshipperApplications=[];
      S.dropshipperApplication=null;
      S.supplierApplications=[];
      S.supplierApplication=null;
      S.vendorProfiles=[];
      S.customerProfiles=[];
      S.customerPointAwards=[];
    }
    S.storefrontProducts=(S.storefrontProducts||[]).filter(item=>item.products);
    if(S.user?.role==='admin'&&!isBrandEntry)S.products=S.catalogProducts;
    const storeKey=new URLSearchParams(location.search).get('store')||'';
    const previousStore=localStorage.getItem('nz_cart_store')||'';
    if(previousStore!==storeKey)S.cart=[];
    localStorage.setItem('nz_cart_store',storeKey);
    const validIds=new Set(S.products.map(product=>String(product.id)));
    S.cart=S.cart.filter(item=>validIds.has(String(item.id)));
    localStorage.setItem('nz_cart',JSON.stringify(S.cart));
    for(const order of S.orders){
      for(const line of order.lines||[]){
        line.category=S.catalogProducts.find(product=>product.id===line.id)?.c||'';
      }
    }
  }

  async function notifyPendingDropshipper(){
    if(!supabaseClient||S.user?.role!=='dropshipper'||S.dropshipperApplication?.status!=='pending')return;
    try{
      const {data,error}=await supabaseClient.functions.invoke('notify-dropshipper-application');
      if(error)throw error;
      if(data?.sent)toast('Your application was sent to the admin for review.');
    }catch(error){toast(`Your application is saved, but the admin email alert failed: ${error.message}`)}
  }

  async function submitAuth(){
    if(!supabaseClient)return toast('Supabase is not configured. Add its URL and public anon key to supabase-config.js.');
    if(isAdminEntry&&authMode==='signup')return toast('Admin accounts are created and assigned by the project owner in Supabase.');
    const email=$mp('#mp-email').value.trim(),password=$mp('#mp-password').value;
    if(!email||password.length<8)return toast('Enter a valid email and a password of at least 8 characters.');
    try{
      if(authMode==='signup'){
        const name=$mp('#mp-name').value.trim(),role=$mp('#mp-role').value,businessName=$mp('#mp-business').value.trim(),phone=$mp('#mp-phone').value.trim();
        if(!name)return toast('Enter your name.');
        if(!['customer','dropshipper','supplier'].includes(role))return toast('Choose a valid account type.');
        if(role!=='customer'&&!businessName)return toast('Enter your business or store name.');
        if(role!=='customer'&&!validMobile(phone))return toast('Enter a mobile number with 8 to 15 digits.');
        if(role==='supplier'&&!phone.startsWith('+'))return toast('Suppliers must include + and their country code for WhatsApp.');
        const {data,error}=await supabaseClient.auth.signUp({email,password,options:{data:{display_name:name,account_type:role,business_name:businessName,store_slug:businessName,phone_number:phone}}});
        if(error)throw error;
        if(!data.session){toast('Check your email to confirm the account, then log in.');return}
      }else{
        const {error}=await supabaseClient.auth.signInWithPassword({email,password});
        if(error)throw error;
      }
      await loadStore();
      await notifyPendingDropshipper();
      marketplaceGo(postAuthView());
      if(isAdminEntry&&S.user?.role!=='admin')toast('This account does not have admin access.');
    }catch(error){toast(`Sign-in failed: ${error.message}`)}
  }

  function validMobile(value){
    const digits=String(value||'').replace(/\D/g,'');
    return digits.length>=8&&digits.length<=15;
  }

  async function saveContact(){
    if(!supabaseClient||!['supplier','dropshipper'].includes(S.user?.role))return toast('Sign in as a supplier or dropshipper to update your mobile number.');
    const phone=$mp('#mp-contact-phone')?.value.trim()||'';
    if(!validMobile(phone))return toast('Enter a mobile number with 8 to 15 digits.');
    if(S.user.role==='supplier'&&!phone.startsWith('+'))return toast('Suppliers must include + and their country code for WhatsApp.');
    const {error}=await supabaseClient.from('profiles').update({phone_number:phone}).eq('id',S.user.id);
    if(error)return toast(`Mobile number could not be saved: ${error.message}`);
    S.user.phone=phone;
    await loadStore();
    marketplaceGo(currentView);
    toast('Business contact updated.');
  }

  async function exportMarketplaceReport(){
    if(!supabaseClient||S.user?.role!=='admin')return toast('Only an authenticated admin can export seller reports.');
    try{
      const results=await Promise.all([
        supabaseClient.from('profiles').select('id,role,display_name,business_name,phone_number,created_at').in('role',['supplier','dropshipper']),
        supabaseClient.from('dropshipper_stores').select('dropshipper_id,slug,display_name,active,created_at'),
        supabaseClient.from('dropshipper_applications').select('dropshipper_id,email,business_name,status,created_at,reviewed_at'),
        supabaseClient.from('products').select('id,name,category,price,approval_status,active,supplier_id,dropshipper_id,created_at,product_variants(color,stock)'),
        supabaseClient.from('storefront_products').select('dropshipper_id,product_id,retail_price,active,products(name,category,supplier_id),dropshipper_stores(display_name,slug)')
      ]);
      for(const result of results)if(result.error)throw result.error;
      const [profiles,stores,applications,products,storefrontProducts]=results.map(result=>result.data||[]);
      const profileById=new Map(profiles.map(profile=>[profile.id,profile]));
      const storeByOwner=new Map(stores.map(store=>[store.dropshipper_id,store]));
      const applicationByOwner=new Map(applications.map(application=>[application.dropshipper_id,application]));
      const columns=['record_type','user_id','account_role','display_name','business_name','phone_number','email','store_slug','store_status','application_status','product_id','product_name','category','base_price','approval_status','product_active','color','stock','retail_price','storefront_active','supplier_id','supplier_name','supplier_business','supplier_phone','created_at'];
      const rows=[];
      const accountRow=(profile,recordType)=>({
        record_type:recordType,
        user_id:profile?.id||'',
        account_role:profile?.role||'',
        display_name:profile?.display_name||'',
        business_name:profile?.business_name||'',
        phone_number:profile?.phone_number||'',
        created_at:profile?.created_at||''
      });
      for(const profile of profiles){
        const row=accountRow(profile,'seller');
        const store=storeByOwner.get(profile.id);
        const application=applicationByOwner.get(profile.id);
        const applicant=application||{};
        Object.assign(row,{
          email:applicant.email||'',
          store_slug:store?.slug||'',
          store_status:store?(store.active?'active':'inactive'):'',
          application_status:applicant.status||''
        });
        rows.push(row);
      }
      for(const product of products){
        const ownerId=product.supplier_id||product.dropshipper_id||'';
        const owner=profileById.get(ownerId);
        const variants=product.product_variants?.length?product.product_variants:[{}];
        for(const variant of variants){
          rows.push({
            ...accountRow(owner,'product_submission'),
            product_id:product.id,
            product_name:product.name,
            category:product.category,
            base_price:product.price,
            approval_status:product.approval_status,
            product_active:product.active,
            color:variant.color||'',
            stock:variant.stock??'',
            supplier_id:product.supplier_id||'',
            supplier_name:product.supplier_id?owner?.display_name||'':'',
            supplier_business:product.supplier_id?owner?.business_name||'':'',
            supplier_phone:product.supplier_id?owner?.phone_number||'':'',
            created_at:product.created_at
          });
        }
      }
      for(const listing of storefrontProducts){
        const dropshipper=profileById.get(listing.dropshipper_id);
        const supplierId=listing.products?.supplier_id||'';
        const supplier=profileById.get(supplierId);
        const store=storeByOwner.get(listing.dropshipper_id);
        rows.push({
          ...accountRow(dropshipper,'storefront_product'),
          store_slug:store?.slug||listing.dropshipper_stores?.slug||'',
          store_status:store?(store.active?'active':'inactive'):'',
          product_id:listing.product_id,
          product_name:listing.products?.name||'',
          category:listing.products?.category||'',
          supplier_id:supplierId,
          supplier_name:supplier?.display_name||'',
          supplier_business:supplier?.business_name||'',
          supplier_phone:supplier?.phone_number||'',
          retail_price:listing.retail_price,
          storefront_active:listing.active
        });
      }
      for(const application of applications){
        rows.push({
          ...accountRow(profileById.get(application.dropshipper_id),'store_application'),
          email:application.email,
          business_name:application.business_name,
          application_status:application.status,
          created_at:application.created_at
        });
      }
      const csvCell=value=>{
        let text=String(value??'');
        if(/^\s*[=+\-@\t\r]/.test(text))text=`'${text}`;
        return `"${text.replace(/"/g,'""')}"`;
      };
      const csv=[columns,...rows.map(row=>columns.map(column=>row[column]??''))].map(row=>row.map(csvCell).join(',')).join('\r\n');
      const blob=new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'});
      const url=URL.createObjectURL(blob),link=document.createElement('a');
      link.href=url;
      link.download=`nimozi-seller-report-${new Date().toISOString().slice(0,10)}.csv`;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
      toast('Report downloaded. Import the CSV into Google Sheets.');
    }catch(error){toast(`Seller report could not be exported: ${error.message}`)}
  }

  function startLocalSellerDemo(role){
    if(!isAdminEntry||!['supplier','dropshipper'].includes(role))return toast('Seller dashboard previews are available from admin.html.');
    const userId=`local-demo-${role}`;
    const demoProduct=(source,id,owner,approval='approved')=>({
      ...source,
      id,
      supplier_id:owner==='supplier'?userId:owner==='catalog'?'local-demo-supplier':null,
      dropshipper_id:owner==='dropshipper'?userId:null,
      approval_status:approval,
      active:approval==='approved',
      colors:source.colors.map((color,index)=>({...color,id:`${id}-variant-${index}`}))
    });
    const samples=S.products.slice(0,3);
    if(samples.length<3)return toast('Sample products are unavailable for this demo.');
    S.user={
      id:userId,
      n:role==='supplier'?'Demo Supplier':'Demo Dropshipper',
      e:`${role}@demo.local`,
      role,
      businessName:role==='supplier'?'Demo Clothing Supply':'Demo Style Store',
      phone:'+919876543210'
    };
    S.catalogProducts=role==='supplier'
      ?[demoProduct(samples[0],'demo-supplier-approved','supplier','approved'),demoProduct(samples[1],'demo-supplier-pending','supplier','pending')]
      :[
        demoProduct(samples[0],'demo-catalog-approved','catalog','approved'),
        demoProduct(samples[1],'demo-catalog-approved-2','catalog','approved'),
        demoProduct(samples[2],'demo-dropshipper-pending','dropshipper','pending')
      ];
    S.supplierApplication=role==='supplier'?{status:'approved'}:null;
    S.dropshipperApplication=role==='dropshipper'?{status:'approved'}:null;
    S.store=role==='dropshipper'?{dropshipper_id:userId,slug:'demo-style-store',display_name:'Demo Style Store',active:true}:null;
    S.storefrontProducts=role==='dropshipper'
      ?[{product_id:S.catalogProducts[0].id,retail_price:S.catalogProducts[0].p+300,active:true,products:S.catalogProducts[0]}]
      :[];
    const sampleNow=Date.now();
    if(role==='supplier'){
      const product=S.catalogProducts[0];
      S.sellerOrderLines=[
        {order_id:'demo-order-1042',created_at:new Date(sampleNow-86400000).toISOString(),order_status:'shipped',product_name:product.n,color:product.colors[0].name,quantity:2,unit_price:product.p},
        {order_id:'demo-order-1042',created_at:new Date(sampleNow-86400000).toISOString(),order_status:'shipped',product_name:product.n,color:product.colors[1].name,quantity:1,unit_price:product.p},
        {order_id:'demo-order-1041',created_at:new Date(sampleNow-3*86400000).toISOString(),order_status:'delivered',product_name:product.n,color:product.colors[0].name,quantity:1,unit_price:product.p}
      ];
      S.orders=[];
    }else{
      S.sellerOrderLines=[];
      const product=S.catalogProducts[0],listedPrice=product.p+300;
      S.orders=[
        {id:'demo-order-2031',created_at:new Date(sampleNow-3600000).toISOString(),status:'placed',s:0,t:listedPrice*2,lines:[{id:product.id,name:product.n,color:product.colors[0].name,q:2,p:listedPrice}]},
        {id:'demo-order-2028',created_at:new Date(sampleNow-2*86400000).toISOString(),status:'delivered',s:3,t:listedPrice,lines:[{id:product.id,name:product.n,color:product.colors[1].name,q:1,p:listedPrice}]}
      ];
    }
    S.customerPointAwards=[];
    marketplaceGo(role);
  }

  async function marketplaceSignOut(){
    if(isLocalDemoUser()){
      S.user=null;S.orders=[];S.store=null;S.catalogProducts=[];S.storefrontProducts=[];
      save();
      if(supabaseClient){
        try{await loadStore();marketplaceGo(postAuthView())}
        catch(error){toast(`Could not restore your account: ${error.message}`)}
      }else marketplaceGo(defaultView());
      return;
    }
    if(!supabaseClient)return;
    const {error}=await supabaseClient.auth.signOut();
    if(error)return toast(`Could not sign out: ${error.message}`);
    S.user=null;S.orders=[];S.store=null;
    marketplaceGo(isBrandEntry?'brand':isAdminEntry?'login':'home');
  }

  async function checkout(){
    if(!supabaseClient||!S.user)return marketplaceGo('login');
    if(!['customer','dropshipper'].includes(S.user.role))return toast('Only customer or dropshipper accounts can place orders.');
    const address=$mp('#mp-address').value.trim();
    if(!address)return toast('Enter a delivery address.');
    const lines=cartItems();
    if(!lines.length)return toast('Your bag is empty.');
    const dropshipperId=new URLSearchParams(location.search).has('store')?S.store?.dropshipper_id||null:null;
    const {error}=await supabaseClient.rpc('place_order',{p_shipping_address:address,p_payment_method:$mp('#mp-payment').value,p_lines:lines.map(item=>({variant_id:item.variantId,quantity:item.q})),p_dropshipper_id:dropshipperId});
    if(error)return toast(`Order could not be placed: ${error.message}`);
    S.cart=[];localStorage.setItem('nz_cart','[]');
    await loadStore();
    marketplaceGo('orders');
    toast('Order placed.');
  }

  async function setStock(variantId,colorOrValue,value){
    const stock=Number(value===undefined?colorOrValue:value);
    if(!Number.isInteger(stock)||stock<0)return toast('Enter a valid non-negative stock count.');
    if(isLocalAdminDemo()){
      const product=S.products.find(item=>String(item.id)===String(variantId)||item.colors.some(color=>String(color.id)===String(variantId)));
      const color=product?.colors.find(item=>value===undefined?String(item.id)===String(variantId):item.name===colorOrValue);
      if(!product||!color)return toast('Product color could not be found.');
      color.stock=stock;
      if(save()){marketplaceGo(currentView);toast('Local demo inventory updated.')}
      return;
    }
    if(isLocalDemoUser()&&['supplier','dropshipper'].includes(S.user?.role)){
      const owns=product=>S.user.role==='supplier'?product.supplier_id===S.user.id:product.dropshipper_id===S.user.id;
      const product=(S.catalogProducts||[]).find(item=>owns(item)&&item.colors.some(color=>String(color.id)===String(variantId)));
      const color=product?.colors.find(item=>String(item.id)===String(variantId));
      if(!product||!color)return toast('Your product color could not be found.');
      const previous=color.stock;
      color.stock=stock;
      if(save()){marketplaceGo(currentView);toast('Sample inventory updated in this browser.')}
      else color.stock=previous;
      return;
    }
    const {error}=await supabaseClient.from('product_variants').update({stock}).eq('id',variantId);
    if(error)return toast(`Stock could not be updated: ${error.message}`);
    await loadStore();marketplaceGo(currentView);toast('Inventory updated.');
  }

  async function addProduct(){
    const role=S.user?.role;
    if(isLocalAdminDemo()){
      const name=$mp('#mp-product-name')?.value.trim(),price=Number($mp('#mp-product-price')?.value),category=$mp('#mp-product-category')?.value,stock=Number($mp('#mp-product-stock')?.value),isNew=$mp('#mp-product-new')?.checked,file=$mp('#mp-product-image')?.files[0];
      const colors=[...new Set(($mp('#mp-product-colors')?.value||'').split(',').map(color=>color.trim()).filter(Boolean))];
      if(!name||!Number.isInteger(price)||price<1||!Number.isInteger(stock)||stock<0||!colors.length)return toast('Enter a name, positive price, colors, and non-negative stock.');
      if(colors.some(color=>!Object.prototype.hasOwnProperty.call(palette,color)))return toast(`Use supported color names: ${Object.keys(palette).join(', ')}`);
      const product=P(Date.now(),name,category,price,'🛍️',isNew?1:0,stock,colors);
      const saveProduct=image=>{
        if(image){product.img=image;product.artImage=false}
        S.products.push(product);
        if(save()){marketplaceGo('admin');toast('Product added to the local demo.')}
        else S.products.pop();
      };
      if(file){
        if(!file.type.startsWith('image/')||file.size>5*1024*1024)return toast('Choose an image smaller than 5 MB.');
        return readImage(file,saveProduct);
      }
      return saveProduct('');
    }
    if(isLocalDemoUser()&&['supplier','dropshipper'].includes(role)){
      const name=$mp('#mp-product-name')?.value.trim(),price=Number($mp('#mp-product-price')?.value),category=$mp('#mp-product-category')?.value,stock=Number($mp('#mp-product-stock')?.value),isNew=$mp('#mp-product-new')?.checked,file=$mp('#mp-product-image')?.files[0];
      const colors=[...new Set(($mp('#mp-product-colors')?.value||'').split(',').map(color=>color.trim()).filter(Boolean))];
      if(!name||!Number.isInteger(price)||price<1||!Number.isInteger(stock)||stock<0||!colors.length)return toast('Enter a name, positive price, colors, and non-negative stock.');
      if(colors.some(color=>!Object.prototype.hasOwnProperty.call(palette,color)))return toast(`Use supported color names: ${Object.keys(palette).join(', ')}`);
      if(file&&(!file.type.startsWith('image/')||file.size>5*1024*1024))return toast('Choose an image smaller than 5 MB.');
      const id=`local-${role}-${Date.now()}`;
      const product=P(id,name,category,price,'🛍️',isNew?1:0,stock,colors);
      product.id=id;
      product.supplier_id=role==='supplier'?S.user.id:null;
      product.dropshipper_id=role==='dropshipper'?S.user.id:null;
      product.approval_status='pending';
      product.active=false;
      product.colors=product.colors.map((color,index)=>({...color,id:`${id}-variant-${index}`}));
      const saveProduct=image=>{
        if(image){product.img=image;product.artImage=false}
        const previous=S.catalogProducts;
        S.catalogProducts=[product,...(S.catalogProducts||[])];
        if(save()){marketplaceGo(role);toast('Sample product added; it is pending only in this demo.')}
        else S.catalogProducts=previous;
      };
      if(file)return readImage(file,saveProduct);
      return saveProduct('');
    }
    if(!supabaseClient||!['admin','supplier','dropshipper'].includes(role))return toast('Sign in with a seller or admin account to add products.');
    const field=(modern,legacy)=>$mp(`#${modern}`)||$mp(`#${legacy}`);
    const name=field('mp-product-name','pn').value.trim(),price=Number(field('mp-product-price','pp').value),category=field('mp-product-category','pc').value,stock=Number(field('mp-product-stock','pstock').value),isNew=field('mp-product-new','pnew').checked,file=field('mp-product-image','pimage').files[0];
    const colors=[...new Set(field('mp-product-colors','pcolors').value.split(',').map(value=>value.trim()).filter(Boolean))];
    if(!name||!Number.isInteger(price)||price<1||!Number.isInteger(stock)||stock<0||!colors.length)return toast('Enter a name, positive price, colors, and non-negative stock.');
    if(colors.some(color=>!Object.prototype.hasOwnProperty.call(palette,color)))return toast(`Use supported color names: ${Object.keys(palette).join(', ')}`);
    if(file&&(!file.type.startsWith('image/')||file.size>5*1024*1024))return toast('Choose an image smaller than 5 MB.');
    try{
      const rpc=role==='supplier'?'submit_supplier_product':role==='dropshipper'?'submit_dropshipper_product':'create_catalog_product';
      const {data:id,error}=await supabaseClient.rpc(rpc,{p_name:name,p_category:category,p_price:price,p_description:'',p_is_new:isNew,p_variants:colors.map(color=>({color,hex:palette[color],stock}))});
      if(error)throw error;
      if(file){
        const extension=(file.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'')||'jpg';
        const path=['supplier','dropshipper'].includes(role)?`${S.user.id}/${id}/product.${extension}`:`${id}/product.${extension}`;
        const {error:uploadError}=await supabaseClient.storage.from('product-images').upload(path,file,{contentType:file.type,upsert:true});
        if(uploadError)throw uploadError;
        const imageUrl=supabaseClient.storage.from('product-images').getPublicUrl(path).data.publicUrl;
        const {error:updateError}=await supabaseClient.from('products').update({image_url:imageUrl}).eq('id',id);
        if(updateError)throw updateError;
      }
      await loadStore();marketplaceGo(role==='supplier'?'supplier':role==='dropshipper'?'dropshipper':'admin');
      toast(role==='admin'?'Product added.':'Product sent for admin approval.');
    }catch(error){toast(`Product could not be saved: ${error.message}`)}
  }

  async function addProductColor(id){
    if(!isLocalAdminDemo()&&(!supabaseClient||S.user?.role!=='admin'))return toast('Only an authenticated admin can add product colors.');
    const field=$mp(`#color-option-${CSS.escape(String(id))}`),color=field?.value;
    if(!color||!Object.prototype.hasOwnProperty.call(palette,color))return toast('Choose a supported color.');
    const product=S.products.find(item=>String(item.id)===String(id));
    if(!product)return toast('Product could not be found.');
    if(product.colors.some(option=>option.name===color))return toast(`${color} is already available for this product.`);
    if(isLocalAdminDemo()){
      product.colors.push({name:color,hex:palette[color],stock:0});
      if(save()){marketplaceGo('admin');toast(`${color} added to the local demo. Set its stock in inventory.`)}
      else product.colors.pop();
      return;
    }
    try{
      const {error}=await supabaseClient.from('product_variants').insert({product_id:id,color,hex:palette[color],stock:0});
      if(error)throw error;
      await loadStore();marketplaceGo('admin');toast(`${color} added. Set its stock in inventory.`);
    }catch(error){toast(`Color could not be added: ${error.message}`)}
  }

  async function removeProduct(id){
    if(isLocalAdminDemo()){
      const oldProducts=S.products,oldCart=S.cart;
      S.products=S.products.filter(product=>String(product.id)!==String(id));
      S.cart=S.cart.filter(item=>String(item.id)!==String(id));
      if(save()){marketplaceGo(currentView);toast('Product removed from the local demo.')}
      else{S.products=oldProducts;S.cart=oldCart}
      return;
    }
    const {error}=await supabaseClient.from('products').update({active:false}).eq('id',id);
    if(error)return toast(`Product could not be removed: ${error.message}`);
    await loadStore();marketplaceGo(currentView);
  }

  async function setProductPhoto(id,input){
    const file=input.files[0];
    if(!file)return;
    if(isLocalAdminDemo()){
      if(!file.type.startsWith('image/')||file.size>5*1024*1024)return toast('Choose an image smaller than 5 MB.');
      return readImage(file,image=>{
        const product=S.products.find(item=>String(item.id)===String(id));
        if(!product)return toast('Product could not be found.');
        const oldImage=product.img,oldArt=product.artImage;
        product.img=image;product.artImage=false;
        if(save()){marketplaceGo('admin');toast('Product photo saved in the local demo.')}
        else{product.img=oldImage;product.artImage=oldArt}
      });
    }
    if(!supabaseClient||!['admin','supplier','dropshipper'].includes(S.user?.role))return toast('Sign in with a seller or admin account to change product photos.');
    if(!file.type.startsWith('image/')||file.size>5*1024*1024)return toast('Choose an image smaller than 5 MB.');
    try{
      const extension=(file.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'')||'jpg';
      const path=['supplier','dropshipper'].includes(S.user.role)?`${S.user.id}/${id}/product.${extension}`:`${id}/product.${extension}`;
      const {error:uploadError}=await supabaseClient.storage.from('product-images').upload(path,file,{contentType:file.type,upsert:true});
      if(uploadError)throw uploadError;
      const imageUrl=supabaseClient.storage.from('product-images').getPublicUrl(path).data.publicUrl;
      const {error:updateError}=await supabaseClient.from('products').update({image_url:imageUrl}).eq('id',id);
      if(updateError)throw updateError;
      await loadStore();marketplaceGo(S.user.role==='supplier'?'supplier':'admin');toast('Product photo updated.');
    }catch(error){toast(`Product photo could not be updated: ${error.message}`)}
  }

  async function reviewProduct(id,approved){
    const {error}=await supabaseClient.rpc('review_supplier_product',{p_product_id:id,p_approved:approved});
    if(error)return toast(`Review could not be saved: ${error.message}`);
    await loadStore();marketplaceGo('admin');toast(approved?'Supplier product approved.':'Supplier product rejected.');
  }

  async function reviewDropshipperApplication(id,approved){
    if(!supabaseClient||S.user?.role!=='admin')return toast('Only an authenticated admin can review storefront applications.');
    try{
      const {error}=await supabaseClient.rpc('review_dropshipper_application',{p_dropshipper_id:id,p_approved:approved});
      if(error)throw error;
      await loadStore();marketplaceGo('admin');
      toast(approved?'Dropshipper storefront approved.':'Dropshipper application rejected.');
    }catch(error){toast(`Storefront review could not be saved: ${error.message}`)}
  }

  async function changeOrderStatus(id){
    const order=S.orders.find(item=>String(item.id)===String(id));
    if(!order||order.s>=3)return;
    if(isLocalAdminDemo()){
      const status=STEPS[order.s+1];
      order.status=status;order.s++;
      for(const line of order.lines||[]){line.status=status;line.s=order.s}
      if(save()){marketplaceGo('admin');toast('Sample order status updated in this browser.')}
      return;
    }
    try{
      const {error}=await supabaseClient.rpc('update_admin_order_status',{p_order_id:id,p_status:STEPS[order.s+1]});
      if(error)throw error;
      await loadStore();marketplaceGo('admin');
    }catch(error){toast(`Order status could not be updated: ${error.message}`)}
  }

  async function advanceSupplierOrderStatus(id,status){
    if(isLocalDemoUser()&&S.user?.role==='supplier'){
      const lines=(S.sellerOrderLines||[]).filter(line=>String(line.order_id)===String(id));
      const current=Math.min(...lines.map(line=>STEPS.indexOf(line.order_status)));
      if(!lines.length||STEPS[current+1]!==status)return toast('This sample order can only move to the next fulfillment step.');
      for(const line of lines)if(STEPS.indexOf(line.order_status)<STEPS.indexOf(status))line.order_status=status;
      if(save()){marketplaceGo('supplier');toast('Sample order status updated in this browser.')}
      return;
    }
    if(!supabaseClient||S.user?.role!=='supplier')return toast('Only an authenticated supplier can update brand order status.');
    if(!STEPS.includes(status))return toast('Choose a valid order status.');
    try{
      const {error}=await supabaseClient.rpc('advance_supplier_order_status',{p_order_id:id,p_status:status});
      if(error)throw error;
      await loadStore();marketplaceGo('supplier');toast('Your order items moved to the next fulfillment step.');
    }catch(error){toast(`Order status could not be updated: ${error.message}`)}
  }

  async function uploadBanner(slot,input,device='desktop'){
    const file=input.files[0];
    if(!file)return;
    if(!['desktop','mobile'].includes(device))return toast('Choose a valid banner display size.');
    if(!file.type.startsWith('image/')||file.size>5*1024*1024)return toast('Choose an image smaller than 5 MB.');
    if(isLocalAdminDemo()){
      return readImage(file,imageUrl=>{
        const current=S.banners?.find(item=>Number(item.slot)===slot);
        const currentMobile=current?.mobile_image_url&&current.mobile_image_url!=='images/hero-mobile.jpg'?current.mobile_image_url:'';
        const banner={
          slot,
          image_url:device==='desktop'?imageUrl:(current?.image_url||defaultBannerUrl(slot)),
          mobile_image_url:device==='mobile'?imageUrl:(currentMobile||(device==='desktop'?imageUrl:(current?.image_url||defaultBannerUrl(slot)))),
          alt_text:current?.alt_text||`Homepage banner ${slot}`
        };
        const oldBanners=S.banners;
        S.banners=[...(oldBanners||[]).filter(item=>Number(item.slot)!==slot),banner];
        if(save()){marketplaceGo('admin');toast(`${device==='mobile'?'Phone':'Desktop'} banner saved in the local demo.`)}
        else S.banners=oldBanners;
      });
    }
    if(!supabaseClient||S.user?.role!=='admin')return toast('Only an authenticated admin can change homepage banners.');
    try{
      const extension=file.name.split('.').pop()?.toLowerCase()||'jpg',path=`hero/${slot}-${device}-${Date.now()}.${extension}`;
      const {error:uploadError}=await supabaseClient.storage.from('banner-images').upload(path,file,{contentType:file.type,upsert:true});
      if(uploadError)throw uploadError;
      const imageUrl=supabaseClient.storage.from('banner-images').getPublicUrl(path).data.publicUrl;
      const current=S.banners?.find(item=>Number(item.slot)===slot);
      const currentMobile=current?.mobile_image_url&&current.mobile_image_url!=='images/hero-mobile.jpg'?current.mobile_image_url:'';
      const banner={
        slot,
        image_url:device==='desktop'?imageUrl:(current?.image_url||defaultBannerUrl(slot)),
        mobile_image_url:device==='mobile'?imageUrl:(currentMobile||(device==='desktop'?imageUrl:(current?.image_url||defaultBannerUrl(slot)))),
        alt_text:current?.alt_text||`Homepage banner ${slot}`
      };
      const {error:saveError}=await supabaseClient.from('store_banners').upsert(banner,{onConflict:'slot'});
      if(saveError)throw saveError;
      await loadStore();marketplaceGo('admin');toast(`${device==='mobile'?'Mobile':'Desktop'} banner ${slot} updated.`);
    }catch(error){toast(`Banner could not be updated: ${error.message}`)}
  }

  async function publishProduct(id){
    const price=Number($mp(`#mp-price-${CSS.escape(id)}`)?.value);
    if(!Number.isInteger(price)||price<1)return toast('Enter a valid retail price.');
    const {error}=await supabaseClient.rpc('publish_storefront_product',{p_product_id:id,p_retail_price:price});
    if(error)return toast(`Storefront product could not be saved: ${error.message}`);
    await loadStore();marketplaceGo('dropshipper');toast('Storefront updated.');
  }

  async function removeStoreProduct(id){
    const {error}=await supabaseClient.from('storefront_products').delete().eq('product_id',id).eq('dropshipper_id',S.user.id);
    if(error)return toast(`Storefront product could not be removed: ${error.message}`);
    await loadStore();marketplaceGo('dropshipper');
  }

  window.go=marketplaceGo;
  window.adminExtras=adminExtras;
  window.login=submitAuth;
  window.add=(id,button)=>{
    const product=S.products.find(item=>String(item.id)===String(id));
    const color=picked[id]||product?.colors[0]?.name;
    const selected=product?.colors.find(item=>item.name===color);
    if(!product||!selected)return;
    const existing=S.cart.find(item=>String(item.id)===String(id)&&item.color===color);
    if(selected.stock<1||existing?.q>=selected.stock)return toast('No more stock is available in this color.');
    existing?existing.q++:S.cart.push({id:String(id),q:1,color});
    localStorage.setItem('nz_cart',JSON.stringify(S.cart));localStorage.setItem('nz_cart_store',new URLSearchParams(location.search).get('store')||'');head();toast(`${product.n} · ${color} added to bag.`);
    if(button&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const from=button.getBoundingClientRect(),to=$mp('#cartb').getBoundingClientRect(),flight=document.createElement('div');
      flight.className='bag-flight';flight.style.left=`${from.x+from.width/2}px`;flight.style.top=`${from.y}px`;document.body.append(flight);
      flight.animate([{opacity:1,transform:'translate(0,0) scale(1)'},{opacity:0,transform:`translate(${to.x-from.x}px,${to.y-from.y}px) scale(.25)`}],{duration:560,easing:'ease-in'}).onfinish=()=>flight.remove();
    }
  };
  window.qty=(id,color,change)=>{
    const line=S.cart.find(item=>String(item.id)===String(id)&&item.color===color),product=S.products.find(item=>String(item.id)===String(id));
    const selected=product?.colors.find(item=>item.name===color);
    if(!line||!selected)return;
    if(change>0&&line.q>=selected.stock)return toast('No more stock is available in this color.');
    line.q+=change;S.cart=S.cart.filter(item=>item.q>0);localStorage.setItem('nz_cart',JSON.stringify(S.cart));marketplaceGo('cart');
  };
  window.order=checkout;
  window.selectProduct=id=>{
    if(!S.products.some(product=>String(product.id)===String(id)))return;
    currentProductId=id;
    marketplaceGo('product');
  };
  window.marketplaceDetailColor=(id,color)=>{
    picked[id]=color;
    const product=S.products.find(item=>String(item.id)===String(id)),selected=product?.colors.find(item=>item.name===color);
    if(!selected)return;
    const copy=$('#product-dialog .detail-copy');
    copy.querySelector('.stock-note').textContent=selected.stock>0?`${selected.stock} available`:'Currently sold out';
    copy.querySelector('button').disabled=selected.stock<1;
    copy.querySelector('button').setAttribute('onclick',`add('${escMp(id)}',this);closeProduct()`);
  };
  window.marketplaceSubmitAuth=submitAuth;
  window.marketplaceSaveContact=saveContact;
  window.marketplaceExportReport=exportMarketplaceReport;
  window.marketplaceToggleAuth=()=>{authMode=authMode==='signup'?'login':'signup';marketplaceGo('login');window.marketplaceRoleChanged()};
  window.marketplaceRoleChanged=()=>{
    const role=$mp('#mp-role')?.value,businessField=$mp('#mp-business-field'),businessInput=$mp('#mp-business'),phoneField=$mp('#mp-phone-field'),phoneInput=$mp('#mp-phone');
    if(businessField&&businessInput){businessField.hidden=role==='customer';businessInput.required=authMode==='signup'&&role!=='customer'}
    if(phoneField&&phoneInput){phoneField.hidden=role==='customer';phoneInput.required=authMode==='signup'&&role!=='customer'}
  };
  window.marketplaceSignOut=marketplaceSignOut;
  window.marketplaceLocalSupplierDemo=()=>startLocalSellerDemo('supplier');
  window.marketplaceLocalDropshipperDemo=()=>startLocalSellerDemo('dropshipper');
  window.marketplaceCheckout=checkout;
  window.marketplaceAddProduct=addProduct;
  window.addColor=addProductColor;
  window.marketplaceSetStock=setStock;
  window.marketplaceReview=reviewProduct;
  window.marketplaceReviewDropshipper=reviewDropshipperApplication;
  window.marketplaceReviewSupplier=reviewSupplierApplication;
  window.marketplaceSaveBrand=saveBrand;
  window.marketplaceUploadBrandImage=uploadBrandImage;
  window.marketplaceAddDemoBrand=addDemoBrand;
  window.marketplaceScrollToAdminSection=scrollToAdminSection;
  window.marketplaceOpenInventory=openInventory;
  window.marketplaceBackToAdmin=backToAdmin;
  window.marketplaceBackToAddProduct=backToAddProduct;
  window.marketplaceAdvanceSupplierOrder=advanceSupplierOrderStatus;
  window.marketplaceAwardPoints=awardCustomerPoints;
  window.marketplaceSupplierContact=supplierContact;
  window.marketplaceUploadBanner=uploadBanner;
  window.marketplacePublish=publishProduct;
  window.marketplaceRemove=removeStoreProduct;
  window.next=changeOrderStatus;
  window.setStock=(id,colorOrValue,value)=>setStock(id,colorOrValue,value);
  window.del=removeProduct;
  window.addP=addProduct;
  window.setPhoto=setProductPhoto;
  views.login=renderLogin;
  views.cart=renderCart;
  views.brand=brandView;
  views.brands=brandsDirectoryView;
  views.bags=()=>collectionPage('Bags','Bags','Everyday totes and standout bags, selected to finish your look.');
  views.inventory=inventoryView;
  views.supplier=supplierView;
  views.dropshipper=dropshipperView;
  const originalAdmin=views.admin;
  views.admin=()=>{
    const html=originalAdmin();
    return html.replace(/setPhoto\((?:'([^']+)'|([^,]+)),this\)/g,(_,quoted,plain)=>`setPhoto('${quoted||plain}',this)`)
      .replace(/del\((?:'([^']+)'|([^)]+))\)/g,(_,quoted,plain)=>`del('${quoted||plain}')`)
      .replace(/next\((?:'([^']+)'|([^)]+))\)/g,(_,quoted,plain)=>`next('${quoted||plain}')`);
  };
  views.home=(()=>{
    const originalHome=views.home;
    return function(){
      const html=originalHome().replaceAll('src="nimozi-hero.svg"','src="images/hero-desktop.jpg"');
      return S.store?html.replace('<div class="hero">',`<p class="storefront-title eyebrow">${escMp(S.store.display_name)}</p><div class="hero">`):html;
    };
  })();

  const demoBrands=[
    {supplier_id:'local-demo-atlas',display_name:'Atlas & Loom',slug:'atlas-and-loom',description:'Relaxed tailoring and natural textures for effortless everyday dressing.',logo_url:'images/nimozi-icon.svg',cover_image_url:'images/editorial-men-denim.jpg',featured_product_ids:['1','11','6'],active:true,is_demo:true},
    {supplier_id:'local-demo-solene',display_name:'Solene',slug:'solene',description:'Modern occasion wear with soft colours, graceful shapes, and considered details.',logo_url:'images/nimozi-icon.svg',cover_image_url:'images/editorial-pink.jpg',featured_product_ids:['3','10','15'],active:true,is_demo:true},
    {supplier_id:'local-demo-vale',display_name:'Vale Collective',slug:'vale-collective',description:'A capsule of versatile essentials made for movement, comfort, and repeat wear.',logo_url:'images/nimozi-icon.svg',cover_image_url:'images/editorial-shopping.jpg',featured_product_ids:['2','12','16'],active:true,is_demo:true},
    {supplier_id:'local-demo-little',display_name:'Little Parade',slug:'little-parade',description:'Bright, playful pieces for curious kids and memorable everyday adventures.',logo_url:'images/nimozi-icon.svg',cover_image_url:'images/editorial-store.jpg',featured_product_ids:['5','13'],active:true,is_demo:true},
    {supplier_id:'local-demo-serein',display_name:'Serein Footwear',slug:'serein-footwear',description:'Polished shoes and everyday silhouettes, designed for comfort from morning to evening.',logo_url:'images/nimozi-icon.svg',cover_image_url:'images/editorial-accessories.jpg',featured_product_ids:['7','8','14','18'],active:true,is_demo:true}
  ];

  function ensureDemoBrands(){
    if(supabaseClient)return;
    const saved=Array.isArray(S.brands)?S.brands:[];
    const live=saved.filter(brand=>!brand.is_demo);
    S.brands=[...live,...demoBrands].sort((left,right)=>left.display_name.localeCompare(right.display_name));
    save();
  }

  function addDemoBrand(){
    if(!isLocalAdminDemo())return toast('Sample brands are available in local demo mode only.');
    const existing=demoBrands.find(brand=>!S.brands.some(item=>item.supplier_id===brand.supplier_id));
    if(!existing)return toast('All sample brands have already been added.');
    S.brands=[...S.brands,existing];
    if(save()){
      marketplaceGo('admin');
      toast(`${existing.display_name} added.`);
    }
  }

  async function init(){
    ensureDemoBrands();
    const routeBrandSlug=new URLSearchParams(location.search).get('slug')||location.pathname.match(/^\/brand\/([^/]+)\/?$/)?.[1];
    if(!supabaseClient&&routeBrandSlug){
      S.brand=(S.brands||[]).find(brand=>brand.slug===decodeURIComponent(routeBrandSlug))||null;
    }
    marketplaceGo(defaultView());
    if(!supabaseClient){
      const validIds=new Set(S.products.map(product=>String(product.id)));
      S.cart=S.cart.filter(item=>validIds.has(String(item.id)));
      localStorage.setItem('nz_cart',JSON.stringify(S.cart));
      head();
      return;
    }
    supabaseClient.auth.onAuthStateChange((event,session)=>{
      if(event==='SIGNED_IN'||event==='SIGNED_OUT'||event==='USER_UPDATED'){
        setTimeout(async()=>{
          try{await loadStore();marketplaceGo(session?postAuthView():defaultView())}
          catch(error){toast(`Account data could not be loaded: ${error.message}`)}
        },0);
      }
    });
    try{
      const {error}=await supabaseClient.auth.getSession();
      if(error)throw error;
      await loadStore();await notifyPendingDropshipper();
      marketplaceGo(postAuthView());
    }catch(error){toast(`Store data could not be loaded: ${error.message}`)}
  }

  init();
})();
