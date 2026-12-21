"""Administrator routes: auth, dashboard, customers, restaurants, categories, orders, partners, reports, and profile."""

from collections import defaultdict
from datetime import datetime, timedelta, timezone
from decimal import Decimal
import re
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session, joinedload

from app.auth import (
    create_access_token,
    get_current_admin,
    hash_password,
    verify_password,
)
from app.database import get_db
from app.models import (
    AdminAuditLog,
    CustomerAddress,
    DeliveryAssignment,
    DeliveryPartner,
    FoodCategory,
    FoodItem,
    Order,
    OrderItem,
    OrderStatusHistory,
    Restaurant,
    RestaurantDocument,
    User,
)
from app.schemas import (
    AddressOut,
    AdminCategoryCreate,
    AdminCategoryOut,
    AdminCategoryUpdate,
    AdminCustomerDetailOut,
    AdminCustomerOut,
    AdminDashboardOrderOut,
    AdminDashboardOut,
    AdminDeliveryAssignmentOut,
    AdminDeliveryPartnerDetailOut,
    AdminDeliveryPartnerOut,
    AdminOrderDeliveryOut,
    AdminOrderOut,
    AdminReportsOut,
    AdminRestaurantDetailOut,
    AdminRestaurantOut,
    AuditLogOut,
    AuthResponse,
    ChangePasswordRequest,
    LoginRequest,
    MessageResponse,
    MonthlySalesOut,
    OrderItemOut,
    OrderStatusSummaryOut,
    PaymentOut,
    RejectApplicationRequest,
    RestaurantDocumentOut,
    RestaurantPerformanceOut,
    SalesPointOut,
    ToggleStatusRequest,
    UpdateOrderStatusRequest,
    UpdateProfileRequest,
    UserOut,
)

router = APIRouter(prefix="/api/admin", tags=["Admin Portal"])


def record_audit_log(
    db: Session,
    admin: User,
    action: str,
    target_type: str,
    target_id: Optional[int],
    details: str,
) -> None:
    """Persist an administrative change with timestamp in admin_audit_logs."""
    db.add(
        AdminAuditLog(
            admin_user_id=admin.id,
            admin_email=admin.email,
            action=action,
            target_type=target_type,
            target_id=target_id,
            details=details,
        )
    )


def slugify(text: str) -> str:
    """Create a URL-safe slug from a category name."""
    cleaned = re.sub(r"[^a-z0-9]+", "-", text.strip().lower()).strip("-")
    return cleaned or "category"


# ---------- Admin Authentication ----------


@router.post("/auth/login", response_model=AuthResponse)
def admin_login(payload: LoginRequest, db: Session = Depends(get_db)):
    """Authenticate an administrator and return an admin-scoped JWT token."""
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
            detail="This administrator account is deactivated.",
        )

    if user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. Administrator account required.",
        )

    token = create_access_token(user.id, user.email, role="admin")
    return AuthResponse(access_token=token, user=UserOut.model_validate(user))


@router.post("/auth/logout", response_model=MessageResponse)
def admin_logout(admin: User = Depends(get_current_admin)):
    """Acknowledge administrator logout."""
    return MessageResponse(message=f"Administrator {admin.full_name} logged out.")


# ---------- Admin Profile & Audit Logs ----------


@router.get("/profile", response_model=UserOut)
def get_admin_profile(admin: User = Depends(get_current_admin)):
    """Return the signed-in administrator's profile."""
    return admin


@router.put("/profile", response_model=UserOut)
def update_admin_profile(
    payload: UpdateProfileRequest,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Update administrator full name and phone number."""
    admin.full_name = payload.full_name.strip()
    admin.phone = payload.phone.strip()
    record_audit_log(
        db,
        admin,
        "UPDATE_ADMIN_PROFILE",
        "user",
        admin.id,
        f"Updated profile info for {admin.email}",
    )
    db.commit()
    db.refresh(admin)
    return admin


@router.put("/profile/password", response_model=MessageResponse)
def change_admin_password(
    payload: ChangePasswordRequest,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Verify current password and update administrator password."""
    if not verify_password(payload.current_password, admin.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )
    if payload.current_password == payload.new_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from current password.",
        )

    admin.password_hash = hash_password(payload.new_password)
    record_audit_log(
        db,
        admin,
        "CHANGE_ADMIN_PASSWORD",
        "user",
        admin.id,
        f"Changed password for {admin.email}",
    )
    db.commit()
    return MessageResponse(message="Administrator password updated successfully.")


@router.get("/audit-logs", response_model=list[AuditLogOut])
def list_audit_logs(
    limit: int = Query(default=30, ge=1, le=200),
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """List recent timestamped administrative actions."""
    _ = admin
    return (
        db.query(AdminAuditLog)
        .order_by(AdminAuditLog.created_at.desc(), AdminAuditLog.id.desc())
        .limit(limit)
        .all()
    )


# ---------- Dashboard ----------


@router.get("/dashboard", response_model=AdminDashboardOut)
def get_dashboard_overview(
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Aggregate real marketplace KPIs, recent orders, and 7-day sales chart data."""
    _ = admin
    total_customers = db.query(User).filter(User.role == "customer").count()
    total_restaurants = db.query(Restaurant).count()
    active_restaurants = (
        db.query(Restaurant)
        .filter(Restaurant.approval_status == "approved", Restaurant.is_active.is_(True))
        .count()
    )
    pending_restaurant_approvals = (
        db.query(Restaurant).filter(Restaurant.approval_status == "pending").count()
    )
    total_delivery_partners = db.query(DeliveryPartner).count()
    pending_partner_approvals = (
        db.query(DeliveryPartner).filter(DeliveryPartner.approval_status == "pending").count()
    )

    total_orders = db.query(Order).count()
    total_sales_raw = (
        db.query(func.coalesce(func.sum(Order.total_amount), 0))
        .filter(Order.status != "cancelled")
        .scalar()
    )
    total_sales = Decimal(str(total_sales_raw)).quantize(Decimal("0.01"))

    recent_order_rows = (
        db.query(Order)
        .options(joinedload(Order.user))
        .order_by(Order.created_at.desc())
        .limit(8)
        .all()
    )
    recent_orders = [
        AdminDashboardOrderOut(
            id=o.id,
            order_number=o.order_number,
            customer_name=o.user.full_name if o.user else "Guest",
            restaurant_name=o.restaurant_name,
            status=o.status,
            total_amount=Decimal(str(o.total_amount)).quantize(Decimal("0.01")),
            created_at=o.created_at,
        )
        for o in recent_order_rows
    ]

    # Build 7-day sales series (including zero-order days so chart is continuous)
    today = datetime.now(timezone.utc).date()
    start_date = today - timedelta(days=6)
    window_orders = (
        db.query(Order)
        .filter(Order.created_at >= datetime.combine(start_date, datetime.min.time(), tzinfo=timezone.utc))
        .all()
    )
    day_buckets: dict[str, dict] = {}
    for offset in range(7):
        d = start_date + timedelta(days=offset)
        key = d.isoformat()
        day_buckets[key] = {
            "date": key,
            "label": d.strftime("%b %d"),
            "orders": 0,
            "revenue": Decimal("0.00"),
        }

    for o in window_orders:
        key = o.created_at.astimezone(timezone.utc).date().isoformat()
        if key in day_buckets:
            day_buckets[key]["orders"] += 1
            if o.status != "cancelled":
                day_buckets[key]["revenue"] += Decimal(str(o.total_amount))

    sales_overview = [
        SalesPointOut(
            date=b["date"],
            label=b["label"],
            orders=b["orders"],
            revenue=b["revenue"].quantize(Decimal("0.01")),
        )
        for b in day_buckets.values()
    ]

    recent_audit_logs = (
        db.query(AdminAuditLog)
        .order_by(AdminAuditLog.created_at.desc(), AdminAuditLog.id.desc())
        .limit(6)
        .all()
    )

    return AdminDashboardOut(
        total_customers=total_customers,
        total_restaurants=total_restaurants,
        active_restaurants=active_restaurants,
        total_orders=total_orders,
        total_delivery_partners=total_delivery_partners,
        total_sales=total_sales,
        pending_restaurant_approvals=pending_restaurant_approvals,
        pending_partner_approvals=pending_partner_approvals,
        recent_orders=recent_orders,
        sales_overview=sales_overview,
        recent_audit_logs=[AuditLogOut.model_validate(a) for a in recent_audit_logs],
    )


# ---------- Customer Management ----------


@router.get("/customers", response_model=list[AdminCustomerOut])
def list_customers(
    search: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """List and search customer accounts with aggregated order counts and spend."""
    _ = admin
    query = db.query(User).options(joinedload(User.orders), joinedload(User.addresses)).filter(
        User.role == "customer"
    )

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(User.full_name.ilike(term), User.email.ilike(term), User.phone.ilike(term))
        )

    if status_filter == "active":
        query = query.filter(User.is_active.is_(True))
    elif status_filter == "inactive":
        query = query.filter(User.is_active.is_(False))

    customers = query.order_by(User.created_at.desc()).all()
    results: list[AdminCustomerOut] = []
    for c in customers:
        non_cancelled = [o for o in c.orders if o.status != "cancelled"]
        total_spent = sum((Decimal(str(o.total_amount)) for o in non_cancelled), Decimal("0.00"))
        results.append(
            AdminCustomerOut(
                id=c.id,
                full_name=c.full_name,
                email=c.email,
                phone=c.phone,
                is_active=c.is_active,
                order_count=len(c.orders),
                total_spent=total_spent.quantize(Decimal("0.01")),
                address_count=len(c.addresses),
                created_at=c.created_at,
            )
        )
    return results


@router.get("/customers/{customer_id}", response_model=AdminCustomerDetailOut)
def get_customer_detail(
    customer_id: int,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Return full customer details, saved addresses, and recent orders."""
    _ = admin
    c = (
        db.query(User)
        .options(joinedload(User.orders), joinedload(User.addresses))
        .filter(User.id == customer_id, User.role == "customer")
        .first()
    )
    if not c:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found.")

    non_cancelled = [o for o in c.orders if o.status != "cancelled"]
    total_spent = sum((Decimal(str(o.total_amount)) for o in non_cancelled), Decimal("0.00"))
    recent_orders = [
        AdminDashboardOrderOut(
            id=o.id,
            order_number=o.order_number,
            customer_name=c.full_name,
            restaurant_name=o.restaurant_name,
            status=o.status,
            total_amount=Decimal(str(o.total_amount)).quantize(Decimal("0.01")),
            created_at=o.created_at,
        )
        for o in sorted(c.orders, key=lambda x: x.created_at, reverse=True)[:10]
    ]

    return AdminCustomerDetailOut(
        id=c.id,
        full_name=c.full_name,
        email=c.email,
        phone=c.phone,
        is_active=c.is_active,
        order_count=len(c.orders),
        total_spent=total_spent.quantize(Decimal("0.01")),
        address_count=len(c.addresses),
        created_at=c.created_at,
        addresses=[AddressOut.model_validate(a) for a in c.addresses],
        recent_orders=recent_orders,
    )


@router.patch("/customers/{customer_id}/status", response_model=AdminCustomerOut)
def toggle_customer_status(
    customer_id: int,
    payload: ToggleStatusRequest,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Activate or deactivate a customer account."""
    c = (
        db.query(User)
        .options(joinedload(User.orders), joinedload(User.addresses))
        .filter(User.id == customer_id, User.role == "customer")
        .first()
    )
    if not c:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found.")

    c.is_active = payload.is_active
    action_name = "ACTIVATE_CUSTOMER" if payload.is_active else "DEACTIVATE_CUSTOMER"
    record_audit_log(
        db,
        admin,
        action_name,
        "user",
        c.id,
        f"Set customer {c.email} active={payload.is_active}",
    )
    db.commit()
    db.refresh(c)

    non_cancelled = [o for o in c.orders if o.status != "cancelled"]
    total_spent = sum((Decimal(str(o.total_amount)) for o in non_cancelled), Decimal("0.00"))
    return AdminCustomerOut(
        id=c.id,
        full_name=c.full_name,
        email=c.email,
        phone=c.phone,
        is_active=c.is_active,
        order_count=len(c.orders),
        total_spent=total_spent.quantize(Decimal("0.01")),
        address_count=len(c.addresses),
        created_at=c.created_at,
    )


# ---------- Restaurant Management ----------


def _serialize_admin_restaurant(r: Restaurant) -> AdminRestaurantOut:
    return AdminRestaurantOut(
        id=r.id,
        name=r.name,
        slug=r.slug,
        cuisine_type=r.cuisine_type,
        description=r.description,
        image_url=r.image_url,
        banner_url=r.banner_url,
        rating=Decimal(str(r.rating)),
        review_count=r.review_count,
        delivery_time_min=r.delivery_time_min,
        delivery_time_max=r.delivery_time_max,
        delivery_fee=Decimal(str(r.delivery_fee)),
        minimum_order=Decimal(str(r.minimum_order)),
        city=r.city,
        address=r.address,
        owner_name=r.owner_name,
        owner_email=r.owner_email,
        phone=r.phone,
        approval_status=r.approval_status,
        rejection_reason=r.rejection_reason,
        is_active=r.is_active,
        is_open=r.is_open,
        dish_count=len(r.food_items),
        document_count=len(r.documents),
        reviewed_at=r.reviewed_at,
        created_at=r.created_at,
    )


@router.get("/restaurants", response_model=list[AdminRestaurantOut])
def list_admin_restaurants(
    search: Optional[str] = Query(default=None),
    approval_status: Optional[str] = Query(default=None),
    active_status: Optional[str] = Query(default=None),
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """List all restaurants across pending, approved, and rejected states."""
    _ = admin
    query = db.query(Restaurant).options(
        joinedload(Restaurant.food_items), joinedload(Restaurant.documents)
    )

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Restaurant.name.ilike(term),
                Restaurant.cuisine_type.ilike(term),
                Restaurant.city.ilike(term),
                Restaurant.owner_name.ilike(term),
            )
        )

    if approval_status and approval_status != "all":
        query = query.filter(Restaurant.approval_status == approval_status)

    if active_status == "active":
        query = query.filter(Restaurant.is_active.is_(True))
    elif active_status == "inactive":
        query = query.filter(Restaurant.is_active.is_(False))

    rows = query.order_by(Restaurant.created_at.desc(), Restaurant.id.asc()).all()
    return [_serialize_admin_restaurant(r) for r in rows]


@router.get("/restaurants/{restaurant_id}", response_model=AdminRestaurantDetailOut)
def get_admin_restaurant_detail(
    restaurant_id: int,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Get full restaurant info, compliance documents, and order metrics."""
    _ = admin
    r = (
        db.query(Restaurant)
        .options(joinedload(Restaurant.food_items), joinedload(Restaurant.documents))
        .filter(Restaurant.id == restaurant_id)
        .first()
    )
    if not r:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Restaurant not found.")

    orders = db.query(Order).filter(Order.restaurant_id == r.id).all()
    total_orders = len(orders)
    total_revenue = sum(
        (Decimal(str(o.total_amount)) for o in orders if o.status != "cancelled"),
        Decimal("0.00"),
    ).quantize(Decimal("0.01"))

    base = _serialize_admin_restaurant(r).model_dump()
    return AdminRestaurantDetailOut(
        **base,
        documents=[RestaurantDocumentOut.model_validate(d) for d in r.documents],
        total_orders=total_orders,
        total_revenue=total_revenue,
    )


@router.post("/restaurants/{restaurant_id}/approve", response_model=AdminRestaurantOut)
def approve_restaurant(
    restaurant_id: int,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Approve a pending or rejected restaurant application."""
    r = (
        db.query(Restaurant)
        .options(joinedload(Restaurant.food_items), joinedload(Restaurant.documents))
        .filter(Restaurant.id == restaurant_id)
        .first()
    )
    if not r:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Restaurant not found.")

    r.approval_status = "approved"
    r.is_active = True
    r.rejection_reason = ""
    r.reviewed_at = datetime.now(timezone.utc)
    for doc in r.documents:
        doc.status = "verified"

    record_audit_log(
        db,
        admin,
        "APPROVE_RESTAURANT",
        "restaurant",
        r.id,
        f"Approved restaurant '{r.name}'",
    )
    db.commit()
    db.refresh(r)
    return _serialize_admin_restaurant(r)


@router.post("/restaurants/{restaurant_id}/reject", response_model=AdminRestaurantOut)
def reject_restaurant(
    restaurant_id: int,
    payload: RejectApplicationRequest,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Reject a restaurant registration with a recorded reason."""
    r = (
        db.query(Restaurant)
        .options(joinedload(Restaurant.food_items), joinedload(Restaurant.documents))
        .filter(Restaurant.id == restaurant_id)
        .first()
    )
    if not r:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Restaurant not found.")

    r.approval_status = "rejected"
    r.is_active = False
    r.rejection_reason = payload.reason.strip()
    r.reviewed_at = datetime.now(timezone.utc)
    for doc in r.documents:
        doc.status = "rejected"

    record_audit_log(
        db,
        admin,
        "REJECT_RESTAURANT",
        "restaurant",
        r.id,
        f"Rejected restaurant '{r.name}': {r.rejection_reason}",
    )
    db.commit()
    db.refresh(r)
    return _serialize_admin_restaurant(r)


@router.patch("/restaurants/{restaurant_id}/status", response_model=AdminRestaurantOut)
def toggle_restaurant_status(
    restaurant_id: int,
    payload: ToggleStatusRequest,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Activate or deactivate an approved restaurant."""
    r = (
        db.query(Restaurant)
        .options(joinedload(Restaurant.food_items), joinedload(Restaurant.documents))
        .filter(Restaurant.id == restaurant_id)
        .first()
    )
    if not r:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Restaurant not found.")

    if payload.is_active and r.approval_status != "approved":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only approved restaurants can be activated.",
        )

    r.is_active = payload.is_active
    action_name = "ACTIVATE_RESTAURANT" if payload.is_active else "DEACTIVATE_RESTAURANT"
    record_audit_log(
        db,
        admin,
        action_name,
        "restaurant",
        r.id,
        f"Set restaurant '{r.name}' active={payload.is_active}",
    )
    db.commit()
    db.refresh(r)
    return _serialize_admin_restaurant(r)


# ---------- Food Category Management ----------


def _serialize_admin_category(db: Session, c: FoodCategory) -> AdminCategoryOut:
    food_ids = [item.id for item in c.food_items]
    order_usage_count = 0
    if food_ids:
        order_usage_count = (
            db.query(OrderItem).filter(OrderItem.food_item_id.in_(food_ids)).count()
        )
    return AdminCategoryOut(
        id=c.id,
        name=c.name,
        slug=c.slug,
        description=c.description,
        image_url=c.image_url,
        display_order=c.display_order,
        is_active=c.is_active,
        food_item_count=len(c.food_items),
        order_usage_count=order_usage_count,
        created_at=c.created_at,
    )


@router.get("/categories", response_model=list[AdminCategoryOut])
def list_admin_categories(
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """List all food categories with item and historical order counts."""
    _ = admin
    cats = (
        db.query(FoodCategory)
        .options(joinedload(FoodCategory.food_items))
        .order_by(FoodCategory.display_order.asc(), FoodCategory.id.asc())
        .all()
    )
    return [_serialize_admin_category(db, c) for c in cats]


@router.post("/categories", response_model=AdminCategoryOut, status_code=status.HTTP_201_CREATED)
def create_admin_category(
    payload: AdminCategoryCreate,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Create a new food category."""
    name = payload.name.strip()
    slug = slugify(payload.slug or name)

    if db.query(FoodCategory).filter(FoodCategory.name.ilike(name)).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A category with this name already exists.",
        )
    if db.query(FoodCategory).filter(FoodCategory.slug == slug).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A category with this slug already exists.",
        )

    cat = FoodCategory(
        name=name,
        slug=slug,
        description=payload.description.strip(),
        image_url=payload.image_url.strip(),
        display_order=payload.display_order,
        is_active=payload.is_active,
    )
    db.add(cat)
    db.flush()
    record_audit_log(
        db,
        admin,
        "CREATE_CATEGORY",
        "food_category",
        cat.id,
        f"Created food category '{cat.name}'",
    )
    db.commit()
    db.refresh(cat)
    return _serialize_admin_category(db, cat)


@router.put("/categories/{category_id}", response_model=AdminCategoryOut)
def update_admin_category(
    category_id: int,
    payload: AdminCategoryUpdate,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Update an existing food category."""
    cat = (
        db.query(FoodCategory)
        .options(joinedload(FoodCategory.food_items))
        .filter(FoodCategory.id == category_id)
        .first()
    )
    if not cat:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")

    name = payload.name.strip()
    slug = slugify(payload.slug or name)

    dup_name = (
        db.query(FoodCategory)
        .filter(FoodCategory.name.ilike(name), FoodCategory.id != category_id)
        .first()
    )
    if dup_name:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Another category already uses this name.",
        )

    dup_slug = (
        db.query(FoodCategory)
        .filter(FoodCategory.slug == slug, FoodCategory.id != category_id)
        .first()
    )
    if dup_slug:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Another category already uses this slug.",
        )

    cat.name = name
    cat.slug = slug
    cat.description = payload.description.strip()
    cat.image_url = payload.image_url.strip()
    cat.display_order = payload.display_order
    cat.is_active = payload.is_active

    record_audit_log(
        db,
        admin,
        "UPDATE_CATEGORY",
        "food_category",
        cat.id,
        f"Updated food category '{cat.name}'",
    )
    db.commit()
    db.refresh(cat)
    return _serialize_admin_category(db, cat)


@router.delete("/categories/{category_id}", response_model=MessageResponse)
def delete_admin_category(
    category_id: int,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Delete a category only if none of its dishes are required for historical order records."""
    cat = (
        db.query(FoodCategory)
        .options(joinedload(FoodCategory.food_items))
        .filter(FoodCategory.id == category_id)
        .first()
    )
    if not cat:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")

    food_ids = [item.id for item in cat.food_items]
    if food_ids:
        historical_refs = db.query(OrderItem).filter(OrderItem.food_item_id.in_(food_ids)).count()
        if historical_refs > 0:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    f"Cannot delete '{cat.name}' because {historical_refs} historical order item(s) "
                    "reference dishes in this category. Deactivate it instead."
                ),
            )

    cat_name = cat.name
    db.delete(cat)
    record_audit_log(
        db,
        admin,
        "DELETE_CATEGORY",
        "food_category",
        category_id,
        f"Deleted food category '{cat_name}'",
    )
    db.commit()
    return MessageResponse(message=f"Category '{cat_name}' deleted.")


# ---------- Order Management ----------


def _serialize_admin_order(o: Order) -> AdminOrderOut:
    delivery_out = None
    if o.delivery_assignment:
        da = o.delivery_assignment
        delivery_out = AdminOrderDeliveryOut(
            partner_id=da.delivery_partner_id,
            partner_name=da.partner.full_name if da.partner else "Unassigned",
            partner_phone=da.partner.phone if da.partner else "",
            status=da.status,
            assigned_at=da.assigned_at,
        )

    return AdminOrderOut(
        id=o.id,
        order_number=o.order_number,
        customer_id=o.user_id,
        customer_name=o.user.full_name if o.user else "Customer",
        customer_email=o.user.email if o.user else "",
        restaurant_id=o.restaurant_id,
        restaurant_name=o.restaurant_name,
        status=o.status,
        subtotal=Decimal(str(o.subtotal)),
        delivery_fee=Decimal(str(o.delivery_fee)),
        total_amount=Decimal(str(o.total_amount)),
        delivery_address_snapshot=o.delivery_address_snapshot,
        special_instructions=o.special_instructions or "",
        created_at=o.created_at,
        updated_at=o.updated_at,
        items=[OrderItemOut.model_validate(i) for i in o.items],
        payment=PaymentOut.model_validate(o.payment) if o.payment else None,
        delivery=delivery_out,
    )


@router.get("/orders", response_model=list[AdminOrderOut])
def list_admin_orders(
    search: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """View all marketplace orders with search by order ID/customer/restaurant and status filter."""
    _ = admin
    query = db.query(Order).options(
        joinedload(Order.user),
        joinedload(Order.items),
        joinedload(Order.payment),
        joinedload(Order.delivery_assignment).joinedload(DeliveryAssignment.partner),
    )

    if status_filter and status_filter != "all":
        query = query.filter(Order.status == status_filter)

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Order.order_number.ilike(term),
                Order.restaurant_name.ilike(term),
                Order.user.has(or_(User.full_name.ilike(term), User.email.ilike(term))),
            )
        )

    orders = query.order_by(Order.created_at.desc()).all()
    return [_serialize_admin_order(o) for o in orders]


@router.get("/orders/{order_id}", response_model=AdminOrderOut)
def get_admin_order_detail(
    order_id: int,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Return full order details for administrative monitoring."""
    _ = admin
    order = (
        db.query(Order)
        .options(
            joinedload(Order.user),
            joinedload(Order.items),
            joinedload(Order.payment),
            joinedload(Order.delivery_assignment).joinedload(DeliveryAssignment.partner),
        )
        .filter(Order.id == order_id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")
    return _serialize_admin_order(order)


@router.patch("/orders/{order_id}/status", response_model=AdminOrderOut)
def update_admin_order_status(
    order_id: int,
    payload: UpdateOrderStatusRequest,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Monitor and update order progression status."""
    order = (
        db.query(Order)
        .options(
            joinedload(Order.user),
            joinedload(Order.items),
            joinedload(Order.payment),
            joinedload(Order.delivery_assignment).joinedload(DeliveryAssignment.partner),
        )
        .filter(Order.id == order_id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")

    previous_status = order.status
    order.status = payload.status

    db.add(
        OrderStatusHistory(
            order_id=order.id,
            from_status=previous_status,
            to_status=payload.status,
            changed_by_user_id=admin.id,
            changed_by_role="admin",
            note=f"Status updated by admin {admin.email}",
        )
    )

    if payload.status == "cancelled" and order.payment and order.payment.status == "paid":
        order.payment.status = "refunded"
    elif payload.status == "delivered" and order.payment and order.payment.status == "pending":
        order.payment.status = "paid"
        order.payment.paid_at = datetime.now(timezone.utc)

    if order.delivery_assignment:
        if payload.status == "out_for_delivery":
            order.delivery_assignment.status = "in_transit"
            order.delivery_assignment.picked_up_at = datetime.now(timezone.utc)
        elif payload.status == "delivered":
            order.delivery_assignment.status = "delivered"
            order.delivery_assignment.delivered_at = datetime.now(timezone.utc)
        elif payload.status == "cancelled":
            order.delivery_assignment.status = "cancelled"

    record_audit_log(
        db,
        admin,
        "UPDATE_ORDER_STATUS",
        "order",
        order.id,
        f"Order {order.order_number} status changed {previous_status} -> {payload.status}",
    )
    db.commit()
    db.refresh(order)
    return _serialize_admin_order(order)


# ---------- Delivery Partner Management ----------


def _serialize_partner(p: DeliveryPartner) -> AdminDeliveryPartnerOut:
    active_count = sum(
        1 for a in p.assignments if a.status in ("assigned", "picked_up", "in_transit")
    )
    return AdminDeliveryPartnerOut(
        id=p.id,
        full_name=p.full_name,
        email=p.email,
        phone=p.phone,
        vehicle_type=p.vehicle_type,
        vehicle_number=p.vehicle_number,
        city=p.city,
        approval_status=p.approval_status,
        rejection_reason=p.rejection_reason,
        is_active=p.is_active,
        is_available=p.is_available,
        rating=Decimal(str(p.rating)),
        total_deliveries=p.total_deliveries,
        active_assignments=active_count,
        reviewed_at=p.reviewed_at,
        created_at=p.created_at,
    )


@router.get("/delivery-partners", response_model=list[AdminDeliveryPartnerOut])
def list_delivery_partners(
    search: Optional[str] = Query(default=None),
    approval_status: Optional[str] = Query(default=None),
    active_status: Optional[str] = Query(default=None),
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """List and filter delivery partners."""
    _ = admin
    query = db.query(DeliveryPartner).options(joinedload(DeliveryPartner.assignments))

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                DeliveryPartner.full_name.ilike(term),
                DeliveryPartner.email.ilike(term),
                DeliveryPartner.city.ilike(term),
                DeliveryPartner.vehicle_number.ilike(term),
            )
        )

    if approval_status and approval_status != "all":
        query = query.filter(DeliveryPartner.approval_status == approval_status)

    if active_status == "active":
        query = query.filter(DeliveryPartner.is_active.is_(True))
    elif active_status == "inactive":
        query = query.filter(DeliveryPartner.is_active.is_(False))

    partners = query.order_by(DeliveryPartner.created_at.desc()).all()
    return [_serialize_partner(p) for p in partners]


@router.get("/delivery-partners/{partner_id}", response_model=AdminDeliveryPartnerDetailOut)
def get_delivery_partner_detail(
    partner_id: int,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Get delivery partner profile and recent delivery assignments."""
    _ = admin
    p = (
        db.query(DeliveryPartner)
        .options(joinedload(DeliveryPartner.assignments).joinedload(DeliveryAssignment.order))
        .filter(DeliveryPartner.id == partner_id)
        .first()
    )
    if not p:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Delivery partner not found."
        )

    recent_assignments = [
        AdminDeliveryAssignmentOut(
            id=a.id,
            order_id=a.order_id,
            order_number=a.order.order_number if a.order else f"ORD-{a.order_id}",
            restaurant_name=a.order.restaurant_name if a.order else "",
            status=a.status,
            assigned_at=a.assigned_at,
            delivered_at=a.delivered_at,
        )
        for a in sorted(p.assignments, key=lambda x: x.assigned_at, reverse=True)[:10]
    ]

    base = _serialize_partner(p).model_dump()
    return AdminDeliveryPartnerDetailOut(**base, recent_assignments=recent_assignments)


@router.post("/delivery-partners/{partner_id}/approve", response_model=AdminDeliveryPartnerOut)
def approve_delivery_partner(
    partner_id: int,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Approve a delivery partner registration."""
    p = (
        db.query(DeliveryPartner)
        .options(joinedload(DeliveryPartner.assignments))
        .filter(DeliveryPartner.id == partner_id)
        .first()
    )
    if not p:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Delivery partner not found."
        )

    p.approval_status = "approved"
    p.is_active = True
    p.rejection_reason = ""
    p.reviewed_at = datetime.now(timezone.utc)
    record_audit_log(
        db,
        admin,
        "APPROVE_DELIVERY_PARTNER",
        "delivery_partner",
        p.id,
        f"Approved delivery partner '{p.full_name}'",
    )
    db.commit()
    db.refresh(p)
    return _serialize_partner(p)


@router.post("/delivery-partners/{partner_id}/reject", response_model=AdminDeliveryPartnerOut)
def reject_delivery_partner(
    partner_id: int,
    payload: RejectApplicationRequest,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Reject a delivery partner registration with a reason."""
    p = (
        db.query(DeliveryPartner)
        .options(joinedload(DeliveryPartner.assignments))
        .filter(DeliveryPartner.id == partner_id)
        .first()
    )
    if not p:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Delivery partner not found."
        )

    p.approval_status = "rejected"
    p.is_active = False
    p.rejection_reason = payload.reason.strip()
    p.reviewed_at = datetime.now(timezone.utc)
    record_audit_log(
        db,
        admin,
        "REJECT_DELIVERY_PARTNER",
        "delivery_partner",
        p.id,
        f"Rejected delivery partner '{p.full_name}': {p.rejection_reason}",
    )
    db.commit()
    db.refresh(p)
    return _serialize_partner(p)


@router.patch("/delivery-partners/{partner_id}/status", response_model=AdminDeliveryPartnerOut)
def toggle_delivery_partner_status(
    partner_id: int,
    payload: ToggleStatusRequest,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Activate or deactivate a delivery partner account."""
    p = (
        db.query(DeliveryPartner)
        .options(joinedload(DeliveryPartner.assignments))
        .filter(DeliveryPartner.id == partner_id)
        .first()
    )
    if not p:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Delivery partner not found."
        )

    if payload.is_active and p.approval_status != "approved":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only approved delivery partners can be activated.",
        )

    p.is_active = payload.is_active
    action_name = "ACTIVATE_DELIVERY_PARTNER" if payload.is_active else "DEACTIVATE_DELIVERY_PARTNER"
    record_audit_log(
        db,
        admin,
        action_name,
        "delivery_partner",
        p.id,
        f"Set delivery partner '{p.full_name}' active={payload.is_active}",
    )
    db.commit()
    db.refresh(p)
    return _serialize_partner(p)


# ---------- Reports & Analytics ----------


@router.get("/reports", response_model=AdminReportsOut)
def get_admin_reports(
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Compute daily orders, monthly orders, revenue, restaurant performance, and status breakdown."""
    _ = admin
    orders = db.query(Order).all()
    restaurants = db.query(Restaurant).all()

    active_orders = [o for o in orders if o.status != "cancelled"]
    cancelled_count = sum(1 for o in orders if o.status == "cancelled")

    total_revenue = sum((Decimal(str(o.total_amount)) for o in active_orders), Decimal("0.00")).quantize(
        Decimal("0.01")
    )
    total_orders = len(orders)
    avg_order_value = (
        (total_revenue / len(active_orders)).quantize(Decimal("0.01"))
        if active_orders
        else Decimal("0.00")
    )

    # Daily orders (last 14 days)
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
    status_map: dict[str, dict] = defaultdict(lambda: {"count": 0, "revenue": Decimal("0.00")})
    rest_map: dict[int, dict] = defaultdict(lambda: {"orders": 0, "revenue": Decimal("0.00")})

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

        status_map[o.status]["count"] += 1
        status_map[o.status]["revenue"] += amt

        if o.restaurant_id:
            rest_map[o.restaurant_id]["orders"] += 1
            if o.status != "cancelled":
                rest_map[o.restaurant_id]["revenue"] += amt

    daily_orders = [
        SalesPointOut(
            date=v["date"],
            label=v["label"],
            orders=v["orders"],
            revenue=v["revenue"].quantize(Decimal("0.01")),
        )
        for v in daily_map.values()
    ]

    monthly_orders = [
        MonthlySalesOut(
            month=k,
            label=v["label"],
            orders=v["orders"],
            revenue=v["revenue"].quantize(Decimal("0.01")),
        )
        for k, v in sorted(monthly_map.items(), reverse=True)
    ]

    restaurant_performance = sorted(
        [
            RestaurantPerformanceOut(
                restaurant_id=r.id,
                restaurant_name=r.name,
                cuisine_type=r.cuisine_type,
                approval_status=r.approval_status,
                rating=Decimal(str(r.rating)),
                order_count=rest_map[r.id]["orders"],
                revenue=rest_map[r.id]["revenue"].quantize(Decimal("0.01")),
            )
            for r in restaurants
        ],
        key=lambda x: (x.revenue, x.order_count),
        reverse=True,
    )

    order_status_summary = [
        OrderStatusSummaryOut(
            status=st,
            count=data["count"],
            revenue=data["revenue"].quantize(Decimal("0.01")),
        )
        for st, data in sorted(status_map.items(), key=lambda x: x[1]["count"], reverse=True)
    ]

    return AdminReportsOut(
        total_revenue=total_revenue,
        total_orders=total_orders,
        average_order_value=avg_order_value,
        cancelled_orders_count=cancelled_count,
        daily_orders=daily_orders,
        monthly_orders=monthly_orders,
        restaurant_performance=restaurant_performance,
        order_status_summary=order_status_summary,
    )
