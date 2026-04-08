// Stripe ve EmailJS ayarları (kendi anahtarlarını ekle)
const stripe = Stripe('pk_test_51ABC123...'); // Stripe public key
emailjs.init('YOUR_EMAILJS_USER_ID'); // EmailJS user ID

// Veri yapıları (localStorage ile kalıcı)
let products = JSON.parse(localStorage.getItem('products')) || [
    { id: 1, name: 'Premium VPN Lisansı', price: 99, category: 'software', license: 'VPN-ABC123-XYZ789', desc: '1 yıllık sınırsız VPN lisansı', image: '🚀' },
    { id: 2, name: 'Photoshop Lisansı', price: 199, category: 'software', license: 'PS-CC2024-KEY456', desc: 'Adobe Photoshop tam sürüm', image: '🎨' },
    { id: 3, name: 'Python E-Kitap', price: 49, category: 'ebook', license: '', desc: 'Python programlama rehberi', image: '📖' }
];

let cart = JSON.parse(localStorage.getItem('cart')) || [];
let orders = JSON.parse(localStorage.getItem('orders')) || [];

// Ana sayfa yüklenince
document.addEventListener('DOMContentLoaded', function() {
    renderProducts();
    updateCartCount();
    setupFilters();
    setupStripe();
});

// Ürünleri render et
function renderProducts() {
    const list = document.getElementById('product-list');
    list.innerHTML = products.map(product => `
        <div class="product-card">
            <div style="font-size: 4rem; margin-bottom: 1rem;">${product.image}</div>
            <h3>${product.name}</h3>
            <p>${product.desc}</p>
            <p><strong>${product.price} TL</strong></p>
            <button class="add-to-cart" onclick="addToCart(${product.id})">Sepete Ekle</button>
        </div>
    `).join('');
}

// Sepete ekle
function addToCart(productId) {
    const product = products.find(p => p.id === productId);
    const existing = cart.find(item => item.id === productId);
    if (existing) {
        existing.quantity += 1;
    } else {
        cart.push({ ...product, quantity: 1 });
    }
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
    alert('Ürün sepete eklendi!');
}

// Sepet güncelle
function updateCartCount() {
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    document.getElementById('cart-count').textContent = count;
}

function showCart() {
    document.getElementById('cart-modal').style.display = 'block';
    renderCart();
}

function closeCart() {
    document.getElementById('cart-modal').style.display = 'none';
}

function renderCart() {
    const items = document.getElementById('cart-items');
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    document.getElementById('cart-total').textContent = total + ' TL';
    document.getElementById('submit-payment').textContent = `Ödemeyi Tamamla (${total} TL)`;
    
    items.innerHTML = cart.map(item => `
        <div class="cart-item">
            <span>${item.name} x${item.quantity}</span>
            <span>${item.price * item.quantity} TL</span>
            <button onclick="removeFromCart(${item.id})" style="background:#ef4444;color:white;border:none;padding:0.2rem 0.5rem;border-radius:3px;">Kaldır</button>
        </div>
    `).join('') || '<p>Sepet boş</p>';
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    localStorage.setItem('cart', JSON.stringify(cart));
    renderCart();
    updateCartCount();
}

// Ödeme
let checkoutTotal = 0;
function checkout() {
    renderCart();
    checkoutTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    document.getElementById('checkout-modal').style.display = 'block';
}

function closeCheckout() {
    document.getElementById('checkout-modal').style.display = 'none';
}

function setupStripe() {
    const elements = stripe.elements();
    const card = elements.create('card');
    card.mount('#card-element');

    const form = document.getElementById('payment-form');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('customer-email').value;
        
        const { error, paymentMethod } = await stripe.createPaymentMethod('card', card);
        if (error) {
            document.getElementById('card-errors').textContent = error.message;
        } else {
            // Siparişi kaydet ve lisans gönder
            const order = {
                id: Date.now(),
                items: cart,
                total: checkoutTotal,
                email: email,
                date: new Date().toLocaleString('tr-TR')
            };
            orders.push(order);
            localStorage.setItem('orders', JSON.stringify(orders));
            
            // Lisans anahtarlarını e-posta ile gönder
            const licenses = cart.map(item => item.license).filter(l => l);
            if (licenses.length) {
                sendLicenseEmail(email, licenses.join('\n'));
            }
            
            cart = [];
            localStorage.setItem('cart', JSON.stringify(cart));
            closeCheckout();
            closeCart();
            updateCartCount();
            alert('Ödeme başarılı! Lisans anahtarlarınız e-posta ile gönderildi.');
        }
    });
}

// EmailJS ile lisans gönder (YOUR_SERVICE_ID, YOUR_TEMPLATE_ID ekle)
function sendLicenseEmail(email, licenses) {
    emailjs.send('YOUR_SERVICE_ID', 'YOUR_TEMPLATE_ID', {
        to_email: email,
        licenses: licenses,
        total: checkoutTotal
    }).then(() => console.log('E-posta gönderildi'));
}

// Admin
function toggleAdmin() {
    const modal = document.getElementById('admin-modal');
    modal.style.display = modal.style.display === 'block' ? 'none' : 'block';
    if (modal.style.display === 'block') renderOrders();
}

function addProduct() {
    const newProduct = {
        id: Date.now(),
        name: document.getElementById('admin-name').value,
        price: parseFloat(document.getElementById('admin-price').value),
        category: document.getElementById('admin-category').value,
        license: document.getElementById('admin-license').value || 'AUTO-' + Math.random().toString(36).substr(2, 9).toUpperCase(),
        desc: document.getElementById('admin-desc').value,
        image: '⭐'
    };
    products.push(newProduct);
    localStorage.setItem('products', JSON.stringify(products));
    renderProducts();
    alert('Ürün eklendi!');
    // Formu temizle
    document.querySelector('.admin-form').querySelectorAll('input, textarea').forEach(el => el.value = '');
}

function renderOrders() {
    const list = document.getElementById('orders-list');
    list.innerHTML = orders.map(order => `
        <div style="border:1px solid #