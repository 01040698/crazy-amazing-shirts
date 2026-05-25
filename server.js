require('dotenv').config();

const fs = require('fs/promises');
const path = require('path');

const express = require('express');
const Stripe = require('stripe');

const app = express();
const port = Number(process.env.PORT || 3000);

if (!process.env.STRIPE_SECRET_KEY) {
  console.error('Missing STRIPE_SECRET_KEY. Add it to your .env file before starting the server.');
  process.exit(1);
}

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2024-06-20'
});

const ordersPath = path.join(__dirname, 'data', 'orders.json');
const shippingFee = 5.95;
const sizeAdjustments = { S: 0, M: 0, L: 1.5, XL: 3 };

function calculatePricing(cartItems) {
  const totalCost = cartItems.reduce((sum, item) => {
    const unitCost = 10.5 + (sizeAdjustments[item.size] || 0) + 3.5 + 0.5;
    return sum + unitCost * Number(item.quantity || 1);
  }, 0);

  const shirtPrice = Number((totalCost * 1.35).toFixed(2));
  const total = Number((shirtPrice + shippingFee).toFixed(2));

  return {
    totalCost: Number(totalCost.toFixed(2)),
    shirtPrice,
    shippingFee,
    total
  };
}

async function loadOrders() {
  try {
    const raw = await fs.readFile(ordersPath, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (error) {
    if (error.code === 'ENOENT') {
      await fs.mkdir(path.dirname(ordersPath), { recursive: true });
      await fs.writeFile(ordersPath, JSON.stringify({}, null, 2));
      return {};
    }

    throw error;
  }
}

async function saveOrders(orders) {
  await fs.mkdir(path.dirname(ordersPath), { recursive: true });
  await fs.writeFile(ordersPath, JSON.stringify(orders, null, 2));
}

function makeOrderId() {
  const prefix = 'CAS';
  const random = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${Date.now().toString().slice(-6)}-${random}`;
}

function normalizeCart(cartItems) {
  return (cartItems || []).map((item) => ({
    size: item.size,
    quantity: Number(item.quantity || 1),
    slogan: String(item.slogan || 'Made with AI Photo Studio')
  }));
}

app.use(express.json({ limit: '1mb' }));
app.use(express.static(__dirname));

app.get('/api/config', (_req, res) => {
  res.json({
    publishableKey: process.env.STRIPE_PUBLISHABLE_KEY || ''
  });
});

app.post('/api/create-payment-intent', async (req, res) => {
  const cartItems = normalizeCart(req.body.cart);
  const customer = req.body.customer;

  if (!cartItems.length) {
    return res.status(400).json({ error: 'Add at least one shirt to your cart before checkout.' });
  }

  if (!customer || !customer.name || !customer.email || !customer.phone || !customer.address || !customer.city || !customer.state || !customer.zip) {
    return res.status(400).json({ error: 'Missing shipping details.' });
  }

  const pricing = calculatePricing(cartItems);
  const amount = Math.round(pricing.total * 100);

  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency: 'usd',
      automatic_payment_methods: { enabled: true },
      description: `Crazy Amazing Shirts order for ${customer.email}`,
      metadata: {
        customerEmail: customer.email,
        customerName: customer.name,
        orderSource: 'web'
      }
    });

    return res.json({
      clientSecret: paymentIntent.client_secret,
      amount,
      pricing,
      orderSummary: {
        shippingFee: pricing.shippingFee,
        total: pricing.total,
        items: cartItems
      }
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Stripe payment could not be created right now.' });
  }
});

app.post('/api/orders', async (req, res) => {
  const { paymentIntentId, customer, cart } = req.body;

  if (!paymentIntentId || !customer || !cart || !cart.length) {
    return res.status(400).json({ error: 'Missing order details.' });
  }

  try {
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

    if (paymentIntent.status !== 'succeeded') {
      return res.status(400).json({ error: 'Payment has not been completed yet.' });
    }

    const pricing = calculatePricing(normalizeCart(cart));
    const orderId = makeOrderId();
    const order = {
      orderId,
      customerName: customer.name,
      customerEmail: customer.email,
      customerPhone: customer.phone,
      shipping: `${customer.address}, ${customer.city}, ${customer.state} ${customer.zip}`,
      paymentIntentId,
      paymentMethod: customer.paymentMethod,
      items: normalizeCart(cart),
      total: pricing.total,
      shippingFee: pricing.shippingFee,
      status: 'Queued at factory',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const orders = await loadOrders();
    orders[orderId] = order;
    await saveOrders(orders);

    return res.json({ success: true, orderId, status: order.status });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Order could not be saved right now.' });
  }
});

app.get('/api/orders/:orderId', async (req, res) => {
  const orders = await loadOrders();
  const order = orders[req.params.orderId];

  if (!order) {
    return res.status(404).json({ error: 'Order not found.' });
  }

  res.json(order);
});

app.use((err, req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Server error' });
});

app.listen(port, () => {
  console.log(`Crazy Amazing Shirts server is running at http://localhost:${port}`);
});
