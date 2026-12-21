"""Shopping cart routes enforcing single-restaurant cart and server-side totals."""

from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.auth import get_current_user
from app.database import get_db
from app.models import Cart, CartItem, FoodItem, Restaurant, User
from app.schemas import (
    AddToCartRequest,
    CartItemOut,
    CartOut,
    MessageResponse,
    RestaurantSummaryOut,
    UpdateCartItemRequest,
)

router = APIRouter(prefix="/api/cart", tags=["Shopping Cart"])


def get_or_create_cart(db: Session, user_id: int) -> Cart:
    """Fetch the customer's cart or create an empty one."""
    cart = (
        db.query(Cart)
        .options(
            joinedload(Cart.restaurant),
            joinedload(Cart.items).joinedload(CartItem.food_item),
        )
        .filter(Cart.user_id == user_id)
        .first()
    )
    if not cart:
        cart = Cart(user_id=user_id)
        db.add(cart)
        db.commit()
        db.refresh(cart)
    return cart


def build_cart_response(cart: Cart) -> CartOut:
    """Compute subtotal, delivery fee, and final total strictly on the backend."""
    items_out: list[CartItemOut] = []
    subtotal = Decimal("0.00")
    item_count = 0

    for ci in sorted(cart.items, key=lambda x: x.id):
        food = ci.food_item
        if not food:
            continue
        unit_price = Decimal(str(food.price))
        line_total = (unit_price * ci.quantity).quantize(Decimal("0.01"))
        subtotal += line_total
        item_count += ci.quantity
        items_out.append(
            CartItemOut(
                id=ci.id,
                food_item_id=food.id,
                name=food.name,
                description=food.description,
                image_url=food.image_url,
                unit_price=unit_price,
                quantity=ci.quantity,
                line_total=line_total,
            )
        )

    delivery_fee = Decimal("0.00")
    restaurant_out = None
    if cart.restaurant and len(items_out) > 0:
        restaurant_out = RestaurantSummaryOut.model_validate(cart.restaurant)
        delivery_fee = Decimal(str(cart.restaurant.delivery_fee)).quantize(Decimal("0.01"))

    total_amount = (subtotal + delivery_fee).quantize(Decimal("0.01"))

    return CartOut(
        id=cart.id,
        restaurant=restaurant_out,
        items=items_out,
        item_count=item_count,
        subtotal=subtotal.quantize(Decimal("0.01")),
        delivery_fee=delivery_fee,
        total_amount=total_amount,
    )


@router.get("", response_model=CartOut)
def get_cart(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Retrieve the signed-in customer's shopping cart."""
    cart = get_or_create_cart(db, current_user.id)
    return build_cart_response(cart)


@router.post("/items", response_model=CartOut)
def add_item_to_cart(
    payload: AddToCartRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Add a dish to the cart, enforcing the single-restaurant-per-cart rule."""
    food_item = (
        db.query(FoodItem)
        .options(joinedload(FoodItem.restaurant))
        .filter(FoodItem.id == payload.food_item_id)
        .first()
    )
    if not food_item or not food_item.is_available:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Food item is unavailable or does not exist.",
        )

    restaurant: Restaurant = food_item.restaurant
    if not restaurant or not restaurant.is_open:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This restaurant is currently closed.",
        )

    cart = get_or_create_cart(db, current_user.id)

    # Enforce single restaurant rule when cart already has items
    if cart.items and cart.restaurant_id and cart.restaurant_id != restaurant.id:
        if not payload.replace_cart:
            current_name = cart.restaurant.name if cart.restaurant else "another restaurant"
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "DIFFERENT_RESTAURANT",
                    "message": (
                        f"Your cart has items from {current_name}. "
                        f"Clear it to add dishes from {restaurant.name}?"
                    ),
                    "current_restaurant_name": current_name,
                    "new_restaurant_name": restaurant.name,
                },
            )
        # User confirmed replacing the existing cart
        for existing_item in list(cart.items):
            db.delete(existing_item)
        db.flush()
        cart.restaurant_id = restaurant.id

    if not cart.restaurant_id or not cart.items:
        cart.restaurant_id = restaurant.id

    existing_ci = (
        db.query(CartItem)
        .filter(CartItem.cart_id == cart.id, CartItem.food_item_id == food_item.id)
        .first()
    )
    if existing_ci:
        existing_ci.quantity = min(existing_ci.quantity + payload.quantity, 50)
    else:
        db.add(CartItem(cart_id=cart.id, food_item_id=food_item.id, quantity=payload.quantity))

    db.commit()
    db.expire_all()
    refreshed = get_or_create_cart(db, current_user.id)
    return build_cart_response(refreshed)


@router.put("/items/{item_id}", response_model=CartOut)
def update_cart_item(
    item_id: int,
    payload: UpdateCartItemRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update a cart item's quantity, or remove it if quantity is 0."""
    cart = get_or_create_cart(db, current_user.id)
    cart_item = (
        db.query(CartItem)
        .filter(CartItem.id == item_id, CartItem.cart_id == cart.id)
        .first()
    )
    if not cart_item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Cart item not found.")

    if payload.quantity == 0:
        db.delete(cart_item)
        db.flush()
        remaining = db.query(CartItem).filter(CartItem.cart_id == cart.id).count()
        if remaining == 0:
            cart.restaurant_id = None
    else:
        cart_item.quantity = payload.quantity

    db.commit()
    db.expire_all()
    refreshed = get_or_create_cart(db, current_user.id)
    return build_cart_response(refreshed)


@router.delete("/items/{item_id}", response_model=CartOut)
def remove_cart_item(
    item_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Remove a specific item from the cart."""
    cart = get_or_create_cart(db, current_user.id)
    cart_item = (
        db.query(CartItem)
        .filter(CartItem.id == item_id, CartItem.cart_id == cart.id)
        .first()
    )
    if not cart_item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Cart item not found.")

    db.delete(cart_item)
    db.flush()
    remaining = db.query(CartItem).filter(CartItem.cart_id == cart.id).count()
    if remaining == 0:
        cart.restaurant_id = None

    db.commit()
    db.expire_all()
    refreshed = get_or_create_cart(db, current_user.id)
    return build_cart_response(refreshed)


@router.delete("", response_model=MessageResponse)
def clear_cart(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Remove all items from the customer's shopping cart."""
    cart = get_or_create_cart(db, current_user.id)
    db.query(CartItem).filter(CartItem.cart_id == cart.id).delete()
    cart.restaurant_id = None
    db.commit()
    return MessageResponse(message="Shopping cart cleared.")
