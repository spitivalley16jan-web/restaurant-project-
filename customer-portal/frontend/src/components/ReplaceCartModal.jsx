import { AlertTriangle, X } from "lucide-react";
import { useCart } from "../context/CartContext";

export default function ReplaceCartModal() {
  const { replacePrompt, confirmReplaceCart, cancelReplaceCart } = useCart();

  if (!replacePrompt) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-espresso/45 backdrop-blur-sm">
      <div className="bg-cream-card border border-espresso/10 rounded-3xl max-w-md w-full p-6 shadow-2xl animate-fade-up">
        <div className="flex items-start justify-between gap-3">
          <div className="w-11 h-11 rounded-2xl bg-peach flex items-center justify-center text-terracotta-dark shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <button
            type="button"
            onClick={cancelReplaceCart}
            aria-label="Close dialog"
            className="p-1.5 rounded-full hover:bg-cream-dark text-clay"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <h3 className="mt-4 font-serif text-xl font-semibold text-espresso">
          Start a new cart?
        </h3>
        <p className="mt-2 text-sm text-cocoa leading-relaxed">
          Your cart currently contains dishes from{" "}
          <span className="font-semibold text-espresso">
            {replacePrompt.currentRestaurantName}
          </span>
          . Orders can only come from one restaurant at a time. Would you like to clear your
          current cart and add{" "}
          <span className="font-semibold text-espresso">{replacePrompt.foodItem.name}</span> from{" "}
          <span className="font-semibold text-espresso">
            {replacePrompt.newRestaurantName}
          </span>
          ?
        </p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={cancelReplaceCart}
            className="px-4 py-2.5 rounded-full text-sm font-semibold text-cocoa hover:bg-cream-dark transition"
          >
            Keep Current Cart
          </button>
          <button
            type="button"
            onClick={confirmReplaceCart}
            className="px-5 py-2.5 rounded-full text-sm font-semibold bg-terracotta hover:bg-terracotta-dark text-cream-card transition shadow-sm"
          >
            Replace Cart & Add
          </button>
        </div>
      </div>
    </div>
  );
}
