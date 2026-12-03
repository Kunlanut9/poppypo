// Body Scent - Main Script (localStorage Version)

document.addEventListener('DOMContentLoaded', () => {
  initPage();
});

function initPage() {
  if (document.getElementById('product-list')) {
    initProductPage();
  }
  if (document.getElementById('orderForm')) {
    initOrderPage();
  }
  if (document.querySelector('#ordersTable tbody')) {
    initAdminPage();
  }
}

/* ================= 1. หน้าสินค้า (product.html) ================= */
function initProductPage() {
  const filterBar = document.getElementById('filter-bar');
  const productList = document.getElementById('product-list');

  const moods = [
    { key: 'all', label: 'ทั้งหมด' },
    { key: 'fresh', label: 'Fresh' },
    { key: 'sweet', label: 'Sweet' },
    { key: 'confident', label: 'Confident' },
    { key: 'romance', label: 'Romance' }
  ];

  // อ่านค่า ?mood=xxx จาก URL
  const params = new URLSearchParams(window.location.search);
  const urlMood = (params.get('mood') || 'all').toLowerCase();
  const validMoods = moods.map(m => m.key);
  let activeMood = validMoods.includes(urlMood) ? urlMood : 'all';

  let allProducts = [];

  // สร้างปุ่มตัวกรองใน #filter-bar
  function renderFilterButtons() {
    if (!filterBar) return;
    filterBar.innerHTML = moods
      .map(
        m => `
        <button type="button" 
                class="filter-btn ${m.key === activeMood ? 'active' : ''}" 
                data-mood="${m.key}">
          ${m.label}
        </button>
      `
      )
      .join('');

    filterBar.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeMood = btn.getAttribute('data-mood');
        renderFilterButtons();
        renderProducts();
      });
    });
  }

  // แสดงการ์ดสินค้าใน #product-list
  function renderProducts() {
    const filtered =
      activeMood === 'all'
        ? allProducts
        : allProducts.filter(p => p.mood.toLowerCase() === activeMood);

    if (filtered.length === 0) {
      productList.innerHTML = '<p style="text-align:center; grid-column: 1/-1; color: var(--text-muted);">ไม่พบสินค้าในหมวดหมู่นี้</p>';
      return;
    }

    productList.innerHTML = filtered
      .map(product => {
        const orderUrl = `order.html?item=${encodeURIComponent(product.name)}&price=${encodeURIComponent(product.price)}`;
        return `
          <div class="product-card">
            <div class="product-img-wrap">
              <img src="${product.image}" alt="${product.name}">
            </div>
            <div class="product-info">
              <div class="product-mood-tag">
                <span class="mood-dot bg-${product.mood.toLowerCase()}"></span>
                ${product.mood}
              </div>
              <h3 class="product-title">${product.name}</h3>
              <div class="product-size">ขนาด: ${product.size}</div>
              <p class="product-desc">${product.description}</p>
              <div class="product-footer">
                <span class="product-price">${product.price} บาท</span>
                <a href="${orderUrl}" class="btn-order-sm">สั่งซื้อ</a>
              </div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  // โหลดข้อมูลจาก products.json
  fetch('products.json')
    .then(response => {
      if (!response.ok) throw new Error('ไม่สามารถโหลดไฟล์ products.json ได้');
      return response.json();
    })
    .then(data => {
      allProducts = data;
      renderFilterButtons();
      renderProducts();
    })
    .catch(error => {
      console.error(error);
      productList.innerHTML =
        '<p style="text-align:center; grid-column: 1/-1; color: var(--text-muted);">ไม่สามารถโหลดรายการสินค้าได้ กรุณาเปิดผ่าน Live Server หรือเว็บเซิร์ฟเวอร์</p>';
    });
}

/* ================= 2. หน้าสั่งซื้อ (order.html) ================= */
function initOrderPage() {
  const params = new URLSearchParams(window.location.search);
  const item = params.get('item') || '';
  const price = params.get('price') || '';

  const itemsInput = document.getElementById('items');
  const totalInput = document.getElementById('total');

  // เติมชื่อสินค้าและราคาอัตโนมัติทันทีที่โหลดหน้า
  if (itemsInput) itemsInput.value = item;
  if (totalInput) totalInput.value = price;

  const orderForm = document.getElementById('orderForm');
  orderForm.addEventListener('submit', function (e) {
    e.preventDefault();

    const payload = {
      customerName: document.getElementById('customerName').value.trim(),
      contact: document.getElementById('contact').value.trim(),
      items: document.getElementById('items').value.trim(),
      total: document.getElementById('total').value.trim(),
      note: document.getElementById('note').value.trim(),
      timestamp: new Date().toISOString()
    };

    try {
      const existing = JSON.parse(localStorage.getItem('bodyScentOrders') || '[]');
      existing.push(payload);
      localStorage.setItem('bodyScentOrders', JSON.stringify(existing));
      window.location.href = 'thankyou.html';
    } catch (error) {
      console.error(error);
      alert('เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง');
    }
  });
}

/* ================= 3. หน้าแอดมิน (admin.html) ================= */
function initAdminPage() {
  const tbody = document.querySelector('#ordersTable tbody');
  let orders = [];

  try {
    orders = JSON.parse(localStorage.getItem('bodyScentOrders') || '[]');
  } catch (error) {
    console.error(error);
    orders = [];
  }

  if (orders.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align: center; padding: 2.5rem; color: var(--text-muted);">
          ยังไม่มีคำสั่งซื้อ
        </td>
      </tr>
    `;
    return;
  }

  // เรียงลำดับจาก timestamp ล่าสุดขึ้นก่อน
  orders.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  tbody.innerHTML = orders
    .map(order => {
      const dateStr = order.timestamp
        ? new Date(order.timestamp).toLocaleString('th-TH')
        : '-';
      return `
        <tr>
          <td>${escapeHtml(dateStr)}</td>
          <td>${escapeHtml(order.customerName || '-')}</td>
          <td>${escapeHtml(order.contact || '-')}</td>
          <td>${escapeHtml(order.items || '-')}</td>
          <td>${escapeHtml(String(order.total || '0'))} บาท</td>
          <td>${escapeHtml(order.note || '-')}</td>
        </tr>
      `;
    })
    .join('');
}

// ป้องกันการแสดงผล HTML ผิดเพี้ยนจากข้อความที่ลูกค้ากรอก
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}