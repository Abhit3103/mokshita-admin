import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { cartAPI } from '../services/api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [totalQty, setTotalQty] = useState(0);
  const [subtotal, setSubtotal] = useState('0.00');
  const [loading, setLoading] = useState(false);

  const fetchCart = useCallback(async () => {
    if (!user) { setItems([]); setTotalQty(0); setSubtotal('0.00'); return; }
    try {
      setLoading(true);
      const { data } = await cartAPI.get();
      setItems(data.items || []);
      setTotalQty(data.totalQty || 0);
      setSubtotal(data.subtotal || '0.00');
    } catch {
      /* silently fail – cart badge will just be 0 */
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    Promise.resolve().then(() => {
      fetchCart();
    });
  }, [fetchCart]);

  const addItem = useCallback(async (product_id, quantity = 1) => {
    const { data } = await cartAPI.add({ product_id, quantity });
    setItems(data.items); setTotalQty(data.totalQty); setSubtotal(data.subtotal);
  }, []);

  const updateItem = useCallback(async (id, quantity) => {
    const { data } = await cartAPI.update(id, { quantity });
    setItems(data.items); setTotalQty(data.totalQty); setSubtotal(data.subtotal);
  }, []);

  const removeItem = useCallback(async (id) => {
    const { data } = await cartAPI.remove(id);
    setItems(data.items); setTotalQty(data.totalQty); setSubtotal(data.subtotal);
  }, []);

  const clearCartLocally = useCallback(() => {
    setItems([]); setTotalQty(0); setSubtotal('0.00');
  }, []);

  return (
    <CartContext.Provider value={{ items, totalQty, subtotal, loading, fetchCart, addItem, updateItem, removeItem, clearCartLocally }}>
      {children}
    </CartContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be inside CartProvider');
  return ctx;
}
