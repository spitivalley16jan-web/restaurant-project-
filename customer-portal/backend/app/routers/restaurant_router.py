"""Restaurant Partner Portal routes: registration, auth, profile, menu, orders, and sales reports."""

import base64
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from pathlib import Path
import re
import secrets
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.auth import (
    create_access_token,
    get_current_restaurant_owner,
    hash_password,
    verify_password,
)
from app.database import get_db
from app.models import (
    CartItem,
    FoodCategory,
    FoodImage,
    FoodItem,
    Order,
    OrderItem,
    OrderStatusHistory,
    Restaurant,
    RestaurantDocument,
    User,
)
from app.schemas import (
    BestSellingDishOut,
    CategoryOut,
    ChangePasswordRequest,
    FoodItemOut,
    ImageUploadRequest,
    ImageUploadResponse,
    LoginRequest,
    MessageResponse,
    MonthlySalesOut,
    OrderItemOut,
    OrderStatusHistoryOut,
    RejectOrderRequest,
    RestaurantAuthResponse,
    RestaurantDashboardOut,
    RestaurantFoodCreateRequest,
    RestaurantFoodUpdateRequest,
    RestaurantOrderOut,
    RestaurantOwnerSummaryOut,
    RestaurantProfileUpdateRequest,
    RestaurantRegisterRequest,
    RestaurantReportsOut,
    SalesPointOut,
    ToggleFoodAvailabilityRequest,
    UserOut,
)

router = APIRouter(prefix="/api/restaurant", tags=["Restaurant Portal"])

UPLOADS_DIR = Path(__file__).resolve().parent.parent.parent / "uploads"


def _slugify(text: str) -> str:
    cleaned = re.sub(r"[^a-z0-9]+", "-", text.strip().lower()).strip("-")
    return cleaned or "kitchen"


def _serialize_food_item(item: FoodItem, restaurant_name: str = "") -> FoodItemOut:
    return FoodItemOut(
        id=item.id,
        restaurant_id=item.restaurant_id,
        restaurant_name=restaurant_name or (item.restaurant.name if item.restaurant else ""),
        category_id=item.category_id,
        category_name=item.category.name if item.category else "",
        name=item.name,
        description=item.description,
        price=Decimal(str(item.price)).quantize(Decimal("0.01")),
        image_url=item.image_url,
        card_aspect=item.card_aspect,
        collection_tag=item.collection_tag,
        is_vegetarian=item.is_vegetarian,
        is_recommended=item.is_recommended,
        is_available=item.is_available,
        prep_time_min=item.prep_time_min,
    )


def _serialize_restaurant_order(o: Order) -> RestaurantOrderOut:
    return RestaurantOrderOut(
        id=o.id,
        order_number=o.order_number,
        customer_name=o.user.full_name if o.user else "Customer",
        status=o.status,
        subtotal=Decimal(str(o.subtotal)).quantize(Decimal("0.01")),
        delivery_fee=Decimal(str(o.delivery_fee)).quantize(Decimal("0.01")),
        total_amount=Decimal(str(o.total_amount)).quantize(Decimal("0.01")),
        delivery_address_snapshot=o.delivery_address_snapshot,
        special_instructions=o.special_instructions or "",
        payment_method=o.payment.method if o.payment else "",
        payment_status=o.payment.status if o.payment else "",
        created_at=o.created_at,
        updated_at=o.updated_at,
        items=[OrderItemOut.model_validate(i) for i in o.items],
        status_history=[OrderStatusHistoryOut.model_validate(h) for h in o.status_history],
    )


def _record_status_history(
    db: Session,
    order: Order,
    from_status: str,
    to_status: str,
    user: User,
    note: str,
) -> None:
    db.add(
        OrderStatusHistory(
            order_id=order.id,
            from_status=from_status,
            to_status=to_status,
            changed_by_user_id=user.id,
            changed_by_role="restaurant_owner",
            note=note,
        )
    )


# ---------- Registration & Authentication ----------


@router.post("/auth/register", response_model=RestaurantAuthResponse, status_code=status.HTTP_201_CREATED)
def register_restaurant(payload: RestaurantRegisterRequest, db: Session = Depends(get_db)):
    """Register a new restaurant owner and submit restaurant for admin approval."""
    normalized_email = payload.email.strip().lower()
    if db.query(User).filter(User.email == normalized_email).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email already exists.",
        )

    base_slug = _slugify(payload.restaurant_name)
    slug = base_slug
    counter = 1
    while db.query(Restaurant).filter(Restaurant.slug == slug).first():
        counter += 1
        slug = f"{base_slug}-{counter}"

    user = User(
        full_name=payload.owner_name.strip(),
        email=normalized_email,
        phone=payload.phone.strip(),
        password_hash=hash_password(payload.password),
        role="restaurant_owner",
        is_active=True,
    )
    db.add(user)
    db.flush()

    restaurant = Restaurant(
        name=payload.restaurant_name.strip(),
        slug=slug,
        cuisine_type=payload.cuisine_type.strip(),
        description=payload.description.strip(),
        image_url=payload.image_url.strip(),
        banner_url=payload.image_url.strip(),
        address=payload.address.strip(),
        city=payload.city.strip(),
        phone=payload.phone.strip(),
        owner_user_id=user.id,
        owner_name=payload.owner_name.strip(),
        owner_email=normalized_email,
        opening_hours=payload.opening_hours.strip(),
        approval_status="pending",
        is_active=False,
        is_open=True,
    )
    db.add(restaurant)
    db.flush()

    doc_num = (payload.license_number or "").strip() or f"REG-{1000 + restaurant.id}"
    db.add(
        RestaurantDocument(
            restaurant_id=restaurant.id,
            document_type="Business Operating License",
            document_number=doc_num,
            file_url=f"https://docs.savora.local/partner/bl-{restaurant.id}.pdf",
            status="pending",
        )
    )
    db.commit()
    db.refresh(user)
    db.refresh(restaurant)

    token = create_access_token(user.id, user.email, role="restaurant_owner")
    return RestaurantAuthResponse(
        access_token=token,
        user=UserOut.model_validate(user),
        restaurant=RestaurantOwnerSummaryOut.model_validate(restaurant),
    )


@router.post("/auth/login", response_model=RestaurantAuthResponse)
def login_restaurant(payload: LoginRequest, db: Session = Depends(get_db)):
    """Authenticate a restaurant owner account."""
    normalized_email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == normalized_email).first()

    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This partner account is deactivated.",
        )
    if user.role != "restaurant_owner":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Please sign in with a restaurant partner account.",
        )

    restaurant = db.query(Restaurant).filter(Restaurant.owner_user_id == user.id).first()
    if not restaurant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No restaurant profile linked to this account.",
        )

    token = create_access_token(user.id, user.email, role="restaurant_owner")
    return RestaurantAuthResponse(
        access_token=token,
        user=UserOut.model_validate(user),
        restaurant=RestaurantOwnerSummaryOut.model_validate(restaurant),
    )


@router.post("/auth/logout", response_model=MessageResponse)
def logout_restaurant(
    ctx: tuple[User, Restaurant] = Depends(get_current_restaurant_owner),
):
    """Acknowledge restaurant partner logout."""
    user, _ = ctx
    return MessageResponse(message=f"Signed out {user.full_name} from Restaurant Partner Portal.")


# ---------- Image Upload (Local File Support) ----------


@router.post("/uploads/image", response_model=ImageUploadResponse)
def upload_food_or_restaurant_image(
    payload: ImageUploadRequest,
    ctx: tuple[User, Restaurant] = Depends(get_current_restaurant_owner),
):
    """Save an uploaded PNG/JPG/WEBP image locally and return its served URL."""
    _ = ctx
    match = re.match(r"^data:image/(png|jpeg|jpg|webp);base64,(.+)$", payload.data_url, re.IGNORECASE)
    if not match:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid image format. Please upload a PNG, JPG, or WEBP image.",
        )

    ext = match.group(1).lower()
    if ext == "jpeg":
        ext = "jpg"

    try:
        raw_bytes = base64.b64decode(match.group(2), validate=True)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Corrupted image data.",
        ) from exc

    if len(raw_bytes) > 5 * 1024 * 1024:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Image must be smaller than 5 MB.",
        )

    UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
    filename = f"{secrets.token_hex(12)}.{ext}"
    file_path = UPLOADS_DIR / filename
    file_path.write_bytes(raw_bytes)

    return ImageUploadResponse(image_url=f"/uploads/{filename}")


# ---------- Dashboard ----------


@router.get("/dashboard", response_model=RestaurantDashboardOut)
def get_restaurant_dashboard(
    ctx: tuple[User, Restaurant] = Depends(get_current_restaurant_owner),
    db: Session = Depends(get_db),
):
    """Return order counts, today's orders, total sales, and recent orders for the owned restaurant."""
    _, restaurant = ctx

    orders = (
        db.query(Order)
        .options(
            joinedload(Order.user),
            joinedload(Order.items),
            joinedload(Order.payment),
            joinedload(Order.status_history),
        )
        .filter(Order.restaurant_id == restaurant.id)
        .order_by(Order.created_at.desc())
        .all()
    )

    today = datetime.now(timezone.utc).date()
    todays_orders = sum(
        1 for o in orders if o.created_at.astimezone(timezone.utc).date() == today
    )
    completed_orders = sum(1 for o in orders if o.status == "delivered")
    pending_orders = sum(1 for o in orders if o.status == "pending")
    preparing_orders = sum(1 for o in orders if o.status == "preparing")
    total_sales = sum(
        (Decimal(str(o.total_amount)) for o in orders if o.status != "cancelled"),
        Decimal("0.00"),
    ).quantize(Decimal("0.01"))

    menu_item_count = db.query(FoodItem).filter(FoodItem.restaurant_id == restaurant.id).count()

    return RestaurantDashboardOut(
        restaurant=RestaurantOwnerSummaryOut.model_validate(restaurant),
        total_orders=len(orders),
        todays_orders=todays_orders,
        completed_orders=completed_orders,
        pending_orders=pending_orders,
        preparing_orders=preparing_orders,
        total_sales=total_sales,
        menu_item_count=menu_item_count,
        recent_orders=[_serialize_restaurant_order(o) for o in orders[:8]],
    )


# ---------- Restaurant Profile ----------


@router.get("/profile", response_model=RestaurantOwnerSummaryOut)
def get_restaurant_profile(
    ctx: tuple[User, Restaurant] = Depends(get_current_restaurant_owner),
):
    """Return the owned restaurant's profile."""
    _, restaurant = ctx
    return restaurant


@router.put("/profile", response_model=RestaurantOwnerSummaryOut)
def update_restaurant_profile(
    payload: RestaurantProfileUpdateRequest,
    ctx: tuple[User, Restaurant] = Depends(get_current_restaurant_owner),
    db: Session = Depends(get_db),
):
    """Update the owned restaurant's profile details and opening hours."""
    _, restaurant = ctx
    restaurant.name = payload.name.strip()
    restaurant.cuisine_type = payload.cuisine_type.strip()
    restaurant.description = payload.description.strip()
    restaurant.address = payload.address.strip()
    restaurant.city = payload.city.strip()
    restaurant.phone = payload.phone.strip()
    restaurant.image_url = payload.image_url.strip()
    if payload.banner_url:
        restaurant.banner_url = payload.banner_url.strip()
    restaurant.opening_hours = payload.opening_hours.strip()
    restaurant.is_open = payload.is_open

    db.commit()
    db.refresh(restaurant)
    return restaurant


# ---------- Food Menu Management ----------


@router.get("/categories", response_model=list[CategoryOut])
def get_restaurant_categories(
    ctx: tuple[User, Restaurant] = Depends(get_current_restaurant_owner),
    db: Session = Depends(get_db),
):
    """Retrieve active food categories for menu item assignment."""
    _ = ctx
    return (
        db.query(FoodCategory)
        .filter(FoodCategory.is_active.is_(True))
        .order_by(FoodCategory.display_order.asc(), FoodCategory.id.asc())
        .all()
    )


@router.get("/menu", response_model=list[FoodItemOut])
def list_restaurant_menu(
    ctx: tuple[User, Restaurant] = Depends(get_current_restaurant_owner),
    db: Session = Depends(get_db),
):
    """List all dishes belonging exclusively to the authenticated owner's restaurant."""
    _, restaurant = ctx
    items = (
        db.query(FoodItem)
        .options(joinedload(FoodItem.category), joinedload(FoodItem.restaurant))
        .filter(FoodItem.restaurant_id == restaurant.id)
        .order_by(FoodItem.created_at.desc(), FoodItem.id.desc())
        .all()
    )
    return [_serialize_food_item(i, restaurant.name) for i in items]


@router.post("/menu", response_model=FoodItemOut, status_code=status.HTTP_201_CREATED)
def create_menu_item(
    payload: RestaurantFoodCreateRequest,
    ctx: tuple[User, Restaurant] = Depends(get_current_restaurant_owner),
    db: Session = Depends(get_db),
):
    """Add a new dish to the owned restaurant's menu with backend price validation."""
    _, restaurant = ctx
    category = (
        db.query(FoodCategory)
        .filter(FoodCategory.id == payload.category_id, FoodCategory.is_active.is_(True))
        .first()
    )
    if not category:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Selected food category is invalid or inactive.",
        )

    validated_price = Decimal(str(payload.price)).quantize(Decimal("0.01"))
    if validated_price <= Decimal("0.00"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Food price must be greater than zero.",
        )

    item = FoodItem(
        restaurant_id=restaurant.id,
        category_id=category.id,
        name=payload.name.strip(),
        description=payload.description.strip(),
        price=validated_price,
        image_url=payload.image_url.strip(),
        prep_time_min=payload.prep_time_min,
        is_vegetarian=payload.is_vegetarian,
        is_available=payload.is_available,
        card_aspect="portrait",
    )
    db.add(item)
    db.flush()

    db.add(
        FoodImage(
            food_item_id=item.id,
            image_url=item.image_url,
            is_primary=True,
        )
    )
    db.commit()

    created = (
        db.query(FoodItem)
        .options(joinedload(FoodItem.category), joinedload(FoodItem.restaurant))
        .filter(FoodItem.id == item.id)
        .first()
    )
    return _serialize_food_item(created, restaurant.name)


@router.put("/menu/{item_id}", response_model=FoodItemOut)
def update_menu_item(
    item_id: int,
    payload: RestaurantFoodUpdateRequest,
    ctx: tuple[User, Restaurant] = Depends(get_current_restaurant_owner),
    db: Session = Depends(get_db),
):
    """Edit a dish owned by the authenticated restaurant."""
    _, restaurant = ctx
    item = (
        db.query(FoodItem)
        .options(joinedload(FoodItem.category), joinedload(FoodItem.restaurant))
        .filter(FoodItem.id == item_id, FoodItem.restaurant_id == restaurant.id)
        .first()
    )
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Food item not found in your restaurant menu.",
        )

    category = db.query(FoodCategory).filter(FoodCategory.id == payload.category_id).first()
    if not category:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Selected food category was not found.",
        )

    validated_price = Decimal(str(payload.price)).quantize(Decimal("0.01"))
    if validated_price <= Decimal("0.00"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Food price must be greater than zero.",
        )

    item.name = payload.name.strip()
    item.description = payload.description.strip()
    item.category_id = category.id
    item.price = validated_price
    item.prep_time_min = payload.prep_time_min
    item.is_vegetarian = payload.is_vegetarian
    item.is_available = payload.is_available

    new_img = payload.image_url.strip()
    if new_img != item.image_url:
        item.image_url = new_img
        db.query(FoodImage).filter(FoodImage.food_item_id == item.id).update({"is_primary": False})
        db.add(FoodImage(food_item_id=item.id, image_url=new_img, is_primary=True))

    db.commit()
    db.refresh(item)
    return _serialize_food_item(item, restaurant.name)


@router.patch("/menu/{item_id}/availability", response_model=FoodItemOut)
def toggle_menu_item_availability(
    item_id: int,
    payload: ToggleFoodAvailabilityRequest,
    ctx: tuple[User, Restaurant] = Depends(get_current_restaurant_owner),
    db: Session = Depends(get_db),
):
    """Enable or disable availability for a dish owned by this restaurant."""
    _, restaurant = ctx
    item = (
        db.query(FoodItem)
        .options(joinedload(FoodItem.category), joinedload(FoodItem.restaurant))
        .filter(FoodItem.id == item_id, FoodItem.restaurant_id == restaurant.id)
        .first()
    )
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Food item not found in your restaurant menu.",
        )

    item.is_available = payload.is_available
    db.commit()
    db.refresh(item)
    return _serialize_food_item(item, restaurant.name)


@router.delete("/menu/{item_id}", response_model=MessageResponse)
def delete_menu_item(
    item_id: int,
    ctx: tuple[User, Restaurant] = Depends(get_current_restaurant_owner),
    db: Session = Depends(get_db),
):
    """Remove a dish from the menu while preserving historical order_items snapshots."""
    _, restaurant = ctx
    item = (
        db.query(FoodItem)
        .filter(FoodItem.id == item_id, FoodItem.restaurant_id == restaurant.id)
        .first()
    )
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Food item not found in your restaurant menu.",
        )

    # Detach historical order_items FK so food_name, unit_price, and line_total snapshots remain intact
    db.query(OrderItem).filter(OrderItem.food_item_id == item.id).update({"food_item_id": None})
    # Remove any unplaced cart items referencing this dish
    db.query(CartItem).filter(CartItem.food_item_id == item.id).delete()

    item_name = item.name
    db.delete(item)
    db.commit()
    return MessageResponse(message=f"'{item_name}' removed from menu (order history preserved).")


# ---------- Order Management (Permitted Transitions Only) ----------


def _get_owned_order(db: Session, order_id: int, restaurant_id: int) -> Order:
    order = (
        db.query(Order)
        .options(
            joinedload(Order.user),
            joinedload(Order.items),
            joinedload(Order.payment),
            joinedload(Order.status_history),
        )
        .filter(Order.id == order_id, Order.restaurant_id == restaurant_id)
        .first()
    )
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found for your restaurant.",
        )
    return order


@router.get("/orders", response_model=list[RestaurantOrderOut])
def list_restaurant_orders(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    ctx: tuple[User, Restaurant] = Depends(get_current_restaurant_owner),
    db: Session = Depends(get_db),
):
    """List orders belonging exclusively to the owner's restaurant."""
    _, restaurant = ctx
    query = (
        db.query(Order)
        .options(
            joinedload(Order.user),
            joinedload(Order.items),
            joinedload(Order.payment),
            joinedload(Order.status_history),
        )
        .filter(Order.restaurant_id == restaurant.id)
    )

    if status_filter and status_filter != "all":
        if status_filter == "incoming":
            query = query.filter(Order.status.in_(["pending", "confirmed"]))
        elif status_filter == "completed":
            query = query.filter(Order.status.in_(["delivered", "out_for_delivery"]))
        else:
            query = query.filter(Order.status == status_filter)

    orders = query.order_by(Order.created_at.desc()).all()
    return [_serialize_restaurant_order(o) for o in orders]


@router.get("/orders/{order_id}", response_model=RestaurantOrderOut)
def get_restaurant_order_detail(
    order_id: int,
    ctx: tuple[User, Restaurant] = Depends(get_current_restaurant_owner),
    db: Session = Depends(get_db),
):
    """Return details for a single order belonging to the owned restaurant."""
    _, restaurant = ctx
    order = _get_owned_order(db, order_id, restaurant.id)
    return _serialize_restaurant_order(order)


@router.post("/orders/{order_id}/accept", response_model=RestaurantOrderOut)
def accept_restaurant_order(
    order_id: int,
    ctx: tuple[User, Restaurant] = Depends(get_current_restaurant_owner),
    db: Session = Depends(get_db),
):
    """Accept an incoming pending order (pending -> confirmed)."""
    user, restaurant = ctx
    order = _get_owned_order(db, order_id, restaurant.id)
    if order.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Only pending orders can be accepted (current status: '{order.status}').",
        )

    order.status = "confirmed"
    _record_status_history(
        db, order, "pending", "confirmed", user, f"Accepted by {restaurant.name}"
    )
    db.commit()
    db.refresh(order)
    return _serialize_restaurant_order(order)


@router.post("/orders/{order_id}/reject", response_model=RestaurantOrderOut)
def reject_restaurant_order(
    order_id: int,
    payload: RejectOrderRequest,
    ctx: tuple[User, Restaurant] = Depends(get_current_restaurant_owner),
    db: Session = Depends(get_db),
):
    """Reject an incoming pending/confirmed order (marks cancelled without editing payment details)."""
    user, restaurant = ctx
    order = _get_owned_order(db, order_id, restaurant.id)
    if order.status not in ("pending", "confirmed"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot reject order with status '{order.status}'.",
        )

    prev_status = order.status
    order.status = "cancelled"
    _record_status_history(
        db,
        order,
        prev_status,
        "cancelled",
        user,
        f"Rejected by {restaurant.name}: {payload.reason.strip()}",
    )
    db.commit()
    db.refresh(order)
    return _serialize_restaurant_order(order)


@router.post("/orders/{order_id}/prepare", response_model=RestaurantOrderOut)
def mark_order_preparing(
    order_id: int,
    ctx: tuple[User, Restaurant] = Depends(get_current_restaurant_owner),
    db: Session = Depends(get_db),
):
    """Transition an accepted order into kitchen preparation (confirmed -> preparing)."""
    user, restaurant = ctx
    order = _get_owned_order(db, order_id, restaurant.id)
    if order.status != "confirmed":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Order must be confirmed before preparing (current status: '{order.status}').",
        )

    order.status = "preparing"
    _record_status_history(
        db, order, "confirmed", "preparing", user, f"Kitchen started preparing at {restaurant.name}"
    )
    db.commit()
    db.refresh(order)
    return _serialize_restaurant_order(order)


@router.post("/orders/{order_id}/ready", response_model=RestaurantOrderOut)
def mark_order_ready_for_pickup(
    order_id: int,
    ctx: tuple[User, Restaurant] = Depends(get_current_restaurant_owner),
    db: Session = Depends(get_db),
):
    """Mark a preparing order as ready for delivery pickup (preparing -> ready_for_pickup)."""
    user, restaurant = ctx
    order = _get_owned_order(db, order_id, restaurant.id)
    if order.status != "preparing":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Order must be preparing before marking ready (current status: '{order.status}').",
        )

    order.status = "ready_for_pickup"
    _record_status_history(
        db,
        order,
        "preparing",
        "ready_for_pickup",
        user,
        f"Marked ready for rider pickup at {restaurant.name}",
    )
    db.commit()
    db.refresh(order)
    return _serialize_restaurant_order(order)


# ---------- Sales Reports ----------


@router.get("/reports", response_model=RestaurantReportsOut)
def get_restaurant_sales_reports(
    ctx: tuple[User, Restaurant] = Depends(get_current_restaurant_owner),
    db: Session = Depends(get_db),
):
    """Compute daily sales, monthly sales, completed order count, and best-selling dishes."""
    _, restaurant = ctx
    orders = (
        db.query(Order)
        .options(joinedload(Order.items))
        .filter(Order.restaurant_id == restaurant.id)
        .all()
    )

    completed_orders = [o for o in orders if o.status == "delivered"]
    active_orders = [o for o in orders if o.status != "cancelled"]
    total_revenue = sum(
        (Decimal(str(o.total_amount)) for o in active_orders), Decimal("0.00")
    ).quantize(Decimal("0.01"))

    today = datetime.now(timezone.utc).date()
    start_14 = today - timedelta(days=13)
    daily_map: dict[str, dict] = {}
    for offset in range(14):
        d = start_14 + timedelta(days=offset)
        k = d.isoformat()
        daily_map[k] = {"date": k, "label": d.strftime("%b %d"), "orders": 0, "revenue": Decimal("0.00")}

    monthly_map: dict[str, dict] = defaultdict(
        lambda: {"orders": 0, "revenue": Decimal("0.00"), "label": ""}
    )
    dish_map: dict[str, dict] = defaultdict(
        lambda: {"quantity": 0, "revenue": Decimal("0.00"), "image_url": ""}
    )

    for o in orders:
        dt = o.created_at.astimezone(timezone.utc)
        day_key = dt.date().isoformat()
        month_key = dt.strftime("%Y-%m")
        month_label = dt.strftime("%b %Y")
        amt = Decimal(str(o.total_amount))

        if day_key in daily_map:
            daily_map[day_key]["orders"] += 1
            if o.status != "cancelled":
                daily_map[day_key]["revenue"] += amt

        monthly_map[month_key]["label"] = month_label
        monthly_map[month_key]["orders"] += 1
        if o.status != "cancelled":
            monthly_map[month_key]["revenue"] += amt

        if o.status != "cancelled":
            for item in o.items:
                dish_map[item.food_name]["quantity"] += item.quantity
                dish_map[item.food_name]["revenue"] += Decimal(str(item.line_total))
                if item.food_image_url:
                    dish_map[item.food_name]["image_url"] = item.food_image_url

    daily_sales = [
        SalesPointOut(
            date=v["date"],
            label=v["label"],
            orders=v["orders"],
            revenue=v["revenue"].quantize(Decimal("0.01")),
        )
        for v in daily_map.values()
    ]

    monthly_sales = [
        MonthlySalesOut(
            month=k,
            label=v["label"],
            orders=v["orders"],
            revenue=v["revenue"].quantize(Decimal("0.01")),
        )
        for k, v in sorted(monthly_map.items(), reverse=True)
    ]

    best_selling = sorted(
        [
            BestSellingDishOut(
                food_name=name,
                food_image_url=data["image_url"],
                quantity_sold=data["quantity"],
                revenue=data["revenue"].quantize(Decimal("0.01")),
            )
            for name, data in dish_map.items()
        ],
        key=lambda d: (d.quantity_sold, d.revenue),
        reverse=True,
    )[:10]

    return RestaurantReportsOut(
        total_completed_orders=len(completed_orders),
        total_orders=len(orders),
        total_revenue=total_revenue,
        daily_sales=daily_sales,
        monthly_sales=monthly_sales,
        best_selling_dishes=best_selling,
    )


# ---------- Account Settings ----------


@router.get("/account", response_model=UserOut)
def get_owner_account(
    ctx: tuple[User, Restaurant] = Depends(get_current_restaurant_owner),
):
    """View restaurant owner account details."""
    user, _ = ctx
    return user


@router.put("/account/password", response_model=MessageResponse)
def change_owner_password(
    payload: ChangePasswordRequest,
    ctx: tuple[User, Restaurant] = Depends(get_current_restaurant_owner),
    db: Session = Depends(get_db),
):
    """Change restaurant owner account password."""
    user, _ = ctx
    if not verify_password(payload.current_password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )
    if payload.current_password == payload.new_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from current password.",
        )

    user.password_hash = hash_password(payload.new_password)
    db.commit()
    return MessageResponse(message="Account password updated successfully.")
