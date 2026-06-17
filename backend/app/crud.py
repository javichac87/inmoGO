from passlib.context import CryptContext
from sqlalchemy import func
from sqlalchemy.orm import Session, aliased

from . import models, schemas
from .seed import resolve_coordinates

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(password: str, hashed: str) -> bool:
    return pwd_context.verify(password, hashed)


def create_user(db: Session, data: schemas.UserCreate):
    user = models.User(
        name=data.name,
        email=data.email,
        hashed_password=hash_password(data.password),
        role=data.role,
        avatar_url=None,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def get_user_by_email(db: Session, email: str):
    return db.query(models.User).filter(models.User.email == email).first()


def get_user_by_id(db: Session, user_id: int):
    return db.query(models.User).filter(models.User.id == user_id).first()


def update_user(db: Session, user: models.User, data: schemas.UserUpdate):
    updates = data.model_dump(exclude_unset=True)

    if "email" in updates:
        existing = (
            db.query(models.User)
            .filter(models.User.email == updates["email"], models.User.id != user.id)
            .first()
        )
        if existing:
            raise ValueError("Email already registered")

    for field, value in updates.items():
        setattr(user, field, value)

    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def change_user_password(db: Session, user: models.User, current_password: str, new_password: str):
    if not verify_password(current_password, user.hashed_password):
        raise ValueError("Current password is incorrect")

    user.hashed_password = hash_password(new_password)
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def create_property(db: Session, data: schemas.PropertyCreate):
    payload = data.model_dump()
    if payload.get("latitude") is None or payload.get("longitude") is None:
        coordinates = resolve_coordinates(payload.get("location", ""))
        if coordinates:
            payload["latitude"], payload["longitude"] = coordinates
    prop = models.Property(**payload)
    db.add(prop)
    db.commit()
    db.refresh(prop)
    return prop


def update_property(db: Session, prop: models.Property, data: schemas.PropertyUpdate):
    updates = data.model_dump(exclude_unset=True)
    if "location" in updates and "latitude" not in updates and "longitude" not in updates:
        coordinates = resolve_coordinates(updates.get("location", ""))
        if coordinates:
            updates["latitude"], updates["longitude"] = coordinates
        else:
            # Preserve the existing coordinates when the new address cannot be geocoded.
            # This avoids removing a property from the nearby map just because one edit
            # or geocoder attempt failed.
            updates["latitude"] = prop.latitude
            updates["longitude"] = prop.longitude
    for field, value in updates.items():
        setattr(prop, field, value)
    db.add(prop)
    db.commit()
    db.refresh(prop)
    return prop


def delete_property(db: Session, prop: models.Property):
    db.delete(prop)
    db.commit()


def list_properties(db: Session):
    properties = db.query(models.Property).order_by(models.Property.id.desc()).all()
    results = []

    for prop in properties:
        first_image = (
            db.query(models.PropertyImage.url)
            .filter(models.PropertyImage.property_id == prop.id)
            .order_by(models.PropertyImage.id.asc())
            .limit(1)
            .scalar()
        )
        results.append(
            {
                "id": prop.id,
                "title": prop.title,
                "location": prop.location,
                "price": prop.price,
                "type": prop.type,
                "rooms": prop.rooms,
                "bathrooms": prop.bathrooms,
                "area": prop.area,
                "description": prop.description,
                "latitude": prop.latitude,
                "longitude": prop.longitude,
                "owner_id": prop.owner_id,
                "image": first_image,
            }
        )

    return results


def get_property(db: Session, property_id: int):
    return db.query(models.Property).filter(models.Property.id == property_id).first()


def create_property_image(db: Session, data: schemas.PropertyImageCreate):
    image = models.PropertyImage(**data.model_dump())
    db.add(image)
    db.commit()
    db.refresh(image)
    return image


def create_message(db: Session, data: schemas.MessageCreate):
    message = models.Message(**data.model_dump())
    db.add(message)
    db.commit()
    db.refresh(message)

    if message.recipient_id != message.sender_id:
        sender = get_user_by_id(db, message.sender_id)
        recipient = get_user_by_id(db, message.recipient_id)
        prop = get_property(db, message.property_id) if message.property_id else None

        sender_name = sender.name if sender else "Un usuario"
        property_title = prop.title if prop else "una propiedad"

        create_notification(
            db,
            recipient_id=message.recipient_id,
            actor_id=message.sender_id,
            property_id=message.property_id,
            type="message",
            title="Nuevo mensaje",
            body=f"{sender_name} te envió un mensaje sobre {property_title}.",
        )

    return message


def delete_message_thread(db: Session, user_id: int, other_user_id: int, property_id: int | None = None):
    query = db.query(models.Message).filter(
        (
            (models.Message.sender_id == user_id) & (models.Message.recipient_id == other_user_id)
        )
        | (
            (models.Message.sender_id == other_user_id) & (models.Message.recipient_id == user_id)
        )
    )

    if property_id is None:
        query = query.filter(models.Message.property_id.is_(None))
    else:
        query = query.filter(models.Message.property_id == property_id)

    messages = query.all()
    if not messages:
        return 0

    deleted_count = len(messages)
    for message in messages:
        db.delete(message)
    db.commit()
    return deleted_count


def list_messages(db: Session):
    return db.query(models.Message).all()


def list_messages_for_user(db: Session, user_id: int):
    sender = aliased(models.User)
    recipient = aliased(models.User)

    rows = (
        db.query(models.Message, sender, recipient, models.Property)
        .join(sender, models.Message.sender_id == sender.id)
        .join(recipient, models.Message.recipient_id == recipient.id)
        .outerjoin(models.Property, models.Message.property_id == models.Property.id)
        .filter((models.Message.sender_id == user_id) | (models.Message.recipient_id == user_id))
        .order_by(models.Message.id.asc())
        .all()
    )

    results = []
    for message, sender, recipient, property_ in rows:
        results.append(
            {
                "id": message.id,
                "body": message.body,
                "sender_id": sender.id,
                "sender_name": sender.name,
                "recipient_id": recipient.id,
                "recipient_name": recipient.name,
                "property_id": message.property_id,
                "property_title": getattr(property_, "title", None),
                "property_location": getattr(property_, "location", None),
            }
        )
    return results


def list_messages_for_property(db: Session, property_id: int):
    sender = aliased(models.User)
    recipient = aliased(models.User)

    rows = (
        db.query(models.Message, sender, recipient, models.Property)
        .join(sender, models.Message.sender_id == sender.id)
        .join(recipient, models.Message.recipient_id == recipient.id)
        .outerjoin(models.Property, models.Message.property_id == models.Property.id)
        .filter(models.Message.property_id == property_id)
        .order_by(models.Message.id.asc())
        .all()
    )

    results = []
    for message, sender, recipient, property_ in rows:
        results.append(
            {
                "id": message.id,
                "body": message.body,
                "sender_id": sender.id,
                "sender_name": sender.name,
                "recipient_id": recipient.id,
                "recipient_name": recipient.name,
                "property_id": message.property_id,
                "property_title": getattr(property_, "title", None),
                "property_location": getattr(property_, "location", None),
            }
        )
    return results


def get_owner_property_message_counts(db: Session, owner_id: int):
    rows = (
        db.query(
            models.Message.property_id,
            func.count(models.Message.id).label("message_count"),
        )
        .join(models.Property, models.Property.id == models.Message.property_id)
        .filter(models.Property.owner_id == owner_id)
        .group_by(models.Message.property_id)
        .all()
    )

    return [
        {
            "property_id": row.property_id,
            "message_count": row.message_count,
        }
        for row in rows
        if row.property_id is not None
    ]


def record_property_view(db: Session, property_id: int, viewer_id: int):
    existing = (
        db.query(models.PropertyView)
        .filter(
            models.PropertyView.property_id == property_id,
            models.PropertyView.viewer_id == viewer_id,
        )
        .first()
    )
    if existing:
        return existing

    view = models.PropertyView(property_id=property_id, viewer_id=viewer_id)
    db.add(view)
    db.commit()
    db.refresh(view)

    prop = get_property(db, property_id)
    if prop and prop.owner_id and prop.owner_id != viewer_id:
        create_notification(
            db,
            recipient_id=prop.owner_id,
            actor_id=viewer_id,
            property_id=property_id,
            type="view",
            title="Nueva vista",
            body=f"Un usuario vio tu propiedad {prop.title}.",
        )

    return view


def create_visit_request(db: Session, property_id: int, tenant_id: int):
    existing = (
        db.query(models.PropertyVisitRequest)
        .filter(
            models.PropertyVisitRequest.property_id == property_id,
            models.PropertyVisitRequest.tenant_id == tenant_id,
        )
        .first()
    )
    if existing:
        return existing

    visit_request = models.PropertyVisitRequest(
        property_id=property_id,
        tenant_id=tenant_id,
        status="pending",
    )
    db.add(visit_request)
    db.commit()
    db.refresh(visit_request)

    prop = get_property(db, property_id)
    if prop and prop.owner_id and prop.owner_id != tenant_id:
        create_notification(
            db,
            recipient_id=prop.owner_id,
            actor_id=tenant_id,
            property_id=property_id,
            type="visit_request",
            title="Nueva solicitud de visita",
            body=f"Un usuario pidió coordinar una visita para {prop.title}.",
        )

    return visit_request


def update_visit_request_status(db: Session, request_id: int, status: str):
    request = db.query(models.PropertyVisitRequest).filter(models.PropertyVisitRequest.id == request_id).first()
    if not request:
        return None

    request.status = status
    db.add(request)
    db.commit()
    db.refresh(request)

    prop = get_property(db, request.property_id)
    if prop and prop.owner_id:
        create_notification(
            db,
            recipient_id=request.tenant_id,
            actor_id=prop.owner_id,
            property_id=request.property_id,
            type="visit_status",
            title="Actualización de visita",
            body=(
                f"Tu solicitud para {prop.title} fue "
                f"{'aceptada' if status == 'accepted' else 'rechazada'}."
                if status in {"accepted", "rejected"}
                else f"Tu solicitud para {prop.title} fue actualizada."
            ),
        )

    return request


def create_notification(
    db: Session,
    recipient_id: int,
    actor_id: int | None,
    property_id: int | None,
    type: str,
    title: str,
    body: str,
):
    notification = models.Notification(
        recipient_id=recipient_id,
        actor_id=actor_id,
        property_id=property_id,
        type=type,
        title=title,
        body=body,
        is_read=0,
    )
    db.add(notification)
    db.commit()
    db.refresh(notification)
    return notification


def list_notifications_for_user(db: Session, user_id: int):
    rows = (
        db.query(models.Notification)
        .filter(models.Notification.recipient_id == user_id)
        .order_by(models.Notification.id.desc())
        .all()
    )

    return [
        {
            "id": row.id,
            "recipient_id": row.recipient_id,
            "actor_id": row.actor_id,
            "property_id": row.property_id,
            "type": row.type,
            "title": row.title,
            "body": row.body,
            "is_read": row.is_read,
        }
        for row in rows
    ]


def count_notifications_for_user(db: Session, user_id: int):
    total_count = db.query(func.count(models.Notification.id)).filter(models.Notification.recipient_id == user_id).scalar() or 0
    unread_count = (
        db.query(func.count(models.Notification.id))
        .filter(
            models.Notification.recipient_id == user_id,
            models.Notification.is_read == 0,
        )
        .scalar()
        or 0
    )

    return {
        "unread_count": unread_count,
        "total_count": total_count,
    }


def get_property_stats(db: Session, property_id: int):
    views_count = (
        db.query(func.count(models.PropertyView.id))
        .filter(models.PropertyView.property_id == property_id)
        .scalar()
    )
    requests_count = (
        db.query(func.count(models.PropertyVisitRequest.id))
        .filter(models.PropertyVisitRequest.property_id == property_id)
        .scalar()
    )
    accepted_count = (
        db.query(func.count(models.PropertyVisitRequest.id))
        .filter(
            models.PropertyVisitRequest.property_id == property_id,
            models.PropertyVisitRequest.status == "accepted",
        )
        .scalar()
    )

    return {
        "property_id": property_id,
        "views_count": views_count or 0,
        "requests_count": requests_count or 0,
        "accepted_count": accepted_count or 0,
    }


def list_property_stats_for_owner(db: Session, owner_id: int):
    properties = db.query(models.Property).filter(models.Property.owner_id == owner_id).all()
    return [get_property_stats(db, prop.id) for prop in properties]


def list_visit_requests_for_user(db: Session, user_id: int):
    rows = (
        db.query(models.PropertyVisitRequest, models.Property)
        .join(models.Property, models.Property.id == models.PropertyVisitRequest.property_id)
        .filter(models.PropertyVisitRequest.tenant_id == user_id)
        .order_by(models.PropertyVisitRequest.id.desc())
        .all()
    )
    return [
        {
            "id": request.id,
            "property_id": request.property_id,
            "property_title": property_.title,
            "property_location": property_.location,
            "tenant_id": request.tenant_id,
            "status": request.status,
        }
        for request, property_ in rows
    ]


def list_visit_requests_for_owner(db: Session, owner_id: int):
    tenant = aliased(models.User)
    rows = (
        db.query(models.PropertyVisitRequest, models.Property, tenant)
        .join(models.Property, models.Property.id == models.PropertyVisitRequest.property_id)
        .join(tenant, tenant.id == models.PropertyVisitRequest.tenant_id)
        .filter(models.Property.owner_id == owner_id)
        .order_by(models.PropertyVisitRequest.id.desc())
        .all()
    )

    return [
        {
            "id": request.id,
            "property_id": request.property_id,
            "property_title": property_.title,
            "property_location": property_.location,
            "tenant_id": request.tenant_id,
            "tenant_name": tenant_.name,
            "status": request.status,
        }
        for request, property_, tenant_ in rows
    ]
