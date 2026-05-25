const photoInput = document.getElementById('photoInput');
const photoName = document.getElementById('photoName');
const photoHint = document.getElementById('photoHint');
const uploadedPhoto = document.getElementById('uploadedPhoto');
const photoFrame = document.getElementById('photoFrame');
const shirtColorSelect = document.getElementById('shirtColor');
const shirtSizeSelect = document.getElementById('shirtSize');
const quantityInput = document.getElementById('quantity');
const photoScale = document.getElementById('photoScale');
const photoRotation = document.getElementById('photoRotation');
const sloganInput = document.getElementById('slogan');
const textColorSelect = document.getElementById('textColor');
const showShadow = document.getElementById('showShadow');
const shirtBody = document.getElementById('shirtBody');
const shirtText = document.getElementById('shirtText');
const sizeLabel = document.getElementById('sizeLabel');
const previewBadge = document.getElementById('previewBadge');
const downloadBtn = document.getElementById('downloadBtn');
const resetBtn = document.getElementById('resetBtn');
const addToCartBtn = document.getElementById('addToCartBtn');
const cartSummary = document.getElementById('cartSummary');
const subtotalValue = document.getElementById('subtotalValue');
const summaryShipping = document.getElementById('summaryShipping');
const summaryTotal = document.getElementById('summaryTotal');
const heroPrice = document.getElementById('heroPrice');
const costValue = document.getElementById('costValue');
const shippingValue = document.getElementById('shippingValue');
const salePriceValue = document.getElementById('salePriceValue');
const checkoutForm = document.getElementById('checkoutForm');
const checkoutMessage = document.getElementById('checkoutMessage');
const checkoutSubmitBtn = document.getElementById('checkoutSubmitBtn');
const trackingInput = document.getElementById('trackingInput');
const trackBtn = document.getElementById('trackBtn');
const trackingResult = document.getElementById('trackingResult');

const defaultSlogan = 'Made with AI Photo Studio';
const shippingFee = 5.95;
const sizeAdjustments = { S: 0, M: 0, L: 1.5, XL: 3 };

let stripe;
let elements;
let card;
let cart = [];

function setCheckoutMessage(message, isError = false) {
  checkoutMessage.textContent = message;
  checkoutMessage.className = isError ? 'checkout-message error' : 'checkout-message';
}

function getCurrentDesign() {
  const quantity = Math.max(1, Number(quantityInput.value) || 1);

  return {
    size: shirtSizeSelect.value,
    quantity,
    slogan: sloganInput.value.trim() || defaultSlogan
  };
}

function calculatePrices() {
  const quantity = Math.max(1, Number(quantityInput.value) || 1);
  const size = shirtSizeSelect.value;
  const baseCost = 10.5 + sizeAdjustments[size];
  const printCost = uploadedPhoto.src ? 3.5 : 4.5;
  const totalCost = (baseCost + printCost + 0.5) * quantity;
  const shirtPrice = Number((totalCost * 1.35).toFixed(2));
  const orderTotal = Number((shirtPrice + shippingFee).toFixed(2));

  costValue.textContent = 'Included';
  shippingValue.textContent = `$${shippingFee.toFixed(2)}`;
  salePriceValue.textContent = `$${orderTotal.toFixed(2)}`;
  heroPrice.textContent = `$${orderTotal.toFixed(2)}`;

  return { totalCost, shirtPrice, orderTotal, quantity };
}

function updatePreview() {
  const color = shirtColorSelect.value;
  const size = shirtSizeSelect.value;
  const scale = `${photoScale.value}%`;
  const rotation = `${photoRotation.value}deg`;
  const slogan = sloganInput.value.trim() || defaultSlogan;
  const textColor = textColorSelect.value;
  const shadowEnabled = showShadow.checked;

  shirtBody.style.backgroundColor = color;
  sizeLabel.textContent = `${size} shirt`;
  photoFrame.style.transform = `scale(${scale}) rotate(${rotation})`;
  uploadedPhoto.style.transform = `scale(${scale}) rotate(${rotation})`;
  shirtText.textContent = slogan;
  shirtText.style.color = textColor;
  shirtText.style.textShadow = shadowEnabled ? '0 2px 14px rgba(15, 23, 42, 0.35)' : 'none';
  previewBadge.textContent = uploadedPhoto.src ? 'Live mockup' : 'Ready';
  calculatePrices();
}

function handlePhotoUpload(event) {
  const file = event.target.files?.[0];

  if (!file) {
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    uploadedPhoto.src = reader.result;
    photoFrame.classList.add('has-photo');
    photoName.textContent = file.name;
    photoHint.textContent = 'Photo loaded';
    updatePreview();
  };
  reader.readAsDataURL(file);
}

function resetDesign() {
  photoInput.value = '';
  uploadedPhoto.removeAttribute('src');
  photoFrame.classList.remove('has-photo');
  photoName.textContent = 'No image selected';
  photoHint.textContent = 'Ready';
  shirtColorSelect.value = '#f7efe4';
  shirtSizeSelect.value = 'M';
  quantityInput.value = '1';
  photoScale.value = '100';
  photoRotation.value = '0';
  sloganInput.value = '';
  textColorSelect.value = '#111827';
  showShadow.checked = true;
  updatePreview();
}

function downloadMockup() {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = 1200;
  canvas.height = 1500;

  const shirtColor = shirtColorSelect.value;
  const slogan = sloganInput.value.trim() || defaultSlogan;
  const textColor = textColorSelect.value;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = shirtColor;
  ctx.beginPath();
  ctx.roundRect(220, 280, 760, 900, 80);
  ctx.fill();

  if (uploadedPhoto.src) {
    const img = new Image();
    img.src = uploadedPhoto.src;
    img.onload = () => {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(290, 380, 620, 620, 42);
      ctx.clip();
      ctx.drawImage(img, 290, 380, 620, 620);
      ctx.restore();
      drawText();
    };
  } else {
    drawText();
  }

  function drawText() {
    ctx.save();
    ctx.fillStyle = textColor;
    ctx.font = '700 56px Inter, Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = showShadow.checked ? 'rgba(15, 23, 42, 0.45)' : 'transparent';
    ctx.shadowBlur = showShadow.checked ? 14 : 0;
    ctx.fillText(slogan, canvas.width / 2, 1280);
    ctx.restore();

    const link = document.createElement('a');
    link.download = 'crazy-amazing-shirts-mockup.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  }
}

function renderCart() {
  const cartSubtotal = cart.reduce((sum, item) => sum + item.linePrice, 0);

  if (!cart.length) {
    cartSummary.innerHTML = '<p>No items in cart yet. Add a shirt to begin the checkout flow.</p>';
  } else {
    cartSummary.innerHTML = cart.map((item) => `
      <div class="cart-line">
        <div>
          <strong>${item.label}</strong>
          <div>${item.size} � Qty ${item.quantity}</div>
        </div>
        <div>$${item.linePrice.toFixed(2)}</div>
      </div>
    `).join('');
  }

  subtotalValue.textContent = `$${cartSubtotal.toFixed(2)}`;
  summaryShipping.textContent = `$${shippingFee.toFixed(2)}`;
  summaryTotal.textContent = `$${(cartSubtotal + shippingFee).toFixed(2)}`;
}

function addCurrentDesignToCart() {
  const design = getCurrentDesign();
  const pricing = calculatePrices();

  cart.push({
    label: `${design.slogan} (${design.size})`,
    size: design.size,
    quantity: design.quantity,
    linePrice: Number((pricing.shirtPrice * design.quantity).toFixed(2))
  });

  renderCart();
  window.location.href = '#checkout';
}

async function initStripe() {
  try {
    const response = await fetch('/api/config');
    const config = await response.json();

    if (!config.publishableKey || config.publishableKey.includes('dummy')) {
      setCheckoutMessage('Replace the placeholder Stripe keys in .env with real keys before checkout.', true);
      checkoutSubmitBtn.disabled = true;
      return;
    }

    stripe = Stripe(config.publishableKey);
    elements = stripe.elements({ locale: 'en' });
    card = elements.create('card', {
      hidePostalCode: true,
      style: {
        base: {
          color: '#f8fafc',
          fontFamily: 'Inter, Arial, sans-serif',
          fontSize: '16px',
          '::placeholder': {
            color: '#cbd5e1'
          }
        },
        invalid: {
          color: '#fca5a5'
        }
      }
    });

    card.mount('#cardElement');
    card.on('change', (event) => {
      setCheckoutMessage(event.error ? event.error.message : '');
    });
  } catch (error) {
    console.error(error);
    setCheckoutMessage('Unable to load Stripe. Check that the server is running and the .env values are correct.', true);
    checkoutSubmitBtn.disabled = true;
  }
}

async function createPaymentIntent(customer) {
  const response = await fetch('/api/create-payment-intent', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      customer,
      cart
    })
  });

  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.error || 'Unable to create payment intent.');
  }

  return payload;
}

async function saveOrder(paymentIntentId, customer) {
  const response = await fetch('/api/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      paymentIntentId,
      customer,
      cart
    })
  });

  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.error || 'Unable to save order.');
  }

  return payload;
}

async function showTracking(orderId) {
  trackingResult.innerHTML = 'Checking your order...';

  try {
    const response = await fetch(`/api/orders/${encodeURIComponent(orderId)}`);
    const order = await response.json();

    if (!response.ok) {
      throw new Error(order.error || 'Order not found.');
    }

    trackingResult.innerHTML = `
      <strong>Order ${order.orderId}</strong><br />
      Status: ${order.status}<br />
      Customer: ${order.customerName}<br />
      Ship to: ${order.shipping}<br />
      Last update: ${new Date(order.updatedAt).toLocaleString()}<br />
      Support: email <a href="mailto:ben.gebreselassie.finance@gmail.com">ben.gebreselassie.finance@gmail.com</a> if you need help.
    `;
  } catch (error) {
    trackingResult.innerHTML = error.message;
  }
}

checkoutForm.addEventListener('submit', async function (event) {
  event.preventDefault();

  if (!cart.length) {
    setCheckoutMessage('Add a shirt to your cart before checking out.', true);
    return;
  }

  if (!checkoutForm.checkValidity()) {
    checkoutForm.reportValidity();
    return;
  }

  if (!stripe || !card) {
    setCheckoutMessage('Stripe is not ready yet. Refresh the page and try again.', true);
    return;
  }

  const customer = {
    name: document.getElementById('customerName').value.trim(),
    email: document.getElementById('customerEmail').value.trim(),
    phone: document.getElementById('customerPhone').value.trim(),
    address: document.getElementById('street').value.trim(),
    city: document.getElementById('city').value.trim(),
    state: document.getElementById('state').value.trim(),
    zip: document.getElementById('zip').value.trim(),
    paymentMethod: 'Debit/Credit Card'
  };

  try {
    checkoutSubmitBtn.disabled = true;
    setCheckoutMessage('Preparing secure payment...');

    const { clientSecret } = await createPaymentIntent(customer);
    const result = await stripe.confirmCardPayment(clientSecret, {
      payment_method: {
        card,
        billing_details: {
          name: customer.name,
          email: customer.email,
          phone: customer.phone,
          address: {
            line1: customer.address,
            city: customer.city,
            state: customer.state,
            postal_code: customer.zip
          }
        }
      }
    });

    if (result.error) {
      throw new Error(result.error.message);
    }

    const order = await saveOrder(result.paymentIntent.id, customer);
    setCheckoutMessage(`Order ${order.orderId} is confirmed and queued for production.`);
    trackingResult.innerHTML = `
      <strong>Order placed successfully!</strong><br />
      Order ID: ${order.orderId}<br />
      Status: ${order.status}<br />
      Shipping to: ${customer.address}, ${customer.city}, ${customer.state} ${customer.zip}<br />
      Support: email <a href="mailto:ben.gebreselassie.finance@gmail.com">ben.gebreselassie.finance@gmail.com</a> if you need help.
    `;

    cart = [];
    renderCart();
    checkoutForm.reset();
    card.clear();
    window.location.href = '#tracking';
  } catch (error) {
    setCheckoutMessage(error.message, true);
  } finally {
    checkoutSubmitBtn.disabled = false;
  }
});

trackBtn.addEventListener('click', function () {
  const orderId = trackingInput.value.trim();

  if (!orderId) {
    trackingResult.innerHTML = 'Enter your order number to check the shipment status.';
    return;
  }

  showTracking(orderId);
});

photoInput.addEventListener('change', handlePhotoUpload);
shirtColorSelect.addEventListener('change', updatePreview);
shirtSizeSelect.addEventListener('change', updatePreview);
quantityInput.addEventListener('input', updatePreview);
photoScale.addEventListener('input', updatePreview);
photoRotation.addEventListener('input', updatePreview);
sloganInput.addEventListener('input', updatePreview);
textColorSelect.addEventListener('change', updatePreview);
showShadow.addEventListener('change', updatePreview);
downloadBtn.addEventListener('click', downloadMockup);
resetBtn.addEventListener('click', resetDesign);
addToCartBtn.addEventListener('click', addCurrentDesignToCart);

updatePreview();
renderCart();
initStripe();
