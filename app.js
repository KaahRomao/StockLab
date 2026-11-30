/* StockLab v1.5 - cenário fictício para continuidade de projeto. */
(() => {
  'use strict';
  if (location.protocol === 'file:') return;
  const KEY = 'stocklab.demo.v14';
  const defaultMinimumStock = 5;
  const orderStatuses = {
    aberto: { label: 'Aberto', style: 'blue' },
    em_andamento: { label: 'Em andamento', style: 'low' },
    concluido: { label: 'Concluído', style: 'good' },
    cancelado: { label: 'Cancelado', style: 'zero' }
  };
  const initialData = () => ({
    products: [
      {id:1,name:'Notebook Slim 14',sku:'INF-101',category:'Informática',price:2899.90,stock:7,minimumStock:3},
      {id:2,name:'Mouse sem fio Pro',sku:'ACE-202',category:'Acessórios',price:89.90,stock:3,minimumStock:5},
      {id:3,name:'Teclado compacto',sku:'ACE-203',category:'Acessórios',price:159.90,stock:12,minimumStock:4},
      {id:4,name:'Caderno executivo A5',sku:'ESC-104',category:'Escritório',price:27.50,stock:4,minimumStock:5},
      {id:5,name:'Monitor LED 24',sku:'INF-105',category:'Informática',price:829.00,stock:2,minimumStock:5},
      {id:6,name:'Caneta gel azul',sku:'ESC-106',category:'Escritório',price:7.90,stock:28,minimumStock:10},
      {id:7,name:'Hub USB-C',sku:'ACE-207',category:'Acessórios',price:119.00,stock:5,minimumStock:3},
      {id:8,name:'Webcam Full HD',sku:'INF-108',category:'Informática',price:249.00,stock:0,minimumStock:3}
    ],
    movements:[
      {id:1,product:'Mouse sem fio Pro',type:'saida',quantity:2,note:'Venda balcão',date:'2026-11-18T10:05:00'},
      {id:2,product:'Caneta gel azul',type:'entrada',quantity:12,note:'Reposição',date:'2026-11-18T11:20:00'},
      {id:3,product:'Monitor LED 24',type:'saida',quantity:1,note:'Pedido 387',date:'2026-11-19T14:40:00'}
    ],
    orders: []
  });
  const $ = id => document.getElementById(id);
  const money = n => Number(n).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
  const number = n => Number(n).toLocaleString('pt-BR');
  const escape = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  let data;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    data = Array.isArray(saved?.products) && Array.isArray(saved?.movements)
      ? { ...saved, orders: Array.isArray(saved.orders) ? saved.orders : [] }
      : initialData();
  }
  catch { data = initialData(); }
  const persist = () => {try {localStorage.setItem(KEY,JSON.stringify(data));}catch {notify('O navegador não conseguiu salvar os dados localmente.');}};
  let currentTab='inicio';
  let notificationTimer;
  function notify(message) { const el=$('toast'); el.textContent=message; el.classList.add('visible'); clearTimeout(notificationTimer); notificationTimer=setTimeout(()=>el.classList.remove('visible'),3500); }
  function tab(name){ currentTab=name; for(const b of document.querySelectorAll('.nav-link')) b.classList.toggle('active',b.dataset.tab===name); for(const s of document.querySelectorAll('.tab-content')) s.classList.toggle('hidden',s.id!==`tab-${name}`); const titles={inicio:['Visão geral','Visão geral do estoque','Acompanhe os produtos, o saldo disponível e as últimas movimentações.'],produtos:['Produtos','Catálogo de produtos','Cadastre e mantenha as informações dos itens comercializados.'],movimentacoes:['Movimentações','Entradas e saídas','Consulte o histórico de movimentações e registre novas operações.'],sobre:['Sobre o sistema','Conheça o StockLab','Informações para a equipe responsável pela evolução desta solução.']}; const [crumb,title,desc]=titles[name]; $('crumb').textContent=crumb;$('page-title').textContent=title;$('page-description').textContent=desc;render(); }
  const minimumStockOf = product => product.minimumStock ?? defaultMinimumStock;
  const needsRestocking = product => product.stock === 0 || product.stock < minimumStockOf(product);
  const normalizeSku = sku => sku.trim().toUpperCase();
  function stockStatus(product) {
    if (product.stock === 0) return ['Sem estoque', 'zero'];
    if (needsRestocking(product)) return ['Estoque baixo', 'low'];
    return ['Disponível', 'good'];
  }
  function render(){
    $('metric-products').textContent=number(data.products.length);
    $('metric-units').textContent=number(data.products.reduce((sum,p)=>sum+p.stock,0));
    const totalValueInCents = data.products.reduce((sum, product) => {
      const unitPriceInCents = Math.round(product.price * 100);
      return sum + unitPriceInCents * product.stock;
    }, 0);
    $('metric-value').textContent = money(totalValueInCents / 100);
    const low = data.products.filter(needsRestocking).sort((a, b) => a.stock - b.stock);
    $('metric-alerts').textContent = number(low.length);
    $('low-stock-list').innerHTML = low.length ? low.map(product => `
      <div class="item-row">
        <div>
          <div class="item-name">${escape(product.name)}</div>
          <div class="item-sub">${escape(product.sku)} · Mínimo de ${number(minimumStockOf(product))} un.</div>
        </div>
        <span class="qty-tag">${number(product.stock)} un.</span>
      </div>`).join('') : '<div class="empty">Nenhum produto em atenção neste momento.</div>';
    const latest=[...data.movements].reverse().slice(0,4);
    $('recent-movements').innerHTML=latest.length?latest.map(m=>`<div class="item-row"><div class="movement-meta"><span class="movement-type ${m.type==='saida'?'saida':''}">${m.type==='saida'?'↗':'↙'}</span><div><div class="item-name">${escape(m.product)}</div><div class="item-sub">${m.type==='saida'?'Saída':'Entrada'} · ${new Date(m.date).toLocaleDateString('pt-BR')}</div></div></div><strong>${m.type==='saida'?'-':'+'}${number(m.quantity)}</strong></div>`).join(''):'<div class="empty">Ainda não há movimentações registradas.</div>';
    renderProducts();
    renderMovements();
    renderOrders();
  }
  function filtered() {
    const query = $('search-input').value.trim();
    const category = $('category-filter').value;
    const minInput = $('price-min');
    const maxInput = $('price-max');
    const min = minInput.value === '' ? 0 : minInput.valueAsNumber;
    const max = maxInput.value === '' ? Infinity : maxInput.valueAsNumber;
    const reversed = min > max;
    const invalid = !minInput.validity.valid || !maxInput.validity.valid || reversed;
    minInput.setAttribute('aria-invalid', String(!minInput.validity.valid || reversed));
    maxInput.setAttribute('aria-invalid', String(!maxInput.validity.valid || reversed));
    $('price-filter-error').textContent = invalid ? 'Informe preços válidos, com o mínimo menor ou igual ao máximo.' : '';
    $('export-btn').disabled = invalid;
    if (invalid) return null;

    const products = data.products.filter(product =>
      (!category || product.category === category) &&
      (!query || product.name.includes(query) || product.sku.includes(query)) &&
      product.price >= min && product.price <= max
    );
    const sort = $('price-sort').value;
    if (sort === 'asc') products.sort((a, b) => a.price - b.price);
    if (sort === 'desc') products.sort((a, b) => b.price - a.price);
    return products;
  }
  function renderProducts() {
    const products = filtered();
    $('table-summary').textContent = products ? `Exibindo ${products.length} de ${data.products.length} produto(s)` : 'Ajuste os filtros de preço.';
    $('product-table').innerHTML = products?.length ? products.map(product => {
      const [label, style] = stockStatus(product);
      return `<tr>
        <td><strong>${escape(product.name)}</strong><small>${escape(product.sku)}</small></td>
        <td>${escape(product.category)}</td>
        <td>${money(product.price)}</td>
        <td class="stock-quantity">${number(product.stock)}</td>
        <td class="minimum-stock ${style}">${number(minimumStockOf(product))}</td>
        <td><span class="state-badge ${style}">${label}</span></td>
        <td><div class="table-actions"><button type="button" data-edit="${product.id}">Editar</button><button type="button" class="danger" data-remove="${product.id}">Excluir</button></div></td>
      </tr>`;
    }).join('') : '<tr><td colspan="7">Nenhum produto para exibir.</td></tr>';
  }
  function renderMovements() {
    $('movement-table').innerHTML = data.movements.length ? [...data.movements].reverse().map(movement => {
      const isEntry = movement.type === 'entrada';
      return `<tr>
        <td>${new Date(movement.date).toLocaleString('pt-BR')}</td>
        <td><strong>${escape(movement.product)}</strong></td>
        <td><span class="state-badge ${isEntry ? 'good' : 'low'}">${isEntry ? 'Entrada' : 'Saída'}</span></td>
        <td>${number(movement.quantity)}</td>
        <td>${escape(movement.responsible || 'Não informado')}</td>
        <td>${escape(movement.note || '—')}</td>
      </tr>`;
    }).join('') : '<tr><td colspan="6">Nenhuma movimentação registrada.</td></tr>';
  }
  function renderOrders() {
    $('orders-open').textContent = number(data.orders.filter(order => order.status === 'aberto').length);
    $('orders-in-progress').textContent = number(data.orders.filter(order => order.status === 'em_andamento').length);
    $('orders-table').innerHTML = data.orders.length ? [...data.orders].reverse().map(order => {
      const { label, style } = orderStatuses[order.status];
      return `<tr>
        <td><strong>${escape(order.reference)}</strong></td>
        <td>${new Date(order.date).toLocaleString('pt-BR')}</td>
        <td><span class="state-badge ${style}">${label}</span></td>
        <td><div class="table-actions"><button type="button" data-edit-order="${order.id}" aria-label="Editar pedido ${escape(order.reference)}">Editar</button></div></td>
      </tr>`;
    }).join('') : '<tr><td colspan="4">Nenhum pedido registrado.</td></tr>';
  }
  function clearSkuError() {
    const input = $('input-sku');
    input.setCustomValidity('');
    input.removeAttribute('aria-invalid');
    $('sku-error').hidden = true;
  }
  function openProduct(id) {
    $('product-form').reset();
    clearSkuError();
    const product = data.products.find(item => item.id === id);
    $('product-dialog-title').textContent = product ? 'Editar produto' : 'Novo produto';
    $('product-id').value = product?.id ?? '';
    $('input-name').value = product?.name ?? '';
    $('input-sku').value = product?.sku ?? '';
    $('input-category').value = product?.category ?? 'Informática';
    $('input-price').value = product?.price ?? '';
    $('input-stock').value = product?.stock ?? '';
    $('input-minimum-stock').value = product ? minimumStockOf(product) : defaultMinimumStock;
    $('product-dialog').showModal();
  }
  function saveProduct(event) {
    event.preventDefault();
    const id = Number($('product-id').value);
    const name = $('input-name').value.trim();
    const sku = $('input-sku').value.trim();
    const category = $('input-category').value;
    const price = Number($('input-price').value);
    const stock = Number($('input-stock').value);
    const minimumStock = $('input-minimum-stock').valueAsNumber;
    if (!name || !sku || !Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 0 || !Number.isInteger(minimumStock) || minimumStock < 0) {
      notify('Revise os campos do produto.');
      return;
    }
    const skuKey = normalizeSku(sku);
    if (data.products.some(product => product.id !== id && normalizeSku(product.sku) === skuKey)) {
      $('input-sku').setCustomValidity($('sku-error').textContent);
      $('input-sku').setAttribute('aria-invalid', 'true');
      $('sku-error').hidden = false;
      $('input-sku').focus();
      return;
    }
    const fields = {name, sku, category, price, stock, minimumStock};
    if (id) {
      const product = data.products.find(product => product.id === id);
      if (product) Object.assign(product, fields);
    } else {
      const nextId = Math.max(0, ...data.products.map(product => product.id)) + 1;
      data.products.push({id: nextId, ...fields});
    }
    persist();
    render();
    $('product-dialog').close();
    notify(id ? 'Produto atualizado.' : 'Produto cadastrado.');
  }
  function removeProduct(id){data.products=data.products.filter(p=>p.id!==id);persist();render();notify('Produto excluído.');}
  function openMovement(){if(!data.products.length){notify('Cadastre um produto antes de movimentar.');return;}$('movement-form').reset();$('move-product').innerHTML=data.products.map(p=>`<option value="${p.id}">${escape(p.name)} · ${escape(p.sku)}</option>`).join('');$('movement-dialog').showModal();}
  function saveMovement(event) {
    event.preventDefault();
    const id = Number($('move-product').value);
    const type = $('move-type').value;
    const quantity = Number($('move-quantity').value);
    const responsible = $('move-responsible').value.trim();
    const note = $('move-note').value.trim();
    const product = data.products.find(product => product.id === id);
    if (!product || !Number.isInteger(quantity) || quantity < 1) {
      notify('Verifique os dados da movimentação.');
      return;
    }
    if (!responsible) {
      $('move-responsible').setCustomValidity('Informe o nome ou perfil de quem registrou a movimentação.');
      $('move-responsible').reportValidity();
      return;
    }
    if (type === 'saida') {
      if (quantity > product.stock) {
        notify('A quantidade solicitada supera o estoque disponível.');
        return;
      }
      product.stock -= quantity;
    } else if (type === 'entrada') {
      product.stock += quantity;
    }
    data.movements.push({
      id: Math.max(0, ...data.movements.map(movement => movement.id)) + 1,
      product: product.name,
      type,
      quantity,
      responsible,
      note,
      date: new Date().toISOString()
    });
    persist();
    render();
    $('movement-dialog').close();
    notify('Movimentação registrada com sucesso.');
  }
  function openOrder(id) {
    $('order-form').reset();
    $('order-reference').setCustomValidity('');
    const order = data.orders.find(item => item.id === id);
    $('order-dialog-title').textContent = order ? 'Editar pedido' : 'Novo pedido';
    $('order-id').value = order?.id ?? '';
    $('order-reference').value = order?.reference ?? '';
    $('order-status').value = order?.status ?? 'aberto';
    $('order-dialog').showModal();
  }
  function saveOrder(event) {
    event.preventDefault();
    const id = Number($('order-id').value);
    const input = $('order-reference');
    const reference = input.value.trim();
    const status = $('order-status').value;
    if (!reference) {
      input.setCustomValidity('Informe uma identificação para o pedido.');
      input.reportValidity();
      return;
    }
    if (!Object.hasOwn(orderStatuses, status)) return;

    const order = data.orders.find(item => item.id === id);
    if (order) {
      Object.assign(order, {reference, status});
    } else {
      const nextId = Math.max(0, ...data.orders.map(item => item.id)) + 1;
      data.orders.push({id: nextId, reference, status, date: new Date().toISOString()});
    }
    persist();
    renderOrders();
    $('order-dialog').close();
    notify(order ? 'Pedido atualizado.' : 'Pedido cadastrado.');
  }
  function exportCsv() {
    const products = filtered();
    if (!products) return;
    const header = ['Código', 'Nome', 'Categoria', 'Preço', 'Estoque'];
    const lines = products.map(product => [product.sku, product.name, product.category, product.price, product.stock]);
    const csv = [header, ...lines].map(line => line.map(value => '"' + String(value).replace(/"/g, '""') + '"').join(';')).join('\r\n');
    const blob = new Blob(['\ufeff' + csv], {type:'text/csv;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'stocklab-produtos.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 500);
    notify('Exportação concluída.');
  }
  document.querySelectorAll('.nav-link').forEach(b=>b.addEventListener('click',()=>tab(b.dataset.tab)));
  document.querySelectorAll('[data-open-tab]').forEach(b=>b.addEventListener('click',()=>tab(b.dataset.openTab)));
  document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>$(b.dataset.close).close()));
  $('add-btn').addEventListener('click',()=>openProduct());$('product-form').addEventListener('submit',saveProduct);
  $('input-sku').addEventListener('input', clearSkuError);
  $('product-table').addEventListener('click',e=>{const edit=e.target.closest('[data-edit]'),remove=e.target.closest('[data-remove]');if(edit)openProduct(Number(edit.dataset.edit));if(remove)removeProduct(Number(remove.dataset.remove));});
  for (const id of ['search-input', 'category-filter', 'price-min', 'price-max', 'price-sort']) {
    $(id).addEventListener('input', renderProducts);
  }
  $('move-btn').addEventListener('click', () => {
    $('move-responsible').setCustomValidity('');
    openMovement();
  });
  $('move-responsible').addEventListener('input', event => event.target.setCustomValidity(''));
  $('movement-form').addEventListener('submit', saveMovement);
  $('order-btn').addEventListener('click', () => openOrder());
  $('order-form').addEventListener('submit', saveOrder);
  $('order-reference').addEventListener('input', event => event.target.setCustomValidity(''));
  $('orders-table').addEventListener('click', event => {
    const edit = event.target.closest('[data-edit-order]');
    if (edit) openOrder(Number(edit.dataset.editOrder));
  });
  $('export-btn').addEventListener('click',exportCsv);
  $('reset-btn').addEventListener('click', () => {
    if (!confirm('Restaurar os dados iniciais da demonstração? As alterações feitas neste navegador serão perdidas.')) return;
    data = initialData();
    persist();
    for (const id of ['search-input', 'category-filter', 'price-min', 'price-max', 'price-sort']) $(id).value = '';
    render();
    notify('Dados da demonstração restaurados.');
  });
  render();
})();
