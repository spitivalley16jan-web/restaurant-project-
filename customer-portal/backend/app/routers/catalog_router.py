"""Public customer discovery routes: restaurants, food categories, and food items."""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import FoodCategory, FoodItem, Restaurant
from app.schemas import CategoryOut, FoodItemOut, RestaurantDetailOut, RestaurantSummaryOut

router = APIRouter(prefix="/api", tags=["Catalog & Discovery"])


def serialize_food_item(item: FoodItem) -> FoodItemOut:
    """Attach restaurant and category display names cleanly."""
    return FoodItemOut(
        id=item.id,
        restaurant_id=item.restaurant_id,
        restaurant_name=item.restaurant.name if item.restaurant else "",
        category_id=item.category_id,
        category_name=item.category.name if item.category else "",
        name=item.name,
        description=item.description,
        price=item.price,
        image_url=item.image_url,
        card_aspect=item.card_aspect,
        collection_tag=item.collection_tag,
        is_vegetarian=item.is_vegetarian,
        is_recommended=item.is_recommended,
        is_available=item.is_available,
        prep_time_min=item.prep_time_min,
    )


@router.get("/locations", response_model=list[str])
def list_locations(db: Session = Depends(get_db)):
    """Return available delivery cities from approved active partner restaurants."""
    rows = (
        db.query(Restaurant.city)
        .filter(Restaurant.is_active.is_(True), Restaurant.approval_status == "approved")
        .distinct()
        .order_by(Restaurant.city.asc())
        .all()
    )
    return [row[0] for row in rows]


@router.get("/categories", response_model=list[CategoryOut])
def list_categories(db: Session = Depends(get_db)):
    """Return all active food categories ordered for discovery."""
    return (
        db.query(FoodCategory)
        .filter(FoodCategory.is_active.is_(True))
        .order_by(FoodCategory.display_order.asc(), FoodCategory.id.asc())
        .all()
    )


@router.get("/restaurants", response_model=list[RestaurantSummaryOut])
def list_restaurants(
    search: Optional[str] = Query(default=None),
    city: Optional[str] = Query(default=None),
    cuisine: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    min_rating: Optional[float] = Query(default=None, ge=0, le=5),
    max_delivery_time: Optional[int] = Query(default=None, ge=5),
    popular_only: bool = Query(default=False),
    sort: str = Query(default="rating"),
    db: Session = Depends(get_db),
):
    """Search and filter restaurants by city, cuisine, category, rating, and delivery speed."""
    query = db.query(Restaurant).filter(
        Restaurant.is_active.is_(True), Restaurant.approval_status == "approved"
    )

    if city and city.lower() != "all":
        query = query.filter(Restaurant.city.ilike(f"%{city.strip()}%"))

    if cuisine and cuisine.lower() != "all":
        query = query.filter(Restaurant.cuisine_type.ilike(f"%{cuisine.strip()}%"))

    if min_rating is not None:
        query = query.filter(Restaurant.rating >= min_rating)

    if max_delivery_time is not None:
        query = query.filter(Restaurant.delivery_time_max <= max_delivery_time)

    if popular_only:
        query = query.filter(Restaurant.is_popular.is_(True))

    if category and category.lower() != "all":
        cat_term = category.strip()
        query = query.filter(
            Restaurant.food_items.any(
                FoodItem.category.has(
                    or_(FoodCategory.slug == cat_term, FoodCategory.name.ilike(f"%{cat_term}%"))
                )
            )
        )

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Restaurant.name.ilike(term),
                Restaurant.cuisine_type.ilike(term),
                Restaurant.description.ilike(term),
                Restaurant.food_items.any(
                    or_(FoodItem.name.ilike(term), FoodItem.description.ilike(term))
                ),
            )
        )

    if sort == "delivery_time":
        query = query.order_by(Restaurant.delivery_time_min.asc(), Restaurant.rating.desc())
    elif sort == "delivery_fee":
        query = query.order_by(Restaurant.delivery_fee.asc(), Restaurant.rating.desc())
    else:
        query = query.order_by(Restaurant.rating.desc(), Restaurant.review_count.desc())

    return query.all()


@router.get("/restaurants/{restaurant_id}", response_model=RestaurantDetailOut)
def get_restaurant_detail(restaurant_id: int, db: Session = Depends(get_db)):
    """Return full restaurant metadata and its categorized menu items."""
    restaurant = (
        db.query(Restaurant)
        .options(
            joinedload(Restaurant.food_items).joinedload(FoodItem.category),
            joinedload(Restaurant.food_items).joinedload(FoodItem.restaurant),
        )
        .filter(
            Restaurant.id == restaurant_id,
            Restaurant.is_active.is_(True),
            Restaurant.approval_status == "approved",
        )
        .first()
    )
    if not restaurant:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Restaurant not found.")

    items = [serialize_food_item(item) for item in restaurant.food_items if item.is_available]
    seen_cats = {}
    for item in restaurant.food_items:
        if item.category and item.is_available:
            seen_cats[item.category.id] = item.category

    categories = sorted(seen_cats.values(), key=lambda c: (c.display_order, c.id))
    base = RestaurantSummaryOut.model_validate(restaurant).model_dump()
    return RestaurantDetailOut(
        **base,
        food_items=items,
        categories=[CategoryOut.model_validate(c) for c in categories],
    )


@router.get("/foods", response_model=list[FoodItemOut])
def list_food_items(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    collection: Optional[str] = Query(default=None),
    city: Optional[str] = Query(default=None),
    restaurant_id: Optional[int] = Query(default=None),
    recommended_only: bool = Query(default=False),
    vegetarian_only: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    """Browse and filter food items for the Pinterest-style masonry feed."""
    query = (
        db.query(FoodItem)
        .options(joinedload(FoodItem.restaurant), joinedload(FoodItem.category))
        .filter(
            FoodItem.is_available.is_(True),
            FoodItem.restaurant.has(
                (Restaurant.is_active.is_(True)) & (Restaurant.approval_status == "approved")
            ),
        )
    )

    if restaurant_id is not None:
        query = query.filter(FoodItem.restaurant_id == restaurant_id)

    if city and city.lower() != "all":
        query = query.filter(FoodItem.restaurant.has(Restaurant.city.ilike(f"%{city.strip()}%")))

    if category and category.lower() != "all":
        cat_term = category.strip()
        query = query.filter(
            FoodItem.category.has(
                or_(FoodCategory.slug == cat_term, FoodCategory.name.ilike(f"%{cat_term}%"))
            )
        )

    if collection and collection.strip():
        query = query.filter(FoodItem.collection_tag.ilike(f"%{collection.strip()}%"))

    if recommended_only:
        query = query.filter(FoodItem.is_recommended.is_(True))

    if vegetarian_only:
        query = query.filter(FoodItem.is_vegetarian.is_(True))

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                FoodItem.name.ilike(term),
                FoodItem.description.ilike(term),
                FoodItem.collection_tag.ilike(term),
                FoodItem.restaurant.has(Restaurant.name.ilike(term)),
            )
        )

    items = query.order_by(FoodItem.is_recommended.desc(), FoodItem.id.asc()).all()
    return [serialize_food_item(item) for item in items]


@router.get("/foods/{food_id}", response_model=FoodItemOut)
def get_food_item(food_id: int, db: Session = Depends(get_db)):
    """Return a single food item by ID."""
    item = (
        db.query(FoodItem)
        .options(joinedload(FoodItem.restaurant), joinedload(FoodItem.category))
        .filter(FoodItem.id == food_id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Food item not found.")
    return serialize_food_item(item)
