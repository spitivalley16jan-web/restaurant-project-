"""Checkout, order history, order details, and cancellation routes."""

from datetime import datetime, timezone
from decimal import Decimal
import secrets

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.auth import get_current_user
from app.database import get_db
from app.models import (
    Cart,
    CartItem,
    CustomerAddress,
    Order,
    OrderItem,
    OrderStatusHistory,
    Payment,
    User,
)
from app.schemas import CheckoutRequest, OrderOut

router = APIRouter(prefix="/api/orders", tags=["Checkout & Orders"])

CANCELLABLE_STATUSES = {"pending", "confirmed"}


def generate_order_number() -> str:
    """Generate a unique, readable order code such as SAV-20261221-A1B2C3."""
    date_part = datetime.now(timezone.utc).strftime("%Y%m%d")
    random_part = secrets.token_hex(3).upper()
    return f"SAV-{date_part}-{random_part}"


def serialize_order(order: Order) -> OrderOut:
    """Convert an Order ORM object into OrderOut with cancellability flag."""
    out = OrderOut.model_validate(order)
    out.can_cancel = order.status in CANCELLABLE_STATUSES
    return out


@router.post("/checkout", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
def checkout(
    payload: CheckoutRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create a verified order from the authenticated customer's cart."""
    cart = (
        db.query(Cart)
        .options(
            joinedload(Cart.restaurant),
            joinedload(Cart.items).joinedload(CartItem.food_item),
        )
        .filter(Cart.user_id == current_user.id)
        .first()
    )

    if not cart or not cart.items or not cart.restaurant:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Your cart is empty. Add items before checking out.",
        )

    restaurant = cart.restaurant
    if not restaurant.is_open:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"{restaurant.name} is currently closed.",
        )

    address = (
        db.query(CustomerAddress)
        .filter(
            CustomerAddress.id == payload.address_id,
            CustomerAddress.user_id == current_user.id,
        )
        .first()
    )
    if not address:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Selected delivery address was not found.",
        )

    # Calculate totals exclusively from persisted database prices
    subtotal = Decimal("0.00")
    order_items_to_create: list[OrderItem] = []

    for ci in cart.items:
        food = ci.food_item
        if not food or not food.is_available:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="One or more items in your cart are no longer available.",
            )
        if food.restaurant_id != restaurant.id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="All items in an order must come from the same restaurant.",
            )
        unit_price = Decimal(str(food.price)).quantize(Decimal("0.01"))
        line_total = (unit_price * ci.quantity).quantize(Decimal("0.01"))
        subtotal += line_total
        order_items_to_create.append(
            OrderItem(
                food_item_id=food.id,
                food_name=food.name,
                food_image_url=food.image_url,
                unit_price=unit_price,
                quantity=ci.quantity,
                line_total=line_total,
            )
        )

    minimum_order = Decimal(str(restaurant.minimum_order)).quantize(Decimal("0.01"))
    if subtotal < minimum_order:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Minimum order for {restaurant.name} is ${minimum_order:.2f}.",
        )

    delivery_fee = Decimal(str(restaurant.delivery_fee)).quantize(Decimal("0.01"))
    total_amount = (subtotal + delivery_fee).quantize(Decimal("0.01"))

    address_snapshot = (
        f"{address.label} — {address.recipient_name} ({address.phone}), "
        f"{address.street_address}, {address.city} {address.postal_code}"
    )
    if address.delivery_instructions:
        address_snapshot += f" | Note: {address.delivery_instructions}"

    order_number = generate_order_number()
    while db.query(Order).filter(Order.order_number == order_number).first():
        order_number = generate_order_number()

    order = Order(
        order_number=order_number,
        user_id=current_user.id,
        restaurant_id=restaurant.id,
        restaurant_name=restaurant.name,
        status="pending",
        subtotal=subtotal.quantize(Decimal("0.01")),
        delivery_fee=delivery_fee,
        total_amount=total_amount,
        delivery_address_snapshot=address_snapshot,
        special_instructions=(payload.special_instructions or "").strip(),
    )
    db.add(order)
    db.flush()

    db.add(
        OrderStatusHistory(
            order_id=order.id,
            from_status="",
            to_status="pending",
            changed_by_user_id=current_user.id,
            changed_by_role="customer",
            note="Order placed by customer",
        )
    )

    for oi in order_items_to_create:
        oi.order_id = order.id
        db.add(oi)

    is_online = payload.payment_method == "demo_online"
    tx_prefix = "DEMO-PAY" if is_online else "COD"
    tx_suffix = secrets.token_hex(4).upper()
    payment = Payment(
        order_id=order.id,
        method=payload.payment_method,
        status="paid" if is_online else "pending",
        amount=total_amount,
        transaction_reference=f"{tx_prefix}-{tx_suffix}",
        paid_at=datetime.now(timezone.utc) if is_online else None,
    )
    db.add(payment)

    # Clear cart after successful order creation
    db.query(CartItem).filter(CartItem.cart_id == cart.id).delete()
    cart.restaurant_id = None

    db.commit()

    created_order = (
        db.query(Order)
        .options(joinedload(Order.items), joinedload(Order.payment))
        .filter(Order.id == order.id)
        .first()
    )
    return serialize_order(created_order)


@router.get("", response_model=list[OrderOut])
def list_my_orders(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return the signed-in customer's own order history."""
    orders = (
        db.query(Order)
        .options(joinedload(Order.items), joinedload(Order.payment))
        .filter(Order.user_id == current_user.id)
        .order_by(Order.created_at.desc())
        .all()
    )
    return [serialize_order(o) for o in orders]


@router.get("/{order_id}", response_model=OrderOut)
def get_order_detail(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return details for a single order owned by the current customer."""
    order = (
        db.query(Order)
        .options(joinedload(Order.items), joinedload(Order.payment))
        .filter(Order.id == order_id, Order.user_id == current_user.id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")
    return serialize_order(order)


@router.post("/{order_id}/cancel", response_model=OrderOut)
def cancel_order(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Cancel an eligible order owned by the current customer."""
    order = (
        db.query(Order)
        .options(joinedload(Order.items), joinedload(Order.payment))
        .filter(Order.id == order_id, Order.user_id == current_user.id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")

    if order.status not in CANCELLABLE_STATUSES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Orders with status '{order.status}' can no longer be cancelled.",
        )

    prev_status = order.status
    order.status = "cancelled"
    if order.payment and order.payment.status == "paid":
        order.payment.status = "refunded"

    db.add(
        OrderStatusHistory(
            order_id=order.id,
            from_status=prev_status,
            to_status="cancelled",
            changed_by_user_id=current_user.id,
            changed_by_role="customer",
            note="Cancelled by customer",
        )
    )

    db.commit()
    db.refresh(order)
    return serialize_order(order)
