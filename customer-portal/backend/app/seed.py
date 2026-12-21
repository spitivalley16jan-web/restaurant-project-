"""Idempotent database seed script for shared Customer, Admin, and Restaurant portals."""

from datetime import datetime, timedelta, timezone
from decimal import Decimal

from sqlalchemy.orm import Session

from app.auth import hash_password
from app.models import (
    AdminAuditLog,
    Cart,
    CustomerAddress,
    DeliveryAssignment,
    DeliveryPartner,
    FoodCategory,
    FoodImage,
    FoodItem,
    Order,
    OrderItem,
    OrderStatusHistory,
    Payment,
    Restaurant,
    RestaurantDocument,
    User,
)


def seed_database(db: Session) -> None:
    """Populate initial marketplace data idempotently across all shared tables."""
    if db.query(FoodCategory).count() == 0:
        _seed_initial_catalog_and_customer(db)

    _seed_admin_marketplace_data(db)
    _seed_restaurant_partner_data(db)
    _seed_delivery_partner_data(db)


def _seed_initial_catalog_and_customer(db: Session) -> None:
    categories_data = [
        {
            "name": "Artisan Pizza",
            "slug": "artisan-pizza",
            "description": "Wood-fired sourdough pies & blistered crusts",
            "image_url": "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80",
            "display_order": 1,
        },
        {
            "name": "Ramen & Bowls",
            "slug": "ramen-bowls",
            "description": "Slow-simmered broths, rice bowls & noodles",
            "image_url": "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80",
            "display_order": 2,
        },
        {
            "name": "Gourmet Burgers",
            "slug": "gourmet-burgers",
            "description": "Brioche buns, smashed patties & truffle fries",
            "image_url": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80",
            "display_order": 3,
        },
        {
            "name": "Bakery & Pastry",
            "slug": "bakery-pastry",
            "description": "Flaky croissants, tarts & warm morning bakes",
            "image_url": "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80",
            "display_order": 4,
        },
        {
            "name": "Harvest Salads",
            "slug": "harvest-salads",
            "description": "Vibrant seasonal greens, grains & roasted veggies",
            "image_url": "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80",
            "display_order": 5,
        },
        {
            "name": "Tacos & Street",
            "slug": "tacos-street",
            "description": "Hand-pressed tortillas, smoky salsas & street bites",
            "image_url": "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=800&q=80",
            "display_order": 6,
        },
        {
            "name": "Desserts & Gelato",
            "slug": "desserts-gelato",
            "description": "Tiramisu, small-batch gelato & molten cakes",
            "image_url": "https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=800&q=80",
            "display_order": 7,
        },
        {
            "name": "Coffee & Matcha",
            "slug": "coffee-matcha",
            "description": "Ceremonial matcha, cold brew & spiced lattes",
            "image_url": "https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=800&q=80",
            "display_order": 8,
        },
    ]

    categories: dict[str, FoodCategory] = {}
    for c in categories_data:
        cat = FoodCategory(**c, is_active=True)
        db.add(cat)
        db.flush()
        categories[cat.slug] = cat

    restaurants_data = [
        {
            "name": "Osteria Terracotta",
            "slug": "osteria-terracotta",
            "cuisine_type": "Italian & Wood-Fired Pizza",
            "description": "48-hour fermented sourdough Neapolitan pizzas, handmade pasta, and heirloom tomato sauces baked in a brick oven.",
            "image_url": "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80",
            "banner_url": "https://images.unsplash.com/photo-1579751626657-72bc17010498?auto=format&fit=crop&w=1400&q=80",
            "rating": Decimal("4.90"),
            "review_count": 412,
            "delivery_time_min": 20,
            "delivery_time_max": 30,
            "delivery_fee": Decimal("2.49"),
            "minimum_order": Decimal("12.00"),
            "city": "Downtown",
            "address": "142 Mercer St, Downtown",
            "owner_name": "Marco Bellini",
            "owner_email": "marco@osteriaterracotta.com",
            "phone": "+1 (555) 310-1122",
            "opening_hours": "11:00 AM - 11:00 PM Daily",
            "approval_status": "approved",
            "is_active": True,
            "is_popular": True,
            "is_open": True,
        },
        {
            "name": "Kitsune Broth House",
            "slug": "kitsune-broth-house",
            "cuisine_type": "Japanese Ramen & Donburi",
            "description": "18-hour pork bone and roasted miso broths paired with springy house-pulled noodles, charred chashu, and ajitama eggs.",
            "image_url": "https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=900&q=80",
            "banner_url": "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=1400&q=80",
            "rating": Decimal("4.85"),
            "review_count": 328,
            "delivery_time_min": 25,
            "delivery_time_max": 35,
            "delivery_fee": Decimal("2.99"),
            "minimum_order": Decimal("14.00"),
            "city": "Midtown",
            "address": "88 Sakura Lane, Midtown",
            "owner_name": "Kenji Takahashi",
            "owner_email": "kenji@kitsunebroth.com",
            "phone": "+1 (555) 310-2233",
            "opening_hours": "11:30 AM - 10:30 PM Daily",
            "approval_status": "approved",
            "is_active": True,
            "is_popular": True,
            "is_open": True,
        },
        {
            "name": "Brioche & Ember",
            "slug": "brioche-and-ember",
            "cuisine_type": "Craft Burgers & Fries",
            "description": "Dry-aged smashed patties, caramelized shallots, house pickles, and rosemary duck-fat fries on toasted butter brioche.",
            "image_url": "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80",
            "banner_url": "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=1400&q=80",
            "rating": Decimal("4.75"),
            "review_count": 289,
            "delivery_time_min": 18,
            "delivery_time_max": 28,
            "delivery_fee": Decimal("1.99"),
            "minimum_order": Decimal("10.00"),
            "city": "Downtown",
            "address": "210 Fulton Ave, Downtown",
            "owner_name": "Claire Vance",
            "owner_email": "claire@briocheember.com",
            "phone": "+1 (555) 310-3344",
            "opening_hours": "12:00 PM - 12:00 AM Daily",
            "approval_status": "approved",
            "is_active": True,
            "is_popular": True,
            "is_open": True,
        },
        {
            "name": "Maison Miel Bakery",
            "slug": "maison-miel-bakery",
            "cuisine_type": "French Patisserie & Cafe",
            "description": "Cultured Normandy butter croissants, pistachio cream tarts, single-origin espresso, and whisked Uji matcha.",
            "image_url": "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=900&q=80",
            "banner_url": "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1400&q=80",
            "rating": Decimal("4.92"),
            "review_count": 504,
            "delivery_time_min": 15,
            "delivery_time_max": 25,
            "delivery_fee": Decimal("1.49"),
            "minimum_order": Decimal("8.00"),
            "city": "Westside",
            "address": "315 Willow Terrace, Westside",
            "owner_name": "Camille Laurent",
            "owner_email": "camille@maisonmiel.com",
            "phone": "+1 (555) 310-4455",
            "opening_hours": "7:30 AM - 7:00 PM Daily",
            "approval_status": "approved",
            "is_active": True,
            "is_popular": True,
            "is_open": True,
        },
        {
            "name": "Verde Harvest Kitchen",
            "slug": "verde-harvest-kitchen",
            "cuisine_type": "Seasonal Bowls & Salads",
            "description": "Farm-to-bowl roasted squash, crispy chickpeas, wild grains, and lemon-tahini dressings crafted daily.",
            "image_url": "https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?auto=format&fit=crop&w=900&q=80",
            "banner_url": "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1400&q=80",
            "rating": Decimal("4.78"),
            "review_count": 196,
            "delivery_time_min": 20,
            "delivery_time_max": 30,
            "delivery_fee": Decimal("2.49"),
            "minimum_order": Decimal("11.00"),
            "city": "Westside",
            "address": "45 Botanical Row, Westside",
            "owner_name": "Elena Green",
            "owner_email": "elena@verdeharvest.com",
            "phone": "+1 (555) 310-5566",
            "opening_hours": "10:00 AM - 9:00 PM Daily",
            "approval_status": "approved",
            "is_active": True,
            "is_popular": False,
            "is_open": True,
        },
        {
            "name": "Sol & Comal Taqueria",
            "slug": "sol-and-comal",
            "cuisine_type": "Modern Mexican Street Food",
            "description": "Heirloom blue-corn tortillas pressed to order, slow-braised birria, charred pineapple al pastor, and tres leches.",
            "image_url": "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80",
            "banner_url": "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=1400&q=80",
            "rating": Decimal("4.83"),
            "review_count": 267,
            "delivery_time_min": 22,
            "delivery_time_max": 32,
            "delivery_fee": Decimal("2.29"),
            "minimum_order": Decimal("10.00"),
            "city": "Midtown",
            "address": "74 Sunset Blvd, Midtown",
            "owner_name": "Mateo Cruz",
            "owner_email": "mateo@solcomal.com",
            "phone": "+1 (555) 310-6677",
            "opening_hours": "11:00 AM - 11:00 PM Daily",
            "approval_status": "approved",
            "is_active": True,
            "is_popular": True,
            "is_open": True,
        },
    ]

    restaurants: dict[str, Restaurant] = {}
    for r in restaurants_data:
        rest = Restaurant(**r)
        db.add(rest)
        db.flush()
        restaurants[rest.slug] = rest

    foods_data = [
        ("osteria-terracotta", "artisan-pizza", "Burrata & Hot Honey Margherita", "San Marzano tomato passata, fresh creamy Pugliese burrata, torn basil leaves, and Calabrian chili honey.", Decimal("17.50"), "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=800&q=80", "tall", "Artisan Wood-Fired", True, True, 15),
        ("osteria-terracotta", "artisan-pizza", "Wild Mushroom & Truffle Bianca", "Roasted cremini and oyster mushrooms, whipped ricotta, thyme, aged parmesan, and white truffle oil.", Decimal("19.00"), "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=800&q=80", "portrait", "Artisan Wood-Fired", True, True, 16),
        ("osteria-terracotta", "artisan-pizza", "Crispy Pepperoni & Basil Cup", "Charred Ezzo pepperoni cups, fior di latte mozzarella, crushed garlic marinara, and oregano.", Decimal("18.50"), "https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=800&q=80", "square", "Artisan Wood-Fired", False, False, 14),
        ("osteria-terracotta", "desserts-gelato", "Espresso Mascarpone Tiramisu", "Ladyfingers soaked in single-origin espresso layered with whipped mascarpone cream and Dutch cocoa.", Decimal("9.50"), "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=800&q=80", "portrait", "Sweet Indulgence", True, True, 8),
        ("kitsune-broth-house", "ramen-bowls", "Creamy Spicy Miso Tonkotsu", "Velvety 18-hour pork broth infused with toasted sesame chili oil, braised chashu, sweet corn, and soft yolk egg.", Decimal("16.90"), "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80", "tall", "Cozy Autumn Bowls", False, True, 15),
        ("kitsune-broth-house", "ramen-bowls", "Yuzu Shoyu Truffle Ramen", "Clear umami shiitake-kombu broth, charred bamboo shoots, nori, scallions, and fragrant yuzu zest.", Decimal("15.50"), "https://images.unsplash.com/photo-1557872943-16a5ac26437e?auto=format&fit=crop&w=800&q=80", "portrait", "Cozy Autumn Bowls", True, True, 14),
        ("kitsune-broth-house", "ramen-bowls", "Crispy Karaage Teriyaki Bowl", "Japanese crispy ginger-soy chicken over steamed sushi rice with pickled radish and spicy mayo.", Decimal("14.90"), "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80", "square", "Cozy Autumn Bowls", False, False, 12),
        ("brioche-and-ember", "gourmet-burgers", "Double Truffle Smashburger", "Two crispy-edged beef patties, aged Gruyere, caramelized onions, black garlic aioli, toasted brioche.", Decimal("15.75"), "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80", "portrait", "Late Night Cravings", False, True, 12),
        ("brioche-and-ember", "gourmet-burgers", "Hot Honey Crispy Chicken Sando", "Buttermilk-brined chicken thigh, fennel apple slaw, dill pickles, and chili honey glaze.", Decimal("14.25"), "https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=800&q=80", "tall", "Late Night Cravings", False, True, 13),
        ("brioche-and-ember", "gourmet-burgers", "Rosemary Parmesan Skin-On Fries", "Hand-cut crispy golden fries tossed with fresh rosemary, sea salt, and grated Parmigiano-Reggiano.", Decimal("6.50"), "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=800&q=80", "square", "Late Night Cravings", True, False, 8),
        ("maison-miel-bakery", "bakery-pastry", "Pistachio Rose Cream Croissant", "Flaky 27-layer laminated butter croissant filled with roasted Sicilian pistachio pastry cream.", Decimal("6.95"), "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=800&q=80", "tall", "Morning Bakery", True, True, 5),
        ("maison-miel-bakery", "bakery-pastry", "Caramelized Fig & Almond Tart", "Crisp pate sucree shell baked with almond frangipane, honeyed black mission figs, and thyme.", Decimal("8.25"), "https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=800&q=80", "portrait", "Morning Bakery", True, True, 6),
        ("maison-miel-bakery", "coffee-matcha", "Iced Strawberry Uji Matcha Latte", "Stone-ground ceremonial Kyoto matcha whisked over oat milk and house-made crushed strawberry compote.", Decimal("6.75"), "https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=800&q=80", "tall", "Morning Bakery", True, True, 5),
        ("maison-miel-bakery", "desserts-gelato", "Salted Brown Butter Gelato Pint", "Slow-churned artisan gelato folded with caramelized milk solids and flaky Maldon sea salt.", Decimal("10.50"), "https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=800&q=80", "square", "Sweet Indulgence", True, False, 5),
        ("verde-harvest-kitchen", "harvest-salads", "Charred Peach & Burrata Bowl", "Baby arugula, spiced farro, toasted pecans, grilled peaches, creamy burrata, and balsamic glaze.", Decimal("14.75"), "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80", "portrait", "Fresh & Vibrant", True, True, 10),
        ("verde-harvest-kitchen", "harvest-salads", "Harissa Roasted Sweet Potato Salad", "Crispy za'atar chickpeas, kale, avocado, pomegranate seeds, and lemon-tahini dressing.", Decimal("13.95"), "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80", "tall", "Fresh & Vibrant", True, True, 10),
        ("verde-harvest-kitchen", "coffee-matcha", "Cardamom Cold Brew Tonic", "Bright Ethiopian cold brew steeped with green cardamom, served over sparkling citrus tonic.", Decimal("5.50"), "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=800&q=80", "square", "Fresh & Vibrant", True, False, 4),
        ("sol-and-comal", "tacos-street", "Crispy Quesabirria Tacos (3 pcs)", "Slow-braised spiced beef tucked in griddled Oaxaca cheese tortillas with rich guajillo consomme.", Decimal("15.90"), "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=800&q=80", "portrait", "Street Food Gems", False, True, 14),
        ("sol-and-comal", "tacos-street", "Charred Avocado & Corn Tacos", "Blue corn tortillas topped with smoked sweet corn, crispy avocado, cotija cheese, and lime crema.", Decimal("13.50"), "https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?auto=format&fit=crop&w=800&q=80", "tall", "Street Food Gems", True, True, 11),
        ("sol-and-comal", "desserts-gelato", "Cinnamon Churros & Cajeta Dip", "Warm crisp pastry ribbons rolled in Ceylon cinnamon sugar with velvety goat-milk caramel sauce.", Decimal("8.50"), "https://images.unsplash.com/photo-1624353365286-3f8d62daad51?auto=format&fit=crop&w=800&q=80", "square", "Sweet Indulgence", True, True, 8),
    ]

    for rest_slug, cat_slug, name, desc, price, img, aspect, col_tag, is_veg, is_rec, prep in foods_data:
        db.add(
            FoodItem(
                restaurant_id=restaurants[rest_slug].id,
                category_id=categories[cat_slug].id,
                name=name,
                description=desc,
                price=price,
                image_url=img,
                card_aspect=aspect,
                collection_tag=col_tag,
                is_vegetarian=is_veg,
                is_recommended=is_rec,
                is_available=True,
                prep_time_min=prep,
            )
        )

    demo_user = User(
        full_name="Maya Lin",
        email="maya@savora.com",
        phone="+1 (555) 234-8910",
        password_hash=hash_password("customer123"),
        role="customer",
    )
    db.add(demo_user)
    db.flush()

    db.add(Cart(user_id=demo_user.id))
    db.add(
        CustomerAddress(
            user_id=demo_user.id,
            label="Home",
            recipient_name="Maya Lin",
            phone="+1 (555) 234-8910",
            street_address="742 Evergreen Terrace, Apt 4B",
            city="Downtown",
            postal_code="10012",
            delivery_instructions="Ring buzzer 4B and leave on the porch bench.",
            is_default=True,
        )
    )
    db.add(
        CustomerAddress(
            user_id=demo_user.id,
            label="Design Studio",
            recipient_name="Maya Lin",
            phone="+1 (555) 234-8910",
            street_address="198 Crosby Street, Floor 3",
            city="Midtown",
            postal_code="10013",
            delivery_instructions="Call upon arrival at the lobby.",
            is_default=False,
        )
    )
    db.commit()


def _seed_admin_marketplace_data(db: Session) -> None:
    admin_user = db.query(User).filter(User.email == "admin@savora.com").first()
    if not admin_user:
        admin_user = User(
            full_name="Elena Rostova",
            email="admin@savora.com",
            phone="+1 (555) 900-1000",
            password_hash=hash_password("admin123"),
            role="admin",
            is_active=True,
        )
        db.add(admin_user)
        db.flush()

    extra_customers = [
        ("Liam Chen", "liam@example.com", "+1 (555) 442-1190", "310 Mercer St", "Downtown", "10012"),
        ("Sofia Patel", "sofia@example.com", "+1 (555) 881-2240", "45 Grove St", "Westside", "10014"),
        ("Noah Brooks", "noah@example.com", "+1 (555) 602-7741", "92 Lex Ave", "Midtown", "10016"),
    ]
    for name, email, phone, street, city, postal in extra_customers:
        if not db.query(User).filter(User.email == email).first():
            u = User(
                full_name=name,
                email=email,
                phone=phone,
                password_hash=hash_password("customer123"),
                role="customer",
                is_active=True,
            )
            db.add(u)
            db.flush()
            db.add(Cart(user_id=u.id))
            db.add(
                CustomerAddress(
                    user_id=u.id,
                    label="Home",
                    recipient_name=name,
                    phone=phone,
                    street_address=street,
                    city=city,
                    postal_code=postal,
                    is_default=True,
                )
            )

    for rest in db.query(Restaurant).all():
        if not rest.owner_name:
            rest.owner_name = f"{rest.name.split()[0]} Partner"
        if not rest.owner_email:
            rest.owner_email = f"contact@{rest.slug}.com"
        if not rest.phone:
            rest.phone = "+1 (555) 310-0099"
        if db.query(RestaurantDocument).filter(RestaurantDocument.restaurant_id == rest.id).count() == 0:
            doc_status = "verified" if rest.approval_status == "approved" else "pending"
            db.add(
                RestaurantDocument(
                    restaurant_id=rest.id,
                    document_type="Business Operating License",
                    document_number=f"BL-{1000 + rest.id}",
                    file_url=f"https://docs.savora.local/licenses/bl-{rest.id}.pdf",
                    status=doc_status,
                )
            )
            db.add(
                RestaurantDocument(
                    restaurant_id=rest.id,
                    document_type="Food Hygiene & Safety Certificate",
                    document_number=f"FHS-{2000 + rest.id}",
                    file_url=f"https://docs.savora.local/safety/fhs-{rest.id}.pdf",
                    status=doc_status,
                )
            )

    pending_apps = [
        {
            "name": "Saffron & Clay Bistro",
            "slug": "saffron-and-clay",
            "cuisine_type": "Mediterranean & Mezze",
            "description": "Wood-roasted flatbreads, whipped labneh, pomegranate glazed lamb skewers, and pistachio baklava.",
            "image_url": "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=900&q=80",
            "banner_url": "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1400&q=80",
            "rating": Decimal("4.70"),
            "review_count": 0,
            "delivery_time_min": 25,
            "delivery_time_max": 35,
            "delivery_fee": Decimal("2.49"),
            "minimum_order": Decimal("15.00"),
            "city": "Downtown",
            "address": "512 Hudson St, Downtown",
            "owner_name": "Nadia Mansour",
            "owner_email": "nadia@saffronclay.com",
            "phone": "+1 (555) 701-4520",
            "opening_hours": "11:00 AM - 10:00 PM Daily",
            "approval_status": "pending",
            "is_active": False,
            "is_popular": False,
            "is_open": True,
        },
        {
            "name": "Mochi Studio Cafe",
            "slug": "mochi-studio-cafe",
            "cuisine_type": "Artisan Desserts & Tea",
            "description": "Hand-pounded ceremonial matcha daifuku, hojicha Basque cheesecake, and yuzu sparkling teas.",
            "image_url": "https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=900&q=80",
            "banner_url": "https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=1400&q=80",
            "rating": Decimal("4.80"),
            "review_count": 0,
            "delivery_time_min": 15,
            "delivery_time_max": 25,
            "delivery_fee": Decimal("1.99"),
            "minimum_order": Decimal("10.00"),
            "city": "Westside",
            "address": "89 Blossom Ave, Westside",
            "owner_name": "Hana Sato",
            "owner_email": "hana@mochistudio.com",
            "phone": "+1 (555) 702-8891",
            "opening_hours": "9:00 AM - 9:00 PM Daily",
            "approval_status": "pending",
            "is_active": False,
            "is_popular": False,
            "is_open": True,
        },
    ]
    for app_data in pending_apps:
        if not db.query(Restaurant).filter(Restaurant.slug == app_data["slug"]).first():
            new_rest = Restaurant(**app_data)
            db.add(new_rest)
            db.flush()
            db.add(
                RestaurantDocument(
                    restaurant_id=new_rest.id,
                    document_type="Business Operating License",
                    document_number=f"BL-PEND-{new_rest.id}",
                    file_url=f"https://docs.savora.local/pending/bl-{new_rest.id}.pdf",
                    status="pending",
                )
            )
            db.add(
                RestaurantDocument(
                    restaurant_id=new_rest.id,
                    document_type="Food Hygiene & Safety Certificate",
                    document_number=f"FHS-PEND-{new_rest.id}",
                    file_url=f"https://docs.savora.local/pending/fhs-{new_rest.id}.pdf",
                    status="pending",
                )
            )

    if db.query(DeliveryPartner).count() == 0:
        partners_seed = [
            ("Lucas Morales", "lucas.rider@savora.com", "+1 (555) 811-1001", "E-Bike", "EV-2041", "Downtown", "approved", True, True, Decimal("4.92"), 184),
            ("Priya Nair", "priya.rider@savora.com", "+1 (555) 811-1002", "Scooter", "SC-8820", "Midtown", "approved", True, True, Decimal("4.88"), 142),
            ("Devon Carter", "devon.rider@savora.com", "+1 (555) 811-1003", "Car", "CR-4419", "Westside", "approved", True, False, Decimal("4.79"), 96),
            ("Zoe Kim", "zoe.rider@savora.com", "+1 (555) 811-1004", "E-Bike", "EV-3309", "Downtown", "pending", False, True, Decimal("4.80"), 0),
            ("Omar Hassan", "omar.rider@savora.com", "+1 (555) 811-1005", "Scooter", "SC-9104", "Midtown", "pending", False, True, Decimal("4.80"), 0),
        ]
        for full_name, email, phone, vtype, vnum, city, appr, active, avail, rating, delivs in partners_seed:
            db.add(
                DeliveryPartner(
                    full_name=full_name,
                    email=email,
                    phone=phone,
                    vehicle_type=vtype,
                    vehicle_number=vnum,
                    city=city,
                    approval_status=appr,
                    is_active=active,
                    is_available=avail,
                    rating=rating,
                    total_deliveries=delivs,
                    reviewed_at=datetime.now(timezone.utc) if appr == "approved" else None,
                )
            )
        db.flush()

    if db.query(Order).count() < 5:
        now = datetime.now(timezone.utc)
        customers = db.query(User).filter(User.role == "customer").all()
        approved_rests = (
            db.query(Restaurant)
            .filter(Restaurant.approval_status == "approved")
            .order_by(Restaurant.id.asc())
            .all()
        )
        approved_partners = (
            db.query(DeliveryPartner).filter(DeliveryPartner.approval_status == "approved").all()
        )

        if customers and approved_rests:
            sample_specs = [
                (0, 0, "delivered", "demo_online", "paid", 5),
                (1 % len(customers), 1 % len(approved_rests), "delivered", "cash_on_delivery", "paid", 4),
                (2 % len(customers), 2 % len(approved_rests), "delivered", "demo_online", "paid", 3),
                (0, 3 % len(approved_rests), "out_for_delivery", "demo_online", "paid", 1),
                (1 % len(customers), 4 % len(approved_rests), "preparing", "cash_on_delivery", "pending", 0),
                (2 % len(customers), 5 % len(approved_rests), "confirmed", "demo_online", "paid", 0),
                (0, 1 % len(approved_rests), "cancelled", "demo_online", "refunded", 2),
            ]
            for idx, (c_idx, r_idx, o_status, p_method, p_status, days_ago) in enumerate(sample_specs, start=1):
                cust = customers[c_idx]
                rest = approved_rests[r_idx]
                foods = db.query(FoodItem).filter(FoodItem.restaurant_id == rest.id).limit(2).all()
                if not foods:
                    continue
                order_num = f"SAV-SEED-{(now - timedelta(days=days_ago)).strftime('%Y%m%d')}-{idx:03d}"
                if db.query(Order).filter(Order.order_number == order_num).first():
                    continue

                subtotal = Decimal("0.00")
                items_list = []
                for f in foods:
                    qty = 1 if idx % 2 == 0 else 2
                    lt = (Decimal(str(f.price)) * qty).quantize(Decimal("0.01"))
                    subtotal += lt
                    items_list.append((f, qty, lt))

                delivery_fee = Decimal(str(rest.delivery_fee)).quantize(Decimal("0.01"))
                total_amount = (subtotal + delivery_fee).quantize(Decimal("0.01"))
                created_ts = now - timedelta(days=days_ago, hours=idx)

                order = Order(
                    order_number=order_num,
                    user_id=cust.id,
                    restaurant_id=rest.id,
                    restaurant_name=rest.name,
                    status=o_status,
                    subtotal=subtotal,
                    delivery_fee=delivery_fee,
                    total_amount=total_amount,
                    delivery_address_snapshot=f"Home — {cust.full_name} ({cust.phone}), {rest.city}",
                    special_instructions="Please ring doorbell on arrival.",
                    created_at=created_ts,
                    updated_at=created_ts,
                )
                db.add(order)
                db.flush()

                for f, qty, lt in items_list:
                    db.add(
                        OrderItem(
                            order_id=order.id,
                            food_item_id=f.id,
                            food_name=f.name,
                            food_image_url=f.image_url,
                            unit_price=Decimal(str(f.price)),
                            quantity=qty,
                            line_total=lt,
                        )
                    )

                db.add(
                    Payment(
                        order_id=order.id,
                        method=p_method,
                        status=p_status,
                        amount=total_amount,
                        transaction_reference=f"SEED-TX-{order.id:04d}",
                        paid_at=created_ts if p_status in ("paid", "refunded") else None,
                        created_at=created_ts,
                    )
                )

                if approved_partners and o_status in ("delivered", "out_for_delivery"):
                    partner = approved_partners[idx % len(approved_partners)]
                    db.add(
                        DeliveryAssignment(
                            order_id=order.id,
                            delivery_partner_id=partner.id,
                            status="delivered" if o_status == "delivered" else "in_transit",
                            assigned_at=created_ts,
                            delivered_at=created_ts + timedelta(minutes=28)
                            if o_status == "delivered"
                            else None,
                        )
                    )

    if db.query(AdminAuditLog).count() == 0:
        db.add(
            AdminAuditLog(
                admin_user_id=admin_user.id,
                admin_email=admin_user.email,
                action="MARKETPLACE_INITIALIZED",
                target_type="system",
                target_id=None,
                details="Initialized Savora marketplace admin controls and seed dataset.",
            )
        )

    db.commit()


def _seed_restaurant_partner_data(db: Session) -> None:
    """Link restaurant partner owner accounts, food_images, order_status_history, and incoming orders."""
    owner_links = [
        ("osteria-terracotta", "Marco Bellini", "marco@osteriaterracotta.com", "+1 (555) 310-1122"),
        ("kitsune-broth-house", "Kenji Takahashi", "kenji@kitsunebroth.com", "+1 (555) 310-2233"),
        ("saffron-and-clay", "Nadia Mansour", "nadia@saffronclay.com", "+1 (555) 701-4520"),
    ]
    for slug, owner_name, owner_email, phone in owner_links:
        rest = db.query(Restaurant).filter(Restaurant.slug == slug).first()
        if not rest:
            continue
        owner_user = db.query(User).filter(User.email == owner_email).first()
        if not owner_user:
            owner_user = User(
                full_name=owner_name,
                email=owner_email,
                phone=phone,
                password_hash=hash_password("restaurant123"),
                role="restaurant_owner",
                is_active=True,
            )
            db.add(owner_user)
            db.flush()
        if rest.owner_user_id is None:
            rest.owner_user_id = owner_user.id
        if not rest.opening_hours:
            rest.opening_hours = "10:00 AM - 10:30 PM Daily"

    # Populate food_images for any food item missing a primary image record
    for item in db.query(FoodItem).all():
        if db.query(FoodImage).filter(FoodImage.food_item_id == item.id).count() == 0:
            db.add(
                FoodImage(
                    food_item_id=item.id,
                    image_url=item.image_url,
                    is_primary=True,
                )
            )

    # Ensure Osteria Terracotta has fresh incoming pending & confirmed orders for partner workflow
    osteria = db.query(Restaurant).filter(Restaurant.slug == "osteria-terracotta").first()
    customer = db.query(User).filter(User.email == "maya@savora.com").first()
    if osteria and customer:
        osteria_foods = db.query(FoodItem).filter(FoodItem.restaurant_id == osteria.id).limit(2).all()
        now = datetime.now(timezone.utc)
        partner_orders = [
            ("SAV-REST-INCOMING-001", "pending", "demo_online", "paid", 0),
            ("SAV-REST-CONFIRMED-002", "confirmed", "cash_on_delivery", "pending", 0),
        ]
        for ord_num, st, p_method, p_status, mins_offset in partner_orders:
            if osteria_foods and not db.query(Order).filter(Order.order_number == ord_num).first():
                subtotal = sum((Decimal(str(f.price)) for f in osteria_foods), Decimal("0.00"))
                dfee = Decimal(str(osteria.delivery_fee))
                tot = (subtotal + dfee).quantize(Decimal("0.01"))
                ts = now - timedelta(minutes=10 + mins_offset)
                ord_obj = Order(
                    order_number=ord_num,
                    user_id=customer.id,
                    restaurant_id=osteria.id,
                    restaurant_name=osteria.name,
                    status=st,
                    subtotal=subtotal.quantize(Decimal("0.01")),
                    delivery_fee=dfee.quantize(Decimal("0.01")),
                    total_amount=tot,
                    delivery_address_snapshot=f"Home — {customer.full_name} ({customer.phone}), Downtown",
                    special_instructions="Extra Calabrian chili honey on the side please!",
                    created_at=ts,
                    updated_at=ts,
                )
                db.add(ord_obj)
                db.flush()
                for f in osteria_foods:
                    db.add(
                        OrderItem(
                            order_id=ord_obj.id,
                            food_item_id=f.id,
                            food_name=f.name,
                            food_image_url=f.image_url,
                            unit_price=Decimal(str(f.price)),
                            quantity=1,
                            line_total=Decimal(str(f.price)),
                        )
                    )
                db.add(
                    Payment(
                        order_id=ord_obj.id,
                        method=p_method,
                        status=p_status,
                        amount=tot,
                        transaction_reference=f"REST-SEED-{ord_obj.id:04d}",
                        paid_at=ts if p_status == "paid" else None,
                        created_at=ts,
                    )
                )

    # Backfill order_status_history for any order missing history rows
    for o in db.query(Order).all():
        if db.query(OrderStatusHistory).filter(OrderStatusHistory.order_id == o.id).count() == 0:
            db.add(
                OrderStatusHistory(
                    order_id=o.id,
                    from_status="",
                    to_status=o.status,
                    changed_by_user_id=o.user_id,
                    changed_by_role="system",
                    note=f"Initial seeded status '{o.status}'",
                    created_at=o.created_at,
                )
            )

    db.commit()


def _seed_delivery_partner_data(db: Session) -> None:
    """Link delivery partner accounts, backfill addresses, and seed ready_for_pickup orders."""
    address_map = {
        "Downtown": "120 Spring St, Downtown",
        "Midtown": "410 Park Ave S, Midtown",
        "Westside": "78 Grove St, Westside",
    }
    for partner in db.query(DeliveryPartner).all():
        if not partner.address:
            partner.address = address_map.get(partner.city, f"100 Main St, {partner.city}")
        if partner.user_id is None:
            u = db.query(User).filter(User.email == partner.email).first()
            if not u:
                u = User(
                    full_name=partner.full_name,
                    email=partner.email,
                    phone=partner.phone,
                    password_hash=hash_password("delivery123"),
                    role="delivery_partner",
                    is_active=True,
                )
                db.add(u)
                db.flush()
            partner.user_id = u.id

    # Seed two unclaimed ready_for_pickup orders so partners can test accepting assignments
    customer = db.query(User).filter(User.email == "maya@savora.com").first()
    approved_rests = (
        db.query(Restaurant)
        .filter(Restaurant.approval_status == "approved")
        .order_by(Restaurant.id.asc())
        .all()
    )
    if customer and approved_rests:
        now = datetime.now(timezone.utc)
        ready_specs = [
            ("SAV-DELIV-READY-001", 0),
            ("SAV-DELIV-READY-002", 2 % len(approved_rests)),
        ]
        for ord_num, r_idx in ready_specs:
            if db.query(Order).filter(Order.order_number == ord_num).first():
                continue
            rest = approved_rests[r_idx]
            foods = db.query(FoodItem).filter(FoodItem.restaurant_id == rest.id).limit(2).all()
            if not foods:
                continue
            subtotal = sum((Decimal(str(f.price)) for f in foods), Decimal("0.00"))
            dfee = Decimal(str(rest.delivery_fee))
            tot = (subtotal + dfee).quantize(Decimal("0.01"))
            ts = now - timedelta(minutes=8)

            ord_obj = Order(
                order_number=ord_num,
                user_id=customer.id,
                restaurant_id=rest.id,
                restaurant_name=rest.name,
                status="ready_for_pickup",
                subtotal=subtotal.quantize(Decimal("0.01")),
                delivery_fee=dfee.quantize(Decimal("0.01")),
                total_amount=tot,
                delivery_address_snapshot=f"Home — {customer.full_name} ({customer.phone}), 742 Evergreen Terrace, Downtown 10012",
                special_instructions="Call on arrival at lobby gate.",
                created_at=ts,
                updated_at=ts,
            )
            db.add(ord_obj)
            db.flush()
            for f in foods:
                db.add(
                    OrderItem(
                        order_id=ord_obj.id,
                        food_item_id=f.id,
                        food_name=f.name,
                        food_image_url=f.image_url,
                        unit_price=Decimal(str(f.price)),
                        quantity=1,
                        line_total=Decimal(str(f.price)),
                    )
                )
            db.add(
                Payment(
                    order_id=ord_obj.id,
                    method="demo_online",
                    status="paid",
                    amount=tot,
                    transaction_reference=f"DELIV-SEED-{ord_obj.id:04d}",
                    paid_at=ts,
                    created_at=ts,
                )
            )
            db.add(
                OrderStatusHistory(
                    order_id=ord_obj.id,
                    from_status="preparing",
                    to_status="ready_for_pickup",
                    changed_by_role="restaurant_owner",
                    note=f"Marked ready for pickup at {rest.name}",
                    created_at=ts,
                )
            )

    db.commit()
