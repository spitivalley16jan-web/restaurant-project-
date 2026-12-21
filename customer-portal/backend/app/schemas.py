"""Pydantic request and response schemas for the Customer Food Delivery Portal."""

from datetime import datetime
from decimal import Decimal
from typing import Literal, Optional

from pydantic import BaseModel, EmailStr, Field


# ---------- Auth & User Schemas ----------

class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    phone: str = Field(default="", max_length=30)
    password: str = Field(..., min_length=6, max_length=100)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1)


class UserOut(BaseModel):
    id: int
    full_name: str
    email: str
    phone: str
    role: str
    created_at: datetime

    model_config = {"from_attributes": True}


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class UpdateProfileRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    phone: str = Field(default="", max_length=30)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1)
    new_password: str = Field(..., min_length=6, max_length=100)


class MessageResponse(BaseModel):
    message: str


# ---------- Address Schemas ----------

class AddressCreate(BaseModel):
    label: str = Field(..., min_length=1, max_length=50)
    recipient_name: str = Field(..., min_length=2, max_length=120)
    phone: str = Field(..., min_length=5, max_length=30)
    street_address: str = Field(..., min_length=4, max_length=255)
    city: str = Field(..., min_length=2, max_length=100)
    postal_code: str = Field(..., min_length=3, max_length=20)
    delivery_instructions: Optional[str] = Field(default="", max_length=255)
    is_default: bool = False


class AddressUpdate(AddressCreate):
    pass


class AddressOut(BaseModel):
    id: int
    label: str
    recipient_name: str
    phone: str
    street_address: str
    city: str
    postal_code: str
    delivery_instructions: Optional[str] = ""
    is_default: bool
    created_at: datetime

    model_config = {"from_attributes": True}


# ---------- Catalog Schemas ----------

class CategoryOut(BaseModel):
    id: int
    name: str
    slug: str
    description: str
    image_url: str
    display_order: int

    model_config = {"from_attributes": True}


class RestaurantSummaryOut(BaseModel):
    id: int
    name: str
    slug: str
    cuisine_type: str
    description: str
    image_url: str
    banner_url: str
    rating: Decimal
    review_count: int
    delivery_time_min: int
    delivery_time_max: int
    delivery_fee: Decimal
    minimum_order: Decimal
    city: str
    address: str
    is_popular: bool
    is_open: bool

    model_config = {"from_attributes": True}


class FoodItemOut(BaseModel):
    id: int
    restaurant_id: int
    restaurant_name: str = ""
    category_id: Optional[int] = None
    category_name: str = ""
    name: str
    description: str
    price: Decimal
    image_url: str
    card_aspect: str
    collection_tag: Optional[str] = None
    is_vegetarian: bool
    is_recommended: bool
    is_available: bool
    prep_time_min: int

    model_config = {"from_attributes": True}


class RestaurantDetailOut(RestaurantSummaryOut):
    food_items: list[FoodItemOut] = []
    categories: list[CategoryOut] = []


# ---------- Cart Schemas ----------

class AddToCartRequest(BaseModel):
    food_item_id: int
    quantity: int = Field(default=1, ge=1, le=50)
    replace_cart: bool = False


class UpdateCartItemRequest(BaseModel):
    quantity: int = Field(..., ge=0, le=50)


class CartItemOut(BaseModel):
    id: int
    food_item_id: int
    name: str
    description: str
    image_url: str
    unit_price: Decimal
    quantity: int
    line_total: Decimal


class CartOut(BaseModel):
    id: Optional[int] = None
    restaurant: Optional[RestaurantSummaryOut] = None
    items: list[CartItemOut] = []
    item_count: int = 0
    subtotal: Decimal = Decimal("0.00")
    delivery_fee: Decimal = Decimal("0.00")
    total_amount: Decimal = Decimal("0.00")


# ---------- Checkout & Order Schemas ----------

class CheckoutRequest(BaseModel):
    address_id: int
    payment_method: Literal["cash_on_delivery", "demo_online"]
    special_instructions: Optional[str] = Field(default="", max_length=500)
    demo_card_last4: Optional[str] = Field(default=None, max_length=4)


class OrderItemOut(BaseModel):
    id: int
    food_item_id: Optional[int] = None
    food_name: str
    food_image_url: str
    unit_price: Decimal
    quantity: int
    line_total: Decimal

    model_config = {"from_attributes": True}


class PaymentOut(BaseModel):
    id: int
    method: str
    status: str
    amount: Decimal
    transaction_reference: str
    paid_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class OrderOut(BaseModel):
    id: int
    order_number: str
    restaurant_id: Optional[int] = None
    restaurant_name: str
    status: str
    subtotal: Decimal
    delivery_fee: Decimal
    total_amount: Decimal
    delivery_address_snapshot: str
    special_instructions: Optional[str] = ""
    can_cancel: bool = False
    created_at: datetime
    updated_at: datetime
    items: list[OrderItemOut] = []
    payment: Optional[PaymentOut] = None

    model_config = {"from_attributes": True}


# ---------- Admin Portal Schemas ----------

class AdminDashboardOrderOut(BaseModel):
    id: int
    order_number: str
    customer_name: str
    restaurant_name: str
    status: str
    total_amount: Decimal
    created_at: datetime


class SalesPointOut(BaseModel):
    date: str
    label: str
    orders: int
    revenue: Decimal


class AuditLogOut(BaseModel):
    id: int
    admin_email: str
    action: str
    target_type: str
    target_id: Optional[int] = None
    details: str
    created_at: datetime

    model_config = {"from_attributes": True}


class AdminDashboardOut(BaseModel):
    total_customers: int
    total_restaurants: int
    active_restaurants: int
    total_orders: int
    total_delivery_partners: int
    total_sales: Decimal
    pending_restaurant_approvals: int
    pending_partner_approvals: int
    recent_orders: list[AdminDashboardOrderOut]
    sales_overview: list[SalesPointOut]
    recent_audit_logs: list[AuditLogOut]


class AdminCustomerOut(BaseModel):
    id: int
    full_name: str
    email: str
    phone: str
    is_active: bool
    order_count: int
    total_spent: Decimal
    address_count: int
    created_at: datetime


class AdminCustomerDetailOut(AdminCustomerOut):
    addresses: list[AddressOut] = []
    recent_orders: list[AdminDashboardOrderOut] = []


class ToggleStatusRequest(BaseModel):
    is_active: bool


class RejectApplicationRequest(BaseModel):
    reason: str = Field(..., min_length=3, max_length=500)


class RestaurantDocumentOut(BaseModel):
    id: int
    document_type: str
    document_number: str
    file_url: str
    status: str
    uploaded_at: datetime

    model_config = {"from_attributes": True}


class AdminRestaurantOut(BaseModel):
    id: int
    name: str
    slug: str
    cuisine_type: str
    description: str
    image_url: str
    banner_url: str
    rating: Decimal
    review_count: int
    delivery_time_min: int
    delivery_time_max: int
    delivery_fee: Decimal
    minimum_order: Decimal
    city: str
    address: str
    owner_name: str
    owner_email: str
    phone: str
    approval_status: str
    rejection_reason: str
    is_active: bool
    is_open: bool
    dish_count: int = 0
    document_count: int = 0
    reviewed_at: Optional[datetime] = None
    created_at: datetime


class AdminRestaurantDetailOut(AdminRestaurantOut):
    documents: list[RestaurantDocumentOut] = []
    total_orders: int = 0
    total_revenue: Decimal = Decimal("0.00")


class AdminCategoryCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    slug: Optional[str] = Field(default=None, max_length=120)
    description: str = Field(default="", max_length=255)
    image_url: str = Field(..., min_length=5, max_length=500)
    display_order: int = Field(default=0, ge=0)
    is_active: bool = True


class AdminCategoryUpdate(AdminCategoryCreate):
    pass


class AdminCategoryOut(BaseModel):
    id: int
    name: str
    slug: str
    description: str
    image_url: str
    display_order: int
    is_active: bool
    food_item_count: int = 0
    order_usage_count: int = 0
    created_at: datetime


class AdminOrderDeliveryOut(BaseModel):
    partner_id: Optional[int] = None
    partner_name: str = ""
    partner_phone: str = ""
    status: str = ""
    assigned_at: Optional[datetime] = None


class AdminOrderOut(BaseModel):
    id: int
    order_number: str
    customer_id: int
    customer_name: str
    customer_email: str
    restaurant_id: Optional[int] = None
    restaurant_name: str
    status: str
    subtotal: Decimal
    delivery_fee: Decimal
    total_amount: Decimal
    delivery_address_snapshot: str
    special_instructions: Optional[str] = ""
    created_at: datetime
    updated_at: datetime
    items: list[OrderItemOut] = []
    payment: Optional[PaymentOut] = None
    delivery: Optional[AdminOrderDeliveryOut] = None


class UpdateOrderStatusRequest(BaseModel):
    status: Literal[
        "pending",
        "confirmed",
        "preparing",
        "ready_for_pickup",
        "out_for_delivery",
        "delivered",
        "cancelled",
    ]


class AdminDeliveryAssignmentOut(BaseModel):
    id: int
    order_id: int
    order_number: str
    restaurant_name: str
    status: str
    assigned_at: datetime
    delivered_at: Optional[datetime] = None


class AdminDeliveryPartnerOut(BaseModel):
    id: int
    full_name: str
    email: str
    phone: str
    vehicle_type: str
    vehicle_number: str
    city: str
    approval_status: str
    rejection_reason: str
    is_active: bool
    is_available: bool
    rating: Decimal
    total_deliveries: int
    active_assignments: int = 0
    reviewed_at: Optional[datetime] = None
    created_at: datetime


class AdminDeliveryPartnerDetailOut(AdminDeliveryPartnerOut):
    recent_assignments: list[AdminDeliveryAssignmentOut] = []


class MonthlySalesOut(BaseModel):
    month: str
    label: str
    orders: int
    revenue: Decimal


class RestaurantPerformanceOut(BaseModel):
    restaurant_id: int
    restaurant_name: str
    cuisine_type: str
    approval_status: str
    rating: Decimal
    order_count: int
    revenue: Decimal


class OrderStatusSummaryOut(BaseModel):
    status: str
    count: int
    revenue: Decimal


class AdminReportsOut(BaseModel):
    total_revenue: Decimal
    total_orders: int
    average_order_value: Decimal
    cancelled_orders_count: int
    daily_orders: list[SalesPointOut]
    monthly_orders: list[MonthlySalesOut]
    restaurant_performance: list[RestaurantPerformanceOut]
    order_status_summary: list[OrderStatusSummaryOut]


# ---------- Restaurant Partner Portal Schemas ----------

class RestaurantRegisterRequest(BaseModel):
    owner_name: str = Field(..., min_length=2, max_length=120)
    restaurant_name: str = Field(..., min_length=2, max_length=150)
    email: EmailStr
    phone: str = Field(..., min_length=5, max_length=30)
    password: str = Field(..., min_length=6, max_length=100)
    address: str = Field(..., min_length=4, max_length=255)
    city: str = Field(default="Downtown", min_length=2, max_length=100)
    cuisine_type: str = Field(default="Artisan Kitchen", min_length=2, max_length=100)
    description: str = Field(..., min_length=10, max_length=1000)
    image_url: str = Field(..., min_length=5, max_length=500)
    opening_hours: str = Field(default="10:00 AM - 10:30 PM Daily", max_length=255)
    license_number: Optional[str] = Field(default="", max_length=100)


class RestaurantOwnerSummaryOut(BaseModel):
    id: int
    name: str
    slug: str
    cuisine_type: str
    description: str
    image_url: str
    banner_url: str
    address: str
    city: str
    phone: str
    owner_name: str
    owner_email: str
    opening_hours: str
    delivery_time_min: int
    delivery_time_max: int
    delivery_fee: Decimal
    minimum_order: Decimal
    approval_status: str
    rejection_reason: str
    is_active: bool
    is_open: bool
    rating: Decimal
    review_count: int

    model_config = {"from_attributes": True}


class RestaurantAuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut
    restaurant: RestaurantOwnerSummaryOut


class RestaurantProfileUpdateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=150)
    cuisine_type: str = Field(..., min_length=2, max_length=100)
    description: str = Field(..., min_length=10, max_length=1000)
    address: str = Field(..., min_length=4, max_length=255)
    city: str = Field(..., min_length=2, max_length=100)
    phone: str = Field(..., min_length=5, max_length=30)
    image_url: str = Field(..., min_length=5, max_length=500)
    banner_url: Optional[str] = Field(default=None, max_length=500)
    opening_hours: str = Field(..., min_length=3, max_length=255)
    is_open: bool = True


class ImageUploadRequest(BaseModel):
    filename: str = Field(..., min_length=1, max_length=255)
    data_url: str = Field(..., min_length=20)


class ImageUploadResponse(BaseModel):
    image_url: str


class RestaurantFoodCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=150)
    description: str = Field(..., min_length=5, max_length=1000)
    category_id: int
    price: Decimal = Field(..., gt=0, le=10000)
    image_url: str = Field(..., min_length=5, max_length=500)
    prep_time_min: int = Field(default=15, ge=1, le=180)
    is_vegetarian: bool = False
    is_available: bool = True


class RestaurantFoodUpdateRequest(RestaurantFoodCreateRequest):
    pass


class ToggleFoodAvailabilityRequest(BaseModel):
    is_available: bool


class OrderStatusHistoryOut(BaseModel):
    id: int
    from_status: str
    to_status: str
    changed_by_role: str
    note: str
    created_at: datetime

    model_config = {"from_attributes": True}


class RestaurantOrderOut(BaseModel):
    id: int
    order_number: str
    customer_name: str
    status: str
    subtotal: Decimal
    delivery_fee: Decimal
    total_amount: Decimal
    delivery_address_snapshot: str
    special_instructions: str
    payment_method: str = ""
    payment_status: str = ""
    created_at: datetime
    updated_at: datetime
    items: list[OrderItemOut] = []
    status_history: list[OrderStatusHistoryOut] = []


class RejectOrderRequest(BaseModel):
    reason: str = Field(default="Unable to fulfill at this moment.", min_length=3, max_length=300)


class RestaurantDashboardOut(BaseModel):
    restaurant: RestaurantOwnerSummaryOut
    total_orders: int
    todays_orders: int
    completed_orders: int
    pending_orders: int
    preparing_orders: int
    total_sales: Decimal
    menu_item_count: int
    recent_orders: list[RestaurantOrderOut]


class BestSellingDishOut(BaseModel):
    food_name: str
    food_image_url: str
    quantity_sold: int
    revenue: Decimal


class RestaurantReportsOut(BaseModel):
    total_completed_orders: int
    total_orders: int
    total_revenue: Decimal
    daily_sales: list[SalesPointOut]
    monthly_sales: list[MonthlySalesOut]
    best_selling_dishes: list[BestSellingDishOut]


# ---------- Delivery Partner Portal Schemas ----------

class DeliveryRegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    phone: str = Field(..., min_length=5, max_length=30)
    password: str = Field(..., min_length=6, max_length=100)
    address: str = Field(..., min_length=4, max_length=255)
    city: str = Field(default="Downtown", min_length=2, max_length=100)
    vehicle_type: str = Field(..., min_length=2, max_length=50)
    vehicle_number: str = Field(..., min_length=2, max_length=40)


class DeliveryPartnerProfileOut(BaseModel):
    id: int
    full_name: str
    email: str
    phone: str
    address: str
    city: str
    vehicle_type: str
    vehicle_number: str
    approval_status: str
    rejection_reason: str
    is_active: bool
    is_available: bool
    rating: Decimal
    total_deliveries: int
    created_at: datetime

    model_config = {"from_attributes": True}


class DeliveryAuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut
    partner: DeliveryPartnerProfileOut


class DeliveryAvailabilityRequest(BaseModel):
    is_available: bool


class DeliveryProfileUpdateRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    phone: str = Field(..., min_length=5, max_length=30)
    address: str = Field(..., min_length=4, max_length=255)
    city: str = Field(..., min_length=2, max_length=100)
    vehicle_type: str = Field(..., min_length=2, max_length=50)
    vehicle_number: str = Field(..., min_length=2, max_length=40)


class DeliveryAssignmentCardOut(BaseModel):
    assignment_id: Optional[int] = None
    order_id: int
    order_number: str
    restaurant_name: str
    restaurant_address: str
    restaurant_phone: str
    customer_name: str
    delivery_address: str
    delivery_fee: Decimal
    total_amount: Decimal
    order_status: str
    assignment_status: str
    item_count: int
    items: list[OrderItemOut] = []
    special_instructions: str = ""
    assigned_at: Optional[datetime] = None
    picked_up_at: Optional[datetime] = None
    delivered_at: Optional[datetime] = None
    created_at: datetime
    status_history: list[OrderStatusHistoryOut] = []


class DeliveryDashboardOut(BaseModel):
    partner: DeliveryPartnerProfileOut
    todays_deliveries: int
    completed_deliveries: int
    pending_deliveries: int
    active_deliveries_count: int
    total_earnings: Decimal
    recent_deliveries: list[DeliveryAssignmentCardOut] = []


class DeliveryEarningsPointOut(BaseModel):
    date: str
    label: str
    deliveries: int
    earnings: Decimal


class DeliveryEarningsOut(BaseModel):
    daily_earnings: list[DeliveryEarningsPointOut]
    weekly_earnings: Decimal
    total_earnings: Decimal
    completed_delivery_count: int


