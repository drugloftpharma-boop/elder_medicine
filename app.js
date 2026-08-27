(() => {
  const products = window.ELDER_PRODUCTS || [];
  const $ = s => document.querySelector(s);
  const root = $('#modalRoot');
  const toast = $('#toast');
  const state = {query:'', category:'All', min:0, max:Infinity, sort:'relevance', shown:40};
  let cart = JSON.parse(localStorage.getItem('elder_cart') || '[]');
  let user = JSON.parse(localStorage.getItem('elder_user') || 'null');
  let orders = JSON.parse(localStorage.getItem('elder_orders') || '[]');

  const money = n => `₹${Number(n || 0).toFixed(2)}`;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
  const save = () => { localStorage.setItem('elder_cart', JSON.stringify(cart)); updateCartCount(); };
  const notify = msg => { toast.textContent = msg; toast.classList.add('show'); clearTimeout(notify.t); notify.t=setTimeout(()=>toast.classList.remove('show'),2200); };

  $('#productCount').textContent = products.length;
  const categories = ['All', ...Array.from(new Set(products.map(p=>p.category).filter(Boolean)))];
  $('#categoryFilters').innerHTML = categories.map(c=>`<button class="cat-btn ${c==='All'?'active':''}" data-cat="${esc(c)}">${esc(c)} <span>(${products.filter(p=>c==='All'||p.category===c).length})</span></button>`).join('');
  $('#categoryFilters').addEventListener('click', e => { const b=e.target.closest('.cat-btn'); if(!b)return; state.category=b.dataset.cat; document.querySelectorAll('.cat-btn').forEach(x=>x.classList.remove('active')); b.classList.add('active'); state.shown=40; render(); });

  function filtered(){
    let arr=products.filter(p=>{
      const hay=[p.name,p.brand,p.pack,p.rate,p.category].join(' ').toLowerCase();
      return (!state.query || hay.includes(state.query.toLowerCase())) && (state.category==='All'||p.category===state.category) && Number(p.mrp||0)>=state.min && Number(p.mrp||0)<=state.max;
    });
    if(state.sort==='name') arr.sort((a,b)=>(a.name||'').localeCompare(b.name||''));
    if(state.sort==='mrpLow') arr.sort((a,b)=>Number(a.mrp)-Number(b.mrp));
    if(state.sort==='mrpHigh') arr.sort((a,b)=>Number(b.mrp)-Number(a.mrp));
    if(state.sort==='ptrLow') arr.sort((a,b)=>Number(a.ptr)-Number(b.ptr));
    return arr;
  }
  function render(){
    const arr=filtered(), shown=arr.slice(0,state.shown);
    $('#resultMeta').textContent=`Showing ${shown.length} of ${arr.length} items`;
    $('#emptyState').classList.toggle('hidden', arr.length>0);
    $('#productGrid').innerHTML=shown.map(card).join('');
    $('#loadMoreWrap').classList.toggle('hidden',shown.length>=arr.length);
  }
  function card(p){
    return `<article class="product-card"><img class="product-photo" src="assets/products/${esc(p.image)}" alt="${esc(p.brand||p.name)}" loading="lazy"><div class="product-body"><span class="pill">${esc(p.category||'Catalogue')}</span><div class="product-name">${esc(p.name||'Product')}</div><div class="brand">${p.brand?`Brand: ${esc(p.brand)}`:'Brand not listed in PDF text'}</div><div class="pack">Pack: ${esc(p.pack||'As listed')}</div><div class="prices"><div class="price"><small>PTR</small><strong>${money(p.ptr)}</strong></div><div class="price mrp"><small>MRP</small><strong>${money(p.mrp)}</strong></div></div><button class="add-btn" data-add="${p.id}">Add to cart</button></div></article>`;
  }
  $('#productGrid').addEventListener('click',e=>{const b=e.target.closest('[data-add]');if(!b)return;addToCart(Number(b.dataset.add));});
  $('#loadMore').onclick=()=>{state.shown+=40;render();};
  $('#searchInput').oninput=e=>{state.query=e.target.value;state.shown=40;render();};
  $('#clearSearch').onclick=()=>{$('#searchInput').value='';state.query='';render();};
  $('#minPrice').oninput=e=>{state.min=Number(e.target.value||0);state.shown=40;render();};
  $('#maxPrice').oninput=e=>{state.max=Number(e.target.value||Infinity);state.shown=40;render();};
  $('#sortSelect').onchange=e=>{state.sort=e.target.value;state.shown=40;render();};
  $('#resetFilters').onclick=()=>{state.query='';state.category='All';state.min=0;state.max=Infinity;state.sort='relevance';state.shown=40;$('#searchInput').value='';$('#minPrice').value='';$('#maxPrice').value='';$('#sortSelect').value='relevance';document.querySelectorAll('.cat-btn').forEach(x=>x.classList.toggle('active',x.dataset.cat==='All'));render();};
  $('#browseBtn').onclick=()=>$('#catalogue').scrollIntoView({behavior:'smooth'});
  $('#sourceBtn').onclick=()=>notify('Catalogue data was built from the supplied Elder April 2026 PDF.');
  $('#accountBtn').onclick=accountModal;
  $('#cartBtn').onclick=cartModal;

  function updateCartCount(){ $('#cartCount').textContent=cart.reduce((s,i)=>s+i.qty,0); }
  function addToCart(id){ const p=products.find(x=>x.id===id); if(!p)return; const item=cart.find(x=>x.id===id); item?item.qty++:cart.push({id,qty:1}); save(); notify(`${p.brand||p.name} added to cart`); }
  function cartTotal(){return cart.reduce((s,i)=>{const p=products.find(x=>x.id===i.id);return s+(Number(p?.ptr||0)*i.qty)},0);}
  function openModal(html,wide=false){root.innerHTML=`<div class="modal-backdrop" data-close><div class="modal ${wide?'wide':''}" onclick="event.stopPropagation()">${html}</div></div>`;root.querySelector('.modal-backdrop').onclick=()=>root.innerHTML='';}
  function closeModal(){root.innerHTML='';}

  function cartModal(){
    const rows=cart.map(i=>{const p=products.find(x=>x.id===i.id);if(!p)return '';return `<div class="cart-row"><img src="assets/products/${esc(p.image)}"><div><h4>${esc(p.brand||p.name)}</h4><small>${esc(p.name)} • ${esc(p.pack||'')}</small><div><b>${money(p.ptr)}</b> PTR</div></div><div class="qty"><button data-q="${i.id}" data-d="-1">−</button><b>${i.qty}</b><button data-q="${i.id}" data-d="1">+</button></div><b>${money(Number(p.ptr||0)*i.qty)}</b></div>`}).join('');
    openModal(`<div class="modal-head"><div><span class="eyebrow">YOUR ORDER</span><h3>Shopping cart</h3></div><button class="close" onclick="window.elderClose()">×</button></div>${rows||'<div class="empty"><h3>Your cart is empty</h3><p>Add products from the catalogue to start an order.</p></div>'}${rows?`<div class="cart-total"><span>PTR order value</span><span>${money(cartTotal())}</span></div><div class="modal-actions"><button class="secondary" onclick="window.elderClose()">Continue shopping</button><button class="primary" onclick="window.elderCheckout()">Proceed to checkout</button></div><p class="small-note">PTR is the supplier rate shown in the supplied price list. MRP is displayed on each product card for reference.</p>`:''}`);
    root.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{const i=cart.find(x=>x.id==b.dataset.q);if(i){i.qty+=Number(b.dataset.d);if(i.qty<=0)cart=cart.filter(x=>x.id!=b.dataset.q);save();cartModal();}});
  }

  function accountModal(){
    if(user){
      const orderHtml=orders.slice().reverse().map(o=>`<div class="order-card"><header><b>${esc(o.number)}</b><span class="status">${esc(o.status)}</span></header><div class="small-note">${new Date(o.date).toLocaleString()} • ${o.items.length} line items • ${money(o.total)} PTR</div></div>`).join('');
      openModal(`<div class="modal-head"><div><span class="eyebrow">ACCOUNT</span><h3>Welcome, ${esc(user.name)}</h3></div><button class="close" onclick="window.elderClose()">×</button></div><div class="account-box"><b>${esc(user.email)}</b><p class="small-note">This storefront stores demo account information in this browser only.</p></div><h4>Order history</h4>${orderHtml||'<p class="small-note">No orders yet.</p>'}<div class="modal-actions"><button class="secondary" onclick="window.elderLogout()">Log out</button></div>`);
    } else authModal('login');
  }
  function authModal(mode){
    openModal(`<div class="modal-head"><div><span class="eyebrow">CUSTOMER ACCOUNT</span><h3>Sign in & register</h3></div><button class="close" onclick="window.elderClose()">×</button></div><div class="auth-tabs"><button class="auth-tab ${mode==='login'?'active':''}" data-auth="login">Login</button><button class="auth-tab ${mode==='register'?'active':''}" data-auth="register">Register</button></div><form id="authForm"><div class="form-grid"><div class="field full"><label>Full name</label><input name="name" ${mode==='login'?'style="display:none"':''} required></div><div class="field full"><label>Email</label><input name="email" type="email" required></div><div class="field full"><label>Password</label><input name="password" type="password" required></div></div><div class="modal-actions"><button class="primary">${mode==='login'?'Login':'Create account'}</button></div></form><p class="small-note">Demo authentication only. For a live store, use a secure server-side identity system.</p>`);
    root.querySelectorAll('[data-auth]').forEach(b=>b.onclick=()=>authModal(b.dataset.auth));
    $('#authForm').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);if(mode==='register'){user={name:f.get('name'),email:f.get('email')};localStorage.setItem('elder_user',JSON.stringify(user));notify('Account created');accountModal();}else{user={name:(f.get('email')||'Customer').split('@')[0],email:f.get('email')};localStorage.setItem('elder_user',JSON.stringify(user));notify('Signed in');accountModal();}};
  }
  function checkout(){
    if(!cart.length){notify('Your cart is empty');return;}
    if(!user){closeModal();authModal('login');return;}
    const total=cartTotal();
    openModal(`<div class="modal-head"><div><span class="eyebrow">CHECKOUT</span><h3>Delivery & order details</h3></div><button class="close" onclick="window.elderClose()">×</button></div><form id="checkoutForm"><div class="form-grid"><div class="field"><label>Customer name</label><input name="name" value="${esc(user.name)}" required></div><div class="field"><label>Mobile number</label><input name="phone" required></div><div class="field full"><label>Delivery address</label><textarea name="address" required></textarea></div><div class="field"><label>City</label><input name="city" required></div><div class="field"><label>PIN code</label><input name="pin" required></div><div class="field"><label>Payment preference</label><select name="payment"><option>Cash on Delivery</option><option>UPI / bank transfer</option><option>Request payment link</option></select></div><div class="field"><label>Prescription</label><select name="rx"><option>Not applicable / will confirm</option><option>Prescription available</option></select></div><div class="field full"><label>Order note</label><textarea name="note" placeholder="Any packing or delivery instructions…"></textarea></div></div><div class="cart-total"><span>PTR order value</span><span>${money(total)}</span></div><p class="small-note">Some medicines may require a valid prescription and professional verification before dispatch. This demo does not process payment or prescription files.</p><div class="modal-actions"><button type="button" class="secondary" onclick="window.elderClose()">Back</button><button class="primary">Place order</button></div></form>`);
    $('#checkoutForm').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);const o={number:'ELD-'+Date.now().toString().slice(-8),date:new Date().toISOString(),status:'Order received',customer:Object.fromEntries(f.entries()),items:cart.map(i=>({id:i.id,qty:i.qty})),total};orders.push(o);localStorage.setItem('elder_orders',JSON.stringify(orders));cart=[];save();closeModal();orderSuccess(o);};
  }
  function orderSuccess(o){openModal(`<div class="modal-head"><div><span class="eyebrow">ORDER CONFIRMED</span><h3>Thank you!</h3></div><button class="close" onclick="window.elderClose()">×</button></div><div class="account-box"><h3>${esc(o.number)}</h3><p>Your purchase order has been saved in this browser. Total PTR value: <b>${money(o.total)}</b>.</p><p class="small-note">For production use, connect this flow to your order-management system, inventory, prescription verification and payment gateway.</p></div><div class="modal-actions"><button class="primary" onclick="window.elderClose()">Done</button></div>`);}
  window.elderClose=closeModal; window.elderCheckout=checkout; window.elderLogout=()=>{user=null;localStorage.removeItem('elder_user');closeModal();notify('Logged out');};
  render();updateCartCount();
})();
