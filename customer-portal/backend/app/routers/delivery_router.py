"""Delivery Partner Portal routes: registration, auth, availability, assignments, active deliveries, history, earnings, and profile."""

from datetime import datetime, timedelta, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.auth import (
    create_access_token,
    get_current_delivery_partner,
    hash_password,
    verify_password,
)
from app.database import get_db
from app.models import (
    DeliveryAssignment,
    DeliveryPartner,
    Order,
    OrderStatusHistory,
    User,
)
from app.schemas import (
    ChangePasswordRequest,
    DeliveryAssignmentCardOut,
    DeliveryAuthResponse,
    DeliveryAvailabilityRequest,
    DeliveryDashboardOut,
    DeliveryEarningsOut,
    DeliveryEarningsPointOut,
    DeliveryPartnerProfileOut,
    DeliveryProfileUpdateRequest,
    DeliveryRegisterRequest,
    LoginRequest,
    MessageResponse,
    OrderItemOut,
    OrderStatusHistoryOut,
    UserOut,
)

router = APIRouter(prefix="/api/delivery", tags=["Delivery Partner Portal"])


def _require_approved_partner(partner: DeliveryPartner) -> None:
    if partner.approval_status != "approved" or not partner.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your delivery partner account must be approved and active to handle deliveries.",
        )


def _serialize_order_card(
    order: Order, assignment: DeliveryAssignment | None = None
) -> DeliveryAssignmentCardOut:
    restaurant = order.restaurant
    return DeliveryAssignmentCardOut(
        assignment_id=assignment.id if assignment else None,
        order_id=order.id,
        order_number=order.order_number,
        restaurant_name=order.restaurant_name,
        restaurant_address=restaurant.address if restaurant else "Partner Kitchen",
        restaurant_phone=restaurant.phone if restaurant else "",
        customer_name=order.user.full_name if order.user else "Customer",
        delivery_address=order.delivery_address_snapshot,
        delivery_fee=Decimal(str(order.delivery_fee)).quantize(Decimal("0.01")),
        total_amount=Decimal(str(order.total_amount)).quantize(Decimal("0.01")),
        order_status=order.status,
        assignment_status=assignment.status if assignment else "available",
        item_count=sum(i.quantity for i in order.items),
        items=[OrderItemOut.model_validate(i) for i in order.items],
        special_instructions=order.special_instructions or "",
        assigned_at=assignment.assigned_at if assignment else None,
        picked_up_at=assignment.picked_up_at if assignment else None,
        delivered_at=assignment.delivered_at if assignment else None,
        created_at=order.created_at,
        status_history=[OrderStatusHistoryOut.model_validate(h) for h in order.status_history],
    )


def _record_order_history(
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
            changed_by_role="delivery_partner",
            note=note,
        )
    )


# ---------- Registration & Authentication ----------


@router.post(
    "/auth/register", response_model=DeliveryAuthResponse, status_code=status.HTTP_201_CREATED
)
def register_delivery_partner(payload: DeliveryRegisterRequest, db: Session = Depends(get_db)):
    """Register a new delivery partner (starts pending admin approval)."""
    normalized_email = payload.email.strip().lower()
    if db.query(User).filter(User.email == normalized_email).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email already exists.",
        )
    if db.query(DeliveryPartner).filter(DeliveryPartner.email == normalized_email).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A delivery partner with this email is already registered.",
        )

    user = User(
        full_name=payload.full_name.strip(),
        email=normalized_email,
        phone=payload.phone.strip(),
        password_hash=hash_password(payload.password),
        role="delivery_partner",
        is_active=True,
    )
    db.add(user)
    db.flush()

    partner = DeliveryPartner(
        user_id=user.id,
        full_name=payload.full_name.strip(),
        email=normalized_email,
        phone=payload.phone.strip(),
        address=payload.address.strip(),
        city=payload.city.strip(),
        vehicle_type=payload.vehicle_type.strip(),
        vehicle_number=payload.vehicle_number.strip().upper(),
        approval_status="pending",
        is_active=False,
        is_available=False,
    )
    db.add(partner)
    db.commit()
    db.refresh(user)
    db.refresh(partner)

    token = create_access_token(user.id, user.email, role="delivery_partner")
    return DeliveryAuthResponse(
        access_token=token,
        user=UserOut.model_validate(user),
        partner=DeliveryPartnerProfileOut.model_validate(partner),
    )


@router.post("/auth/login", response_model=DeliveryAuthResponse)
def login_delivery_partner(payload: LoginRequest, db: Session = Depends(get_db)):
    """Authenticate a delivery partner account."""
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
            detail="This user account has been deactivated.",
        )
    if user.role != "delivery_partner":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Please sign in with a delivery partner account.",
        )

    partner = db.query(DeliveryPartner).filter(DeliveryPartner.user_id == user.id).first()
    if not partner:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No delivery partner profile linked to this account.",
        )

    token = create_access_token(user.id, user.email, role="delivery_partner")
    return DeliveryAuthResponse(
        access_token=token,
        user=UserOut.model_validate(user),
        partner=DeliveryPartnerProfileOut.model_validate(partner),
    )


@router.post("/auth/logout", response_model=MessageResponse)
def logout_delivery_partner(
    ctx: tuple[User, DeliveryPartner] = Depends(get_current_delivery_partner),
):
    """Acknowledge delivery partner logout."""
    _, partner = ctx
    return MessageResponse(message=f"Signed out {partner.full_name} from Delivery Portal.")


# ---------- Dashboard & Availability ----------


@router.get("/dashboard", response_model=DeliveryDashboardOut)
def get_delivery_dashboard(
    ctx: tuple[User, DeliveryPartner] = Depends(get_current_delivery_partner),
    db: Session = Depends(get_db),
):
    """Return today's deliveries, completed count, pending count, and total earnings."""
    _, partner = ctx

    my_assignments = (
        db.query(DeliveryAssignment)
        .options(
            joinedload(DeliveryAssignment.order).joinedload(Order.restaurant),
            joinedload(DeliveryAssignment.order).joinedload(Order.user),
            joinedload(DeliveryAssignment.order).joinedload(Order.items),
            joinedload(DeliveryAssignment.order).joinedload(Order.status_history),
        )
        .filter(DeliveryAssignment.delivery_partner_id == partner.id)
        .order_by(DeliveryAssignment.assigned_at.desc())
        .all()
    )

    today = datetime.now(timezone.utc).date()
    completed = [a for a in my_assignments if a.status == "delivered"]
    todays_deliveries = sum(
        1
        for a in completed
        if a.delivered_at and a.delivered_at.astimezone(timezone.utc).date() == today
    )
    active_list = [a for a in my_assignments if a.status in ("assigned", "picked_up", "in_transit")]

    # Available ready_for_pickup orders not yet accepted by any partner
    available_orders_count = (
        db.query(Order)
        .outerjoin(DeliveryAssignment, DeliveryAssignment.order_id == Order.id)
        .filter(
            Order.status == "ready_for_pickup",
            (DeliveryAssignment.id.is_(None))
            | (DeliveryAssignment.delivery_partner_id.is_(None)),
        )
        .count()
    )

    total_earnings = sum(
        (Decimal(str(a.order.delivery_fee)) for a in completed if a.order),
        Decimal("0.00"),
    ).quantize(Decimal("0.01"))

    recent_cards = [
        _serialize_order_card(a.order, a) for a in my_assignments[:6] if a.order
    ]

    return DeliveryDashboardOut(
        partner=DeliveryPartnerProfileOut.model_validate(partner),
        todays_deliveries=todays_deliveries,
        completed_deliveries=len(completed),
        pending_deliveries=available_orders_count + len(active_list),
        active_deliveries_count=len(active_list),
        total_earnings=total_earnings,
        recent_deliveries=recent_cards,
    )


@router.patch("/availability", response_model=DeliveryPartnerProfileOut)
def update_availability(
    payload: DeliveryAvailabilityRequest,
    ctx: tuple[User, DeliveryPartner] = Depends(get_current_delivery_partner),
    db: Session = Depends(get_db),
):
    """Toggle online/offline availability for an approved delivery partner."""
    _, partner = ctx
    _require_approved_partner(partner)
    partner.is_available = payload.is_available
    db.commit()
    db.refresh(partner)
    return partner


# ---------- Delivery Assignments ----------


@router.get("/assignments", response_model=list[DeliveryAssignmentCardOut])
def list_available_assignments(
    ctx: tuple[User, DeliveryPartner] = Depends(get_current_delivery_partner),
    db: Session = Depends(get_db),
):
    """List ready-for-pickup orders available to accept and assignments queued for this partner."""
    _, partner = ctx
    _require_approved_partner(partner)

    # 1. Orders assigned specifically to this partner awaiting pickup/accept confirmation
    assigned_rows = (
        db.query(DeliveryAssignment)
        .options(
            joinedload(DeliveryAssignment.order).joinedload(Order.restaurant),
            joinedload(DeliveryAssignment.order).joinedload(Order.user),
            joinedload(DeliveryAssignment.order).joinedload(Order.items),
            joinedload(DeliveryAssignment.order).joinedload(Order.status_history),
        )
        .filter(
            DeliveryAssignment.delivery_partner_id == partner.id,
            DeliveryAssignment.status == "assigned",
        )
        .order_by(DeliveryAssignment.assigned_at.desc())
        .all()
    )

    # 2. Marketplace orders marked ready_for_pickup without a partner claimed yet
    open_orders = (
        db.query(Order)
        .options(
            joinedload(Order.restaurant),
            joinedload(Order.user),
            joinedload(Order.items),
            joinedload(Order.status_history),
            joinedload(Order.delivery_assignment),
        )
        .outerjoin(DeliveryAssignment, DeliveryAssignment.order_id == Order.id)
        .filter(
            Order.status == "ready_for_pickup",
            (DeliveryAssignment.id.is_(None))
            | (DeliveryAssignment.delivery_partner_id.is_(None)),
        )
        .order_by(Order.created_at.desc())
        .all()
    )

    cards = [_serialize_order_card(a.order, a) for a in assigned_rows if a.order]
    seen_order_ids = {c.order_id for c in cards}
    for o in open_orders:
        if o.id not in seen_order_ids:
            cards.append(_serialize_order_card(o, o.delivery_assignment))
    return cards


@router.post("/assignments/{order_id}/accept", response_model=DeliveryAssignmentCardOut)
def accept_delivery_assignment(
    order_id: int,
    ctx: tuple[User, DeliveryPartner] = Depends(get_current_delivery_partner),
    db: Session = Depends(get_db),
):
    """Claim and accept a delivery assignment exclusively (prevents duplicate acceptance)."""
    user, partner = ctx
    _require_approved_partner(partner)

    order = (
        db.query(Order)
        .filter(Order.id == order_id)
        .with_for_update()
        .first()
    )
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")

    if order.status in ("delivered", "cancelled"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot accept an order with status '{order.status}'.",
        )

    existing = (
        db.query(DeliveryAssignment)
        .filter(DeliveryAssignment.order_id == order.id)
        .with_for_update()
        .first()
    )

    if existing:
        if existing.delivery_partner_id and existing.delivery_partner_id != partner.id:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This delivery assignment has already been accepted by another partner.",
            )
        if existing.delivery_partner_id == partner.id and existing.status != "available":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="You have already accepted this delivery assignment.",
            )
        existing.delivery_partner_id = partner.id
        existing.status = "assigned"
        existing.assigned_at = datetime.now(timezone.utc)
        assignment = existing
    else:
        if order.status != "ready_for_pickup":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Order is not ready for pickup yet.",
            )
        assignment = DeliveryAssignment(
            order_id=order.id,
            delivery_partner_id=partner.id,
            status="assigned",
            assigned_at=datetime.now(timezone.utc),
        )
        db.add(assignment)

    _record_order_history(
        db,
        order,
        order.status,
        "assigned",
        user,
        f"Delivery accepted by partner {partner.full_name}",
    )
    db.commit()

    refreshed_order = (
        db.query(Order)
        .options(
            joinedload(Order.restaurant),
            joinedload(Order.user),
            joinedload(Order.items),
            joinedload(Order.status_history),
        )
        .filter(Order.id == order.id)
        .first()
    )
    db.refresh(assignment)
    return _serialize_order_card(refreshed_order, assignment)


# ---------- Active Delivery & Status Progression ----------


def _get_partner_assignment(
    db: Session, assignment_id: int, partner_id: int
) -> DeliveryAssignment:
    assignment = (
        db.query(DeliveryAssignment)
        .options(
            joinedload(DeliveryAssignment.order).joinedload(Order.restaurant),
            joinedload(DeliveryAssignment.order).joinedload(Order.user),
            joinedload(DeliveryAssignment.order).joinedload(Order.items),
            joinedload(DeliveryAssignment.order).joinedload(Order.payment),
            joinedload(DeliveryAssignment.order).joinedload(Order.status_history),
        )
        .filter(DeliveryAssignment.id == assignment_id)
        .first()
    )
    if not assignment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Delivery assignment not found."
        )
    if assignment.delivery_partner_id != partner_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the assigned delivery partner can update this delivery.",
        )
    return assignment


@router.get("/active", response_model=list[DeliveryAssignmentCardOut])
def list_active_deliveries(
    ctx: tuple[User, DeliveryPartner] = Depends(get_current_delivery_partner),
    db: Session = Depends(get_db),
):
    """Return active accepted deliveries (assigned, picked_up, in_transit) for this partner."""
    _, partner = ctx
    rows = (
        db.query(DeliveryAssignment)
        .options(
            joinedload(DeliveryAssignment.order).joinedload(Order.restaurant),
            joinedload(DeliveryAssignment.order).joinedload(Order.user),
            joinedload(DeliveryAssignment.order).joinedload(Order.items),
            joinedload(DeliveryAssignment.order).joinedload(Order.status_history),
        )
        .filter(
            DeliveryAssignment.delivery_partner_id == partner.id,
            DeliveryAssignment.status.in_(["assigned", "picked_up", "in_transit"]),
        )
        .order_by(DeliveryAssignment.assigned_at.desc())
        .all()
    )
    return [_serialize_order_card(a.order, a) for a in rows if a.order]


@router.post("/active/{assignment_id}/pickup", response_model=DeliveryAssignmentCardOut)
def mark_picked_up(
    assignment_id: int,
    ctx: tuple[User, DeliveryPartner] = Depends(get_current_delivery_partner),
    db: Session = Depends(get_db),
):
    """Mark an accepted delivery as picked up from the restaurant."""
    user, partner = ctx
    _require_approved_partner(partner)
    assignment = _get_partner_assignment(db, assignment_id, partner.id)

    if assignment.status != "assigned":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot mark picked up from current state '{assignment.status}'.",
        )

    order = assignment.order
    prev_status = order.status
    assignment.status = "picked_up"
    assignment.picked_up_at = datetime.now(timezone.utc)

    _record_order_history(
        db,
        order,
        prev_status,
        "picked_up",
        user,
        f"Picked up from {order.restaurant_name} by {partner.full_name}",
    )
    db.commit()
    db.refresh(assignment)
    return _serialize_order_card(assignment.order, assignment)


@router.post("/active/{assignment_id}/out-for-delivery", response_model=DeliveryAssignmentCardOut)
def mark_out_for_delivery(
    assignment_id: int,
    ctx: tuple[User, DeliveryPartner] = Depends(get_current_delivery_partner),
    db: Session = Depends(get_db),
):
    """Mark a picked-up order as out for delivery."""
    user, partner = ctx
    _require_approved_partner(partner)
    assignment = _get_partner_assignment(db, assignment_id, partner.id)

    if assignment.status != "picked_up":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Order must be picked up before marking out for delivery.",
        )

    order = assignment.order
    prev_status = order.status
    assignment.status = "in_transit"
    order.status = "out_for_delivery"

    _record_order_history(
        db,
        order,
        prev_status,
        "out_for_delivery",
        user,
        f"Out for delivery with {partner.full_name}",
    )
    db.commit()
    db.refresh(assignment)
    return _serialize_order_card(assignment.order, assignment)


@router.post("/active/{assignment_id}/deliver", response_model=DeliveryAssignmentCardOut)
def complete_delivery(
    assignment_id: int,
    ctx: tuple[User, DeliveryPartner] = Depends(get_current_delivery_partner),
    db: Session = Depends(get_db),
):
    """Mark an order as delivered (enforces pickup before delivery)."""
    user, partner = ctx
    _require_approved_partner(partner)
    assignment = _get_partner_assignment(db, assignment_id, partner.id)

    if assignment.status == "assigned":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A delivery cannot be marked delivered before pickup.",
        )
    if assignment.status not in ("picked_up", "in_transit"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot complete delivery from state '{assignment.status}'.",
        )

    order = assignment.order
    prev_status = order.status
    now = datetime.now(timezone.utc)

    assignment.status = "delivered"
    assignment.delivered_at = now
    order.status = "delivered"
    partner.total_deliveries = (partner.total_deliveries or 0) + 1

    if order.payment and order.payment.method == "cash_on_delivery" and order.payment.status == "pending":
        order.payment.status = "paid"
        order.payment.paid_at = now

    _record_order_history(
        db,
        order,
        prev_status,
        "delivered",
        user,
        f"Delivered to customer by {partner.full_name}",
    )
    db.commit()
    db.refresh(assignment)
    return _serialize_order_card(assignment.order, assignment)


# ---------- History & Earnings ----------


@router.get("/history", response_model=list[DeliveryAssignmentCardOut])
def get_delivery_history(
    ctx: tuple[User, DeliveryPartner] = Depends(get_current_delivery_partner),
    db: Session = Depends(get_db),
):
    """Return completed deliveries for the signed-in delivery partner."""
    _, partner = ctx
    rows = (
        db.query(DeliveryAssignment)
        .options(
            joinedload(DeliveryAssignment.order).joinedload(Order.restaurant),
            joinedload(DeliveryAssignment.order).joinedload(Order.user),
            joinedload(DeliveryAssignment.order).joinedload(Order.items),
            joinedload(DeliveryAssignment.order).joinedload(Order.status_history),
        )
        .filter(
            DeliveryAssignment.delivery_partner_id == partner.id,
            DeliveryAssignment.status == "delivered",
        )
        .order_by(DeliveryAssignment.delivered_at.desc(), DeliveryAssignment.assigned_at.desc())
        .all()
    )
    return [_serialize_order_card(a.order, a) for a in rows if a.order]


@router.get("/earnings", response_model=DeliveryEarningsOut)
def get_delivery_earnings(
    ctx: tuple[User, DeliveryPartner] = Depends(get_current_delivery_partner),
    db: Session = Depends(get_db),
):
    """Calculate daily, weekly, and total earnings from completed deliveries."""
    _, partner = ctx
    completed = (
        db.query(DeliveryAssignment)
        .options(joinedload(DeliveryAssignment.order))
        .filter(
            DeliveryAssignment.delivery_partner_id == partner.id,
            DeliveryAssignment.status == "delivered",
        )
        .all()
    )

    today = datetime.now(timezone.utc).date()
    start_14 = today - timedelta(days=13)
    week_start = today - timedelta(days=6)

    daily_map: dict[str, dict] = {}
    for offset in range(14):
        d = start_14 + timedelta(days=offset)
        k = d.isoformat()
        daily_map[k] = {
            "date": k,
            "label": d.strftime("%b %d"),
            "deliveries": 0,
            "earnings": Decimal("0.00"),
        }

    weekly_earnings = Decimal("0.00")
    total_earnings = Decimal("0.00")

    for a in completed:
        if not a.order:
            continue
        fee = Decimal(str(a.order.delivery_fee)).quantize(Decimal("0.01"))
        total_earnings += fee

        ref_ts = a.delivered_at or a.assigned_at
        ref_date = ref_ts.astimezone(timezone.utc).date()
        if ref_date >= week_start:
            weekly_earnings += fee

        day_key = ref_date.isoformat()
        if day_key in daily_map:
            daily_map[day_key]["deliveries"] += 1
            daily_map[day_key]["earnings"] += fee

    daily_earnings = [
        DeliveryEarningsPointOut(
            date=v["date"],
            label=v["label"],
            deliveries=v["deliveries"],
            earnings=v["earnings"].quantize(Decimal("0.01")),
        )
        for v in daily_map.values()
    ]

    return DeliveryEarningsOut(
        daily_earnings=daily_earnings,
        weekly_earnings=weekly_earnings.quantize(Decimal("0.01")),
        total_earnings=total_earnings.quantize(Decimal("0.01")),
        completed_delivery_count=len(completed),
    )


# ---------- Profile & Password ----------


@router.get("/profile", response_model=DeliveryPartnerProfileOut)
def get_delivery_profile(
    ctx: tuple[User, DeliveryPartner] = Depends(get_current_delivery_partner),
):
    """View delivery partner personal and vehicle details."""
    _, partner = ctx
    return partner


@router.put("/profile", response_model=DeliveryPartnerProfileOut)
def update_delivery_profile(
    payload: DeliveryProfileUpdateRequest,
    ctx: tuple[User, DeliveryPartner] = Depends(get_current_delivery_partner),
    db: Session = Depends(get_db),
):
    """Update delivery partner personal info and vehicle registration details."""
    user, partner = ctx
    user.full_name = payload.full_name.strip()
    user.phone = payload.phone.strip()

    partner.full_name = payload.full_name.strip()
    partner.phone = payload.phone.strip()
    partner.address = payload.address.strip()
    partner.city = payload.city.strip()
    partner.vehicle_type = payload.vehicle_type.strip()
    partner.vehicle_number = payload.vehicle_number.strip().upper()

    db.commit()
    db.refresh(partner)
    return partner


@router.put("/profile/password", response_model=MessageResponse)
def change_delivery_password(
    payload: ChangePasswordRequest,
    ctx: tuple[User, DeliveryPartner] = Depends(get_current_delivery_partner),
    db: Session = Depends(get_db),
):
    """Change delivery partner password after verifying current password."""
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
    return MessageResponse(message="Password updated successfully.")
