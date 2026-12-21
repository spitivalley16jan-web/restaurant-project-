"""Customer profile, password, and delivery address management routes."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import get_current_user, hash_password, verify_password
from app.database import get_db
from app.models import CustomerAddress, User
from app.schemas import (
    AddressCreate,
    AddressOut,
    AddressUpdate,
    ChangePasswordRequest,
    MessageResponse,
    UpdateProfileRequest,
    UserOut,
)

router = APIRouter(prefix="/api", tags=["Profile & Addresses"])


@router.get("/users/me", response_model=UserOut)
def get_profile(current_user: User = Depends(get_current_user)):
    """Return the signed-in customer's profile."""
    return current_user


@router.put("/users/me", response_model=UserOut)
def update_profile(
    payload: UpdateProfileRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update the signed-in customer's name and phone number."""
    current_user.full_name = payload.full_name.strip()
    current_user.phone = payload.phone.strip()
    db.commit()
    db.refresh(current_user)
    return current_user


@router.put("/users/me/password", response_model=MessageResponse)
def change_password(
    payload: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Change the signed-in customer's password after verifying the current one."""
    if not verify_password(payload.current_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )

    if payload.current_password == payload.new_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from your current password.",
        )

    current_user.password_hash = hash_password(payload.new_password)
    db.commit()
    return MessageResponse(message="Password updated successfully.")


@router.get("/addresses", response_model=list[AddressOut])
def list_addresses(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all saved delivery addresses for the current customer."""
    return (
        db.query(CustomerAddress)
        .filter(CustomerAddress.user_id == current_user.id)
        .order_by(CustomerAddress.is_default.desc(), CustomerAddress.created_at.desc())
        .all()
    )


@router.post("/addresses", response_model=AddressOut, status_code=status.HTTP_201_CREATED)
def create_address(
    payload: AddressCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Add a new delivery address for the current customer."""
    existing_count = (
        db.query(CustomerAddress).filter(CustomerAddress.user_id == current_user.id).count()
    )
    make_default = payload.is_default or existing_count == 0

    if make_default:
        db.query(CustomerAddress).filter(CustomerAddress.user_id == current_user.id).update(
            {"is_default": False}
        )

    address = CustomerAddress(
        user_id=current_user.id,
        label=payload.label.strip(),
        recipient_name=payload.recipient_name.strip(),
        phone=payload.phone.strip(),
        street_address=payload.street_address.strip(),
        city=payload.city.strip(),
        postal_code=payload.postal_code.strip(),
        delivery_instructions=(payload.delivery_instructions or "").strip(),
        is_default=make_default,
    )
    db.add(address)
    db.commit()
    db.refresh(address)
    return address


@router.put("/addresses/{address_id}", response_model=AddressOut)
def update_address(
    address_id: int,
    payload: AddressUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update an existing delivery address owned by the current customer."""
    address = (
        db.query(CustomerAddress)
        .filter(CustomerAddress.id == address_id, CustomerAddress.user_id == current_user.id)
        .first()
    )
    if not address:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Address not found.")

    if payload.is_default:
        db.query(CustomerAddress).filter(CustomerAddress.user_id == current_user.id).update(
            {"is_default": False}
        )

    address.label = payload.label.strip()
    address.recipient_name = payload.recipient_name.strip()
    address.phone = payload.phone.strip()
    address.street_address = payload.street_address.strip()
    address.city = payload.city.strip()
    address.postal_code = payload.postal_code.strip()
    address.delivery_instructions = (payload.delivery_instructions or "").strip()
    address.is_default = payload.is_default
    db.commit()
    db.refresh(address)
    return address


@router.delete("/addresses/{address_id}", response_model=MessageResponse)
def delete_address(
    address_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a delivery address owned by the current customer."""
    address = (
        db.query(CustomerAddress)
        .filter(CustomerAddress.id == address_id, CustomerAddress.user_id == current_user.id)
        .first()
    )
    if not address:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Address not found.")

    was_default = address.is_default
    db.delete(address)
    db.flush()

    if was_default:
        next_addr = (
            db.query(CustomerAddress)
            .filter(CustomerAddress.user_id == current_user.id)
            .order_by(CustomerAddress.created_at.desc())
            .first()
        )
        if next_addr:
            next_addr.is_default = True

    db.commit()
    return MessageResponse(message="Address removed.")
