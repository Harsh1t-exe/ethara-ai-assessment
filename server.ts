import express, { Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { eq, sql } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import { products, customers, orders, orderItems } from './src/db/schema.ts';
import { requireAuth, AuthRequest } from './src/middleware/auth.ts';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware to parse incoming JSON
  app.use(express.json());

  // API router with auth validation
  const apiRouter = express.Router();
  apiRouter.use(requireAuth);

  // ---------------------------------------------------------------------------
  // PRODUCTS API
  // ---------------------------------------------------------------------------

  // List all products
  apiRouter.get('/products', async (req: AuthRequest, res) => {
    try {
      const allProducts = await db.select().from(products).orderBy(sql`${products.id} DESC`);
      res.json(allProducts);
    } catch (err: any) {
      console.error('Error listing products:', err);
      res.status(500).json({ error: 'Failed to retrieve products' });
    }
  });

  // Get a single product
  apiRouter.get('/products/:id', async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: 'Invalid ID' });

      const prod = await db.select().from(products).where(eq(products.id, id)).limit(1);
      if (prod.length === 0) return res.status(404).json({ error: 'Product not found' });

      res.json(prod[0]);
    } catch (err: any) {
      console.error('Error fetching product:', err);
      res.status(500).json({ error: 'Error retrieving product detail' });
    }
  });

  // Create product
  apiRouter.post('/products', async (req: AuthRequest, res) => {
    try {
      const { sku, name, description, price, stock } = req.body;
      if (!sku || !name || price === undefined || stock === undefined) {
        return res.status(400).json({ error: 'Missing required product fields (sku, name, price, stock)' });
      }

      const cleanSku = String(sku).trim().toUpperCase();
      const numPrice = parseInt(price);
      const numStock = parseInt(stock);

      if (numPrice < 0) return res.status(400).json({ error: 'Price cannot be negative' });
      if (numStock < 0) return res.status(400).json({ error: 'Stock cannot be negative' });

      const newProduct = await db.insert(products)
        .values({
          sku: cleanSku,
          name: String(name).trim(),
          description: description ? String(description).trim() : null,
          price: numPrice,
          stock: numStock,
        })
        .returning();

      res.status(201).json(newProduct[0]);
    } catch (err: any) {
      console.error('Error creating product:', err);
      if (err.code === '23505') { // PostgreSQL unique key violation code
        return res.status(400).json({ error: 'A product with this SKU already exists.' });
      }
      res.status(500).json({ error: 'Failed to create product' });
    }
  });

  // Update product details
  apiRouter.put('/products/:id', async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: 'Invalid ID' });

      const { sku, name, description, price, stock } = req.body;
      if (!sku || !name || price === undefined || stock === undefined) {
        return res.status(400).json({ error: 'Missing required product fields' });
      }

      const cleanSku = String(sku).trim().toUpperCase();
      const numPrice = parseInt(price);
      const numStock = parseInt(stock);

      if (numPrice < 0) return res.status(400).json({ error: 'Price cannot be negative' });
      if (numStock < 0) return res.status(400).json({ error: 'Stock cannot be negative' });

      const updated = await db.update(products)
        .set({
          sku: cleanSku,
          name: String(name).trim(),
          description: description ? String(description).trim() : null,
          price: numPrice,
          stock: numStock,
        })
        .where(eq(products.id, id))
        .returning();

      if (updated.length === 0) return res.status(404).json({ error: 'Product not found' });
      res.json(updated[0]);
    } catch (err: any) {
      console.error('Error updating product:', err);
      if (err.code === '23505') {
        return res.status(400).json({ error: 'A product with this SKU already exists.' });
      }
      res.status(500).json({ error: 'Failed to update product' });
    }
  });

  // Delete product
  apiRouter.delete('/products/:id', async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: 'Invalid ID' });

      const deleted = await db.delete(products).where(eq(products.id, id)).returning();
      if (deleted.length === 0) return res.status(404).json({ error: 'Product not found' });

      res.json({ success: true, message: 'Product deleted' });
    } catch (err: any) {
      console.error('Error deleting product:', err);
      res.status(500).json({ error: 'Failed to delete product. Make sure it is not referenced in existing orders.' });
    }
  });

  // ---------------------------------------------------------------------------
  // CUSTOMERS API
  // ---------------------------------------------------------------------------

  // List all customers
  apiRouter.get('/customers', async (req: AuthRequest, res) => {
    try {
      const allCustomers = await db.select().from(customers).orderBy(sql`${customers.id} DESC`);
      res.json(allCustomers);
    } catch (err: any) {
      console.error('Error listing customers:', err);
      res.status(500).json({ error: 'Failed to retrieve customers' });
    }
  });

  // Get a single customer
  apiRouter.get('/customers/:id', async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: 'Invalid ID' });

      const cust = await db.select().from(customers).where(eq(customers.id, id)).limit(1);
      if (cust.length === 0) return res.status(404).json({ error: 'Customer not found' });

      res.json(cust[0]);
    } catch (err: any) {
      console.error('Error fetching customer:', err);
      res.status(500).json({ error: 'Error retrieving customer details' });
    }
  });

  // Create customer
  apiRouter.post('/customers', async (req: AuthRequest, res) => {
    try {
      const { name, email, phone, address } = req.body;
      if (!name || !email) {
        return res.status(400).json({ error: 'Missing name or email' });
      }

      const cleanEmail = String(email).trim().toLowerCase();

      const newCustomer = await db.insert(customers)
        .values({
          name: String(name).trim(),
          email: cleanEmail,
          phone: phone ? String(phone).trim() : null,
          address: address ? String(address).trim() : null,
        })
        .returning();

      res.status(201).json(newCustomer[0]);
    } catch (err: any) {
      console.error('Error creating customer:', err);
      if (err.code === '23505') {
        return res.status(400).json({ error: 'A customer with this email address already exists.' });
      }
      res.status(500).json({ error: 'Failed to create customer' });
    }
  });

  // Update customer
  apiRouter.put('/customers/:id', async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: 'Invalid ID' });

      const { name, email, phone, address } = req.body;
      if (!name || !email) {
        return res.status(400).json({ error: 'Missing name or email' });
      }

      const cleanEmail = String(email).trim().toLowerCase();

      const updated = await db.update(customers)
        .set({
          name: String(name).trim(),
          email: cleanEmail,
          phone: phone ? String(phone).trim() : null,
          address: address ? String(address).trim() : null,
        })
        .where(eq(customers.id, id))
        .returning();

      if (updated.length === 0) return res.status(404).json({ error: 'Customer not found' });
      res.json(updated[0]);
    } catch (err: any) {
      console.error('Error updating customer:', err);
      if (err.code === '23505') {
        return res.status(400).json({ error: 'A customer with this email address already exists.' });
      }
      res.status(500).json({ error: 'Failed to update customer' });
    }
  });

  // Delete customer
  apiRouter.delete('/customers/:id', async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: 'Invalid ID' });

      const deleted = await db.delete(customers).where(eq(customers.id, id)).returning();
      if (deleted.length === 0) return res.status(404).json({ error: 'Customer not found' });

      res.json({ success: true, message: 'Customer deleted' });
    } catch (err: any) {
      console.error('Error deleting customer:', err);
      res.status(500).json({ error: 'Failed to delete customer. Make sure they have no past orders.' });
    }
  });

  // ---------------------------------------------------------------------------
  // ORDERS API & BUSINESS RULES
  // ---------------------------------------------------------------------------

  // List all orders (with customer info)
  apiRouter.get('/orders', async (req: AuthRequest, res) => {
    try {
      const allOrders = await db.select({
        id: orders.id,
        customerId: orders.customerId,
        customerName: customers.name,
        customerEmail: customers.email,
        orderDate: orders.orderDate,
        status: orders.status,
        totalPrice: orders.totalPrice,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .innerJoin(customers, eq(orders.customerId, customers.id))
      .orderBy(sql`${orders.id} DESC`);

      res.json(allOrders);
    } catch (err: any) {
      console.error('Error listing orders:', err);
      res.status(500).json({ error: 'Failed to retrieve orders' });
    }
  });

  // Get a single order with items
  apiRouter.get('/orders/:id', async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) return res.status(400).json({ error: 'Invalid ID' });

      const orderList = await db.select({
        id: orders.id,
        customerId: orders.customerId,
        customerName: customers.name,
        customerEmail: customers.email,
        orderDate: orders.orderDate,
        status: orders.status,
        totalPrice: orders.totalPrice,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .innerJoin(customers, eq(orders.customerId, customers.id))
      .where(eq(orders.id, id))
      .limit(1);

      if (orderList.length === 0) {
        return res.status(404).json({ error: 'Order not found' });
      }

      const items = await db.select({
        id: orderItems.id,
        productId: orderItems.productId,
        productName: products.name,
        productSku: products.sku,
        quantity: orderItems.quantity,
        pricePerUnit: orderItems.pricePerUnit,
      })
      .from(orderItems)
      .innerJoin(products, eq(orderItems.productId, products.id))
      .where(eq(orderItems.orderId, id));

      res.json({
        ...orderList[0],
        items,
      });
    } catch (err: any) {
      console.error('Error fetching order detail:', err);
      res.status(500).json({ error: 'Error retrieving order' });
    }
  });

  // Create order with strict TRANSACTION boundaries
  // Business Rules:
  // - Inventory validation before placing order
  // - Automatic stock reduction when orders are placed
  // - Ensure orders cannot be created when product stock is insufficient
  apiRouter.post('/orders', async (req: AuthRequest, res) => {
    const { customerId, items } = req.body; // items = [{ productId: X, quantity: Y }]

    if (!customerId || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Invalid order input. Missing customer or items.' });
    }

    try {
      // Execute as a database transaction
      const resultOrder = await db.transaction(async (tx) => {
        // 1. Verify customer exists
        const cust = await tx.select().from(customers).where(eq(customers.id, customerId)).limit(1);
        if (cust.length === 0) {
          throw new Error('Customer does not exist.');
        }

        let accumulatedTotal = 0;
        const lineItemsToInsert = [];

        // 2. Validate inventory for all items ATOMICALLY
        for (const item of items) {
          const qty = parseInt(item.quantity);
          const pId = parseInt(item.productId);

          if (isNaN(qty) || qty <= 0) {
            throw new Error(`Quantity for product ID ${item.productId} must be greater than 0.`);
          }

          // Fetch product
          const prodList = await tx.select().from(products).where(eq(products.id, pId)).limit(1);
          if (prodList.length === 0) {
            throw new Error(`Product with ID ${pId} not found.`);
          }

          const productRecord = prodList[0];

          // Inventory validation check
          if (productRecord.stock < qty) {
            throw new Error(`Insufficient stock for product "${productRecord.name}" (SKU: ${productRecord.sku}). Requested: ${qty}, Available: ${productRecord.stock}.`);
          }

          const linePrice = productRecord.price * qty;
          accumulatedTotal += linePrice;

          lineItemsToInsert.push({
            productId: pId,
            quantity: qty,
            pricePerUnit: productRecord.price,
            productRecord,
          });
        }

        // 3. Decrement product stock levels
        for (const line of lineItemsToInsert) {
          const newStock = line.productRecord.stock - line.quantity;
          await tx.update(products)
            .set({ stock: newStock })
            .where(eq(products.id, line.productId));
        }

        // 4. Create the Order
        const newOrder = await tx.insert(orders)
          .values({
            customerId,
            totalPrice: accumulatedTotal,
            status: 'completed', // Defaults to completed once stock is verified and reduced
          })
          .returning();

        const createdOrder = newOrder[0];

        // 5. Insert order item records
        for (const line of lineItemsToInsert) {
          await tx.insert(orderItems)
            .values({
              orderId: createdOrder.id,
              productId: line.productId,
              quantity: line.quantity,
              pricePerUnit: line.pricePerUnit,
            });
        }

        return createdOrder;
      });

      res.status(201).json(resultOrder);
    } catch (err: any) {
      console.error('Error placing order:', err);
      // Give semantic messages to frontend
      res.status(400).json({ error: err.message || 'Failed to place order due to server error.' });
    }
  });

  // Cancel order (optional, restores stock)
  apiRouter.post('/orders/:id/cancel', async (req: AuthRequest, res) => {
    try {
      const orderId = parseInt(req.params.id);
      if (isNaN(orderId)) return res.status(400).json({ error: 'Invalid order ID' });

      const result = await db.transaction(async (tx) => {
        // Fetch order
        const ordList = await tx.select().from(orders).where(eq(orders.id, orderId)).limit(1);
        if (ordList.length === 0) {
          throw new Error('Order not found');
        }

        const orderRecord = ordList[0];
        if (orderRecord.status === 'cancelled') {
          throw new Error('Order is already cancelled');
        }

        // Fetch all order items
        const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, orderId));

        // Restore stock for all products
        for (const item of items) {
          await tx.update(products)
            .set({ stock: sql`${products.stock} + ${item.quantity}` })
            .where(eq(products.id, item.productId));
        }

        // Set order status to cancelled
        const updated = await tx.update(orders)
          .set({ status: 'cancelled' })
          .where(eq(orders.id, orderId))
          .returning();

        return updated[0];
      });

      res.json(result);
    } catch (err: any) {
      console.error('Error cancelling order:', err);
      res.status(400).json({ error: err.message || 'Failed to cancel order.' });
    }
  });


  // Mount API router
  app.use('/api', apiRouter);

  // ---------------------------------------------------------------------------
  // VITE OR STATIC FRONTEND SERVING
  // ---------------------------------------------------------------------------
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Inventory server bootstrapped and listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
