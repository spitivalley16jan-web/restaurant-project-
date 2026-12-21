import { createContext, useCallback, useContext, useEffect, useState } from "react";
import api, { getErrorMessage } from "../api/client";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";

const CartContext = createContext(null);

const GUEST_CART_KEY = "savora_guest_cart";

const EMPTY_CART = {
  id: null,
  restaurant: null,
  items: [],
  item_count: 0,
  subtotal: "0.00",
  delivery_fee: "0.00",
  total_amount: "0.00",
};

function loadGuestCart() {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    if (!raw) return EMPTY_CART;
    return JSON.parse(raw);
  } catch {
    return EMPTY_CART;
  }
}

function computeGuestTotals(items, restaurant) {
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotalNum = items.reduce((sum, i) => sum + Number(i.unit_price) * i.quantity, 0);
  const deliveryNum = items.length > 0 && restaurant ? Number(restaurant.delivery_fee || 0) : 0;
  const totalNum = subtotalNum + deliveryNum;
  return {
    id: null,
    restaurant: items.length > 0 ? restaurant : null,
    items: items.map((i) => ({
      ...i,
      line_total: (Number(i.unit_price) * i.quantity).toFixed(2),
    })),
    item_count: itemCount,
    subtotal: subtotalNum.toFixed(2),
    delivery_fee: deliveryNum.toFixed(2),
    total_amount: totalNum.toFixed(2),
  };
}

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [cart, setCart] = useState(EMPTY_CART);
  const [cartLoading, setCartLoading] = useState(false);
  const [replacePrompt, setReplacePrompt] = useState(null);

  const fetchServerCart = useCallback(async () => {
    setCartLoading(true);
    try {
      const res = await api.get("/api/cart");
      setCart(res.data);
    } catch (err) {
      showToast(getErrorMessage(err, "Failed to load your cart."), "error");
    } finally {
      setCartLoading(false);
    }
  }, [showToast]);

  // Sync guest cart items into backend cart right after login/registration
  useEffect(() => {
    if (!isAuthenticated) {
      setCart(loadGuestCart());
      return;
    }

    const syncAndFetch = async () => {
      const guestCart = loadGuestCart();
      if (guestCart.items && guestCart.items.length > 0) {
        setCartLoading(true);
        try {
          for (const item of guestCart.items) {
            await api.post("/api/cart/items", {
              food_item_id: item.food_item_id,
              quantity: item.quantity,
              replace_cart: false,
            });
          }
          localStorage.removeItem(GUEST_CART_KEY);
          showToast("Your saved cart items were synced to your account.", "success");
        } catch {
          // If server cart already has a different restaurant, leave server cart intact
          localStorage.removeItem(GUEST_CART_KEY);
        }
      }
      await fetchServerCart();
    };

    syncAndFetch();
  }, [isAuthenticated, fetchServerCart, showToast]);

  const saveGuestCart = (nextCart) => {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(nextCart));
    setCart(nextCart);
  };

  const addToCart = async (foodItem, quantity = 1, replaceCart = false, restaurantMeta = null) => {
    if (isAuthenticated) {
      try {
        const res = await api.post("/api/cart/items", {
          food_item_id: foodItem.id,
          quantity,
          replace_cart: replaceCart,
        });
        setCart(res.data);
        setReplacePrompt(null);
        showToast(`Added ${foodItem.name} to your cart`, "success");
        return true;
      } catch (err) {
        const detail = err?.response?.data?.detail;
        if (err?.response?.status === 409 && detail?.code === "DIFFERENT_RESTAURANT") {
          setReplacePrompt({
            foodItem,
            quantity,
            restaurantMeta,
            currentRestaurantName: detail.current_restaurant_name,
            newRestaurantName: detail.new_restaurant_name,
          });
          return false;
        }
        showToast(getErrorMessage(err, "Could not add item to cart."), "error");
        return false;
      }
    }

    // Guest local cart (synced upon login/register before checkout)
    let restaurant = restaurantMeta || cart.restaurant;
    if (!restaurant || restaurant.id !== foodItem.restaurant_id) {
      if (cart.items.length > 0 && cart.restaurant?.id !== foodItem.restaurant_id && !replaceCart) {
        setReplacePrompt({
          foodItem,
          quantity,
          restaurantMeta,
          currentRestaurantName: cart.restaurant?.name || "another restaurant",
          newRestaurantName: foodItem.restaurant_name || "this restaurant",
        });
        return false;
      }
      if (!restaurantMeta) {
        try {
          const restRes = await api.get(`/api/restaurants/${foodItem.restaurant_id}`);
          restaurant = restRes.data;
        } catch {
          restaurant = {
            id: foodItem.restaurant_id,
            name: foodItem.restaurant_name || "Partner Kitchen",
            delivery_fee: "2.49",
          };
        }
      }
    }

    const baseItems = replaceCart ? [] : [...cart.items];
    const existingIdx = baseItems.findIndex((i) => i.food_item_id === foodItem.id);
    if (existingIdx >= 0) {
      baseItems[existingIdx] = {
        ...baseItems[existingIdx],
        quantity: Math.min(baseItems[existingIdx].quantity + quantity, 50),
      };
    } else {
      baseItems.push({
        id: foodItem.id,
        food_item_id: foodItem.id,
        name: foodItem.name,
        description: foodItem.description,
        image_url: foodItem.image_url,
        unit_price: Number(foodItem.price).toFixed(2),
        quantity,
      });
    }

    const nextCart = computeGuestTotals(baseItems, restaurant);
    saveGuestCart(nextCart);
    setReplacePrompt(null);
    showToast(`Added ${foodItem.name} to your cart`, "success");
    return true;
  };

  const confirmReplaceCart = async () => {
    if (!replacePrompt) return;
    await addToCart(
      replacePrompt.foodItem,
      replacePrompt.quantity,
      true,
      replacePrompt.restaurantMeta
    );
  };

  const cancelReplaceCart = () => setReplacePrompt(null);

  const updateQuantity = async (cartItemId, quantity) => {
    if (isAuthenticated) {
      try {
        const res = await api.put(`/api/cart/items/${cartItemId}`, { quantity });
        setCart(res.data);
        if (quantity === 0) {
          showToast("Item removed from cart", "info");
        }
      } catch (err) {
        showToast(getErrorMessage(err, "Failed to update quantity."), "error");
      }
      return;
    }

    const updated =
      quantity <= 0
        ? cart.items.filter((i) => i.id !== cartItemId)
        : cart.items.map((i) => (i.id === cartItemId ? { ...i, quantity } : i));
    saveGuestCart(computeGuestTotals(updated, cart.restaurant));
  };

  const removeItem = async (cartItemId) => {
    if (isAuthenticated) {
      try {
        const res = await api.delete(`/api/cart/items/${cartItemId}`);
        setCart(res.data);
        showToast("Item removed from cart", "info");
      } catch (err) {
        showToast(getErrorMessage(err, "Failed to remove item."), "error");
      }
      return;
    }

    const updated = cart.items.filter((i) => i.id !== cartItemId);
    saveGuestCart(computeGuestTotals(updated, cart.restaurant));
    showToast("Item removed from cart", "info");
  };

  const clearCart = async () => {
    if (isAuthenticated) {
      try {
        await api.delete("/api/cart");
        setCart(EMPTY_CART);
        showToast("Cart cleared", "info");
      } catch (err) {
        showToast(getErrorMessage(err, "Failed to clear cart."), "error");
      }
      return;
    }

    localStorage.removeItem(GUEST_CART_KEY);
    setCart(EMPTY_CART);
    showToast("Cart cleared", "info");
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        cartLoading,
        replacePrompt,
        fetchServerCart,
        addToCart,
        confirmReplaceCart,
        cancelReplaceCart,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
