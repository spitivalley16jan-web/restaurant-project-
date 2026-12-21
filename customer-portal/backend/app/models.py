"""SQLAlchemy ORM models for the shared Food Delivery Marketplace PostgreSQL database."""

from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from app.database import Base


def utc_now():
    return datetime.now(timezone.utc)


class User(Base):
    """Marketplace user accounts (customers, administrators, etc.)."""

    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    phone = Column(String(30), nullable=False, default="")
    password_hash = Column(String(255), nullable=False)
    role = Column(String(30), nullable=False, default="customer")
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    addresses = relationship("CustomerAddress", back_populates="user", cascade="all, delete-orphan")
    cart = relationship("Cart", back_populates="user", uselist=False, cascade="all, delete-orphan")
    orders = relationship("Order", back_populates="user", cascade="all, delete-orphan")


class CustomerAddress(Base):
    """Saved delivery addresses belonging to a customer."""

    __tablename__ = "customer_addresses"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    label = Column(String(50), nullable=False)
    recipient_name = Column(String(120), nullable=False)
    phone = Column(String(30), nullable=False)
    street_address = Column(String(255), nullable=False)
    city = Column(String(100), nullable=False)
    postal_code = Column(String(20), nullable=False)
    delivery_instructions = Column(String(255), nullable=True, default="")
    is_default = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    user = relationship("User", back_populates="addresses")


class Restaurant(Base):
    """Partner restaurants available for discovery, ordering, and admin approval."""

    __tablename__ = "restaurants"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False, index=True)
    slug = Column(String(160), unique=True, nullable=False, index=True)
    cuisine_type = Column(String(100), nullable=False, index=True)
    description = Column(Text, nullable=False)
    image_url = Column(String(500), nullable=False)
    banner_url = Column(String(500), nullable=False)
    rating = Column(Numeric(3, 2), nullable=False, default=4.50)
    review_count = Column(Integer, nullable=False, default=0)
    delivery_time_min = Column(Integer, nullable=False, default=25)
    delivery_time_max = Column(Integer, nullable=False, default=35)
    delivery_fee = Column(Numeric(10, 2), nullable=False, default=2.99)
    minimum_order = Column(Numeric(10, 2), nullable=False, default=10.00)
    city = Column(String(100), nullable=False, index=True)
    address = Column(String(255), nullable=False)
    owner_user_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    owner_name = Column(String(120), nullable=False, default="")
    owner_email = Column(String(255), nullable=False, default="")
    phone = Column(String(30), nullable=False, default="")
    opening_hours = Column(String(255), nullable=False, default="10:00 AM - 10:30 PM Daily")
    approval_status = Column(String(30), nullable=False, default="approved", index=True)
    rejection_reason = Column(Text, nullable=False, default="")
    is_active = Column(Boolean, nullable=False, default=True)
    is_popular = Column(Boolean, nullable=False, default=False)
    is_open = Column(Boolean, nullable=False, default=True)
    reviewed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    food_items = relationship("FoodItem", back_populates="restaurant", cascade="all, delete-orphan")
    documents = relationship(
        "RestaurantDocument", back_populates="restaurant", cascade="all, delete-orphan"
    )


class RestaurantDocument(Base):
    """Compliance & verification documents submitted by partner restaurants."""

    __tablename__ = "restaurant_documents"

    id = Column(Integer, primary_key=True, index=True)
    restaurant_id = Column(
        Integer, ForeignKey("restaurants.id", ondelete="CASCADE"), nullable=False, index=True
    )
    document_type = Column(String(100), nullable=False)
    document_number = Column(String(100), nullable=False)
    file_url = Column(String(500), nullable=False, default="")
    status = Column(String(30), nullable=False, default="pending")  # pending | verified | rejected
    uploaded_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    restaurant = relationship("Restaurant", back_populates="documents")


class FoodCategory(Base):
    """Curated food categories managed by administrators."""

    __tablename__ = "food_categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    slug = Column(String(120), unique=True, nullable=False, index=True)
    description = Column(String(255), nullable=False, default="")
    image_url = Column(String(500), nullable=False)
    display_order = Column(Integer, nullable=False, default=0)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    food_items = relationship("FoodItem", back_populates="category")


class FoodItem(Base):
    """Individual menu dishes belonging to a restaurant and food category."""

    __tablename__ = "food_items"

    id = Column(Integer, primary_key=True, index=True)
    restaurant_id = Column(
        Integer, ForeignKey("restaurants.id", ondelete="CASCADE"), nullable=False, index=True
    )
    category_id = Column(
        Integer, ForeignKey("food_categories.id", ondelete="SET NULL"), nullable=True, index=True
    )
    name = Column(String(150), nullable=False, index=True)
    description = Column(Text, nullable=False)
    price = Column(Numeric(10, 2), nullable=False)
    image_url = Column(String(500), nullable=False)
    card_aspect = Column(String(20), nullable=False, default="portrait")
    collection_tag = Column(String(100), nullable=True)
    is_vegetarian = Column(Boolean, nullable=False, default=False)
    is_recommended = Column(Boolean, nullable=False, default=False)
    is_available = Column(Boolean, nullable=False, default=True)
    prep_time_min = Column(Integer, nullable=False, default=15)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    restaurant = relationship("Restaurant", back_populates="food_items")
    category = relationship("FoodCategory", back_populates="food_items")
    images = relationship("FoodImage", back_populates="food_item", cascade="all, delete-orphan")


class FoodImage(Base):
    """Food photography records linked to menu items."""

    __tablename__ = "food_images"

    id = Column(Integer, primary_key=True, index=True)
    food_item_id = Column(
        Integer, ForeignKey("food_items.id", ondelete="CASCADE"), nullable=False, index=True
    )
    image_url = Column(String(500), nullable=False)
    is_primary = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    food_item = relationship("FoodItem", back_populates="images")


class Cart(Base):
    """Active shopping cart for a customer (restricted to one restaurant at a time)."""

    __tablename__ = "carts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    restaurant_id = Column(Integer, ForeignKey("restaurants.id", ondelete="SET NULL"), nullable=True)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    user = relationship("User", back_populates="cart")
    restaurant = relationship("Restaurant")
    items = relationship("CartItem", back_populates="cart", cascade="all, delete-orphan")


class CartItem(Base):
    """Line item inside a customer's shopping cart."""

    __tablename__ = "cart_items"
    __table_args__ = (UniqueConstraint("cart_id", "food_item_id", name="uq_cart_food_item"),)

    id = Column(Integer, primary_key=True, index=True)
    cart_id = Column(Integer, ForeignKey("carts.id", ondelete="CASCADE"), nullable=False, index=True)
    food_item_id = Column(Integer, ForeignKey("food_items.id", ondelete="CASCADE"), nullable=False)
    quantity = Column(Integer, nullable=False, default=1)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    cart = relationship("Cart", back_populates="items")
    food_item = relationship("FoodItem")


class Order(Base):
    """Placed food delivery order with backend-calculated totals and snapshot address."""

    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    order_number = Column(String(40), unique=True, nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    restaurant_id = Column(
        Integer, ForeignKey("restaurants.id", ondelete="SET NULL"), nullable=True, index=True
    )
    restaurant_name = Column(String(150), nullable=False)
    status = Column(String(40), nullable=False, default="confirmed", index=True)
    subtotal = Column(Numeric(10, 2), nullable=False)
    delivery_fee = Column(Numeric(10, 2), nullable=False)
    total_amount = Column(Numeric(10, 2), nullable=False)
    delivery_address_snapshot = Column(Text, nullable=False)
    special_instructions = Column(Text, nullable=True, default="")
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    user = relationship("User", back_populates="orders")
    restaurant = relationship("Restaurant")
    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")
    payment = relationship("Payment", back_populates="order", uselist=False, cascade="all, delete-orphan")
    delivery_assignment = relationship(
        "DeliveryAssignment", back_populates="order", uselist=False, cascade="all, delete-orphan"
    )
    status_history = relationship(
        "OrderStatusHistory",
        back_populates="order",
        cascade="all, delete-orphan",
        order_by="OrderStatusHistory.created_at.asc()",
    )


class OrderStatusHistory(Base):
    """Audit trail of status transitions on each order."""

    __tablename__ = "order_status_history"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True)
    from_status = Column(String(40), nullable=False, default="")
    to_status = Column(String(40), nullable=False)
    changed_by_user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    changed_by_role = Column(String(40), nullable=False, default="system")
    note = Column(String(255), nullable=False, default="")
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    order = relationship("Order", back_populates="status_history")


class OrderItem(Base):
    """Line item snapshot inside a placed order."""

    __tablename__ = "order_items"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True)
    food_item_id = Column(Integer, ForeignKey("food_items.id", ondelete="SET NULL"), nullable=True)
    food_name = Column(String(150), nullable=False)
    food_image_url = Column(String(500), nullable=False, default="")
    unit_price = Column(Numeric(10, 2), nullable=False)
    quantity = Column(Integer, nullable=False)
    line_total = Column(Numeric(10, 2), nullable=False)

    order = relationship("Order", back_populates="items")


class Payment(Base):
    """Payment record linked to an order (Cash on Delivery or Demo Online Payment)."""

    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id", ondelete="CASCADE"), unique=True, nullable=False)
    method = Column(String(40), nullable=False)
    status = Column(String(40), nullable=False)
    amount = Column(Numeric(10, 2), nullable=False)
    transaction_reference = Column(String(100), nullable=False)
    paid_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    order = relationship("Order", back_populates="payment")


class DeliveryPartner(Base):
    """Delivery rider/driver partner accounts managed and approved by admin."""

    __tablename__ = "delivery_partners"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    phone = Column(String(30), nullable=False)
    vehicle_type = Column(String(50), nullable=False, default="Scooter")
    vehicle_number = Column(String(40), nullable=False, default="")
    address = Column(String(255), nullable=False, default="")
    city = Column(String(100), nullable=False, index=True)
    approval_status = Column(String(30), nullable=False, default="pending", index=True)
    rejection_reason = Column(Text, nullable=False, default="")
    is_active = Column(Boolean, nullable=False, default=True)
    is_available = Column(Boolean, nullable=False, default=True)
    rating = Column(Numeric(3, 2), nullable=False, default=4.80)
    total_deliveries = Column(Integer, nullable=False, default=0)
    reviewed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    assignments = relationship("DeliveryAssignment", back_populates="partner")


class DeliveryAssignment(Base):
    """Delivery dispatch assignment linking an order to a delivery partner."""

    __tablename__ = "delivery_assignments"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(
        Integer, ForeignKey("orders.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    delivery_partner_id = Column(
        Integer, ForeignKey("delivery_partners.id", ondelete="SET NULL"), nullable=True, index=True
    )
    status = Column(String(40), nullable=False, default="assigned")
    notes = Column(String(255), nullable=False, default="")
    assigned_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    picked_up_at = Column(DateTime(timezone=True), nullable=True)
    delivered_at = Column(DateTime(timezone=True), nullable=True)

    order = relationship("Order", back_populates="delivery_assignment")
    partner = relationship("DeliveryPartner", back_populates="assignments")


class AdminAuditLog(Base):
    """Timestamped audit trail for important administrative actions."""

    __tablename__ = "admin_audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    admin_user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    admin_email = Column(String(255), nullable=False)
    action = Column(String(80), nullable=False, index=True)
    target_type = Column(String(60), nullable=False)
    target_id = Column(Integer, nullable=True)
    details = Column(Text, nullable=False, default="")
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False, index=True)
