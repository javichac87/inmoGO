from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from . import crud, models, schemas
from .database import Base, SessionLocal, engine, get_db
from .seed import DEFAULT_PROPERTIES, resolve_coordinates, should_refresh_coordinates

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Inmogo API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


def ensure_schema_migrations():
    with engine.begin() as connection:
        user_columns = connection.exec_driver_sql("PRAGMA table_info(users)").fetchall()
        user_column_names = {column[1] for column in user_columns}
        if "role" not in user_column_names:
            connection.exec_driver_sql("ALTER TABLE users ADD COLUMN role VARCHAR DEFAULT 'tenant' NOT NULL")
        if "avatar_url" not in user_column_names:
            connection.exec_driver_sql("ALTER TABLE users ADD COLUMN avatar_url VARCHAR")

        property_columns = connection.exec_driver_sql("PRAGMA table_info(properties)").fetchall()
        property_column_names = {column[1] for column in property_columns}
        if "latitude" not in property_column_names:
            connection.exec_driver_sql("ALTER TABLE properties ADD COLUMN latitude REAL")
        if "longitude" not in property_column_names:
            connection.exec_driver_sql("ALTER TABLE properties ADD COLUMN longitude REAL")


@app.on_event("startup")
def seed_database():
    ensure_schema_migrations()

    db = SessionLocal()
    try:
        demo_owner = crud.get_user_by_email(db, "owner@inmogo.com")
        if not demo_owner:
            demo_owner = crud.create_user(
                db,
                schemas.UserCreate(
                    name="Propietario Demo",
                    email="owner@inmogo.com",
                    password="123456",
                    role="owner",
                ),
            )

        properties = db.query(models.Property).all()
        properties_needing_coordinates = False
        for property_ in properties:
            if (
                property_.location
                and (
                    (property_.latitude is None or property_.longitude is None)
                    or should_refresh_coordinates(property_.location, property_.latitude, property_.longitude)
                )
            ):
                coordinates = resolve_coordinates(property_.location)
                if coordinates:
                    property_.latitude, property_.longitude = coordinates
                    properties_needing_coordinates = True
        if properties_needing_coordinates:
            db.commit()

        if db.query(models.Property).count() == 0:
            for payload in DEFAULT_PROPERTIES:
                crud.create_property(
                    db,
                    schemas.PropertyCreate(**payload, owner_id=demo_owner.id),
                )
        else:
            properties_without_owner = db.query(models.Property).filter(models.Property.owner_id.is_(None)).all()
            for property_ in properties_without_owner:
                property_.owner_id = demo_owner.id
                db.add(property_)
            db.commit()
    finally:
        db.close()


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/geocoding/resolve", response_model=schemas.GeocodeResponse)
def resolve_geocoding(location: str):
    coordinates = resolve_coordinates(location)
    if not coordinates:
        return schemas.GeocodeResponse()

    latitude, longitude = coordinates
    return schemas.GeocodeResponse(latitude=latitude, longitude=longitude)


@app.post("/users/register", response_model=schemas.UserRead)
def register_user(payload: schemas.UserCreate, db: Session = Depends(get_db)):
    if crud.get_user_by_email(db, payload.email):
        raise HTTPException(status_code=400, detail="Email already registered")
    return crud.create_user(db, payload)


@app.post("/users/login")
def login_user(payload: schemas.LoginRequest, db: Session = Depends(get_db)):
    user = crud.get_user_by_email(db, payload.email)
    if not user or not crud.verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return {"token": f"demo-token-{user.id}", "user": schemas.UserRead.model_validate(user)}


@app.patch("/users/{user_id}", response_model=schemas.UserRead)
def update_user_profile(user_id: int, payload: schemas.UserUpdate, db: Session = Depends(get_db)):
    user = crud.get_user_by_id(db, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    try:
        return crud.update_user(db, user, payload)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


@app.put("/users/{user_id}/password")
def change_user_password(
    user_id: int,
    payload: schemas.PasswordChangeRequest,
    db: Session = Depends(get_db),
):
    user = crud.get_user_by_id(db, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    try:
        crud.change_user_password(db, user, payload.current_password, payload.new_password)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

    return {"ok": True}


@app.get("/properties", response_model=list[schemas.PropertyListRead])
def get_properties(db: Session = Depends(get_db)):
    return crud.list_properties(db)


@app.get("/properties/{property_id}", response_model=schemas.PropertyRead)
def get_property(property_id: int, db: Session = Depends(get_db)):
    prop = crud.get_property(db, property_id)
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    return prop


@app.get("/properties/{property_id}/stats", response_model=schemas.PropertyStatsRead)
def get_property_stats(property_id: int, db: Session = Depends(get_db)):
    prop = crud.get_property(db, property_id)
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    return crud.get_property_stats(db, property_id)


@app.post("/properties/{property_id}/views")
def record_property_view(property_id: int, payload: schemas.PropertyViewCreate, db: Session = Depends(get_db)):
    prop = crud.get_property(db, property_id)
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    crud.record_property_view(db, property_id, payload.viewer_id)
    return {"ok": True}


@app.post("/properties/{property_id}/visit-requests", response_model=schemas.PropertyVisitRequestRead)
def request_property_visit(property_id: int, payload: schemas.PropertyVisitRequestCreate, db: Session = Depends(get_db)):
    prop = crud.get_property(db, property_id)
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    request = crud.create_visit_request(db, property_id, payload.tenant_id)
    return request


@app.patch("/visit-requests/{request_id}", response_model=schemas.PropertyVisitRequestRead)
def update_visit_request(request_id: int, status: str, db: Session = Depends(get_db)):
    if status not in {"pending", "accepted", "rejected"}:
        raise HTTPException(status_code=400, detail="Invalid status")
    request = crud.update_visit_request_status(db, request_id, status)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return request


@app.post("/properties", response_model=schemas.PropertyRead)
def create_property(payload: schemas.PropertyCreate, db: Session = Depends(get_db)):
    return crud.create_property(db, payload)


@app.put("/properties/{property_id}", response_model=schemas.PropertyRead)
def update_property(
    property_id: int,
    payload: schemas.PropertyUpdate,
    db: Session = Depends(get_db),
):
    prop = crud.get_property(db, property_id)
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    return crud.update_property(db, prop, payload)


@app.delete("/properties/{property_id}")
def remove_property(property_id: int, db: Session = Depends(get_db)):
    prop = crud.get_property(db, property_id)
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    crud.delete_property(db, prop)
    return {"ok": True}


@app.post("/properties/images", response_model=schemas.PropertyImageRead)
def upload_property_image(payload: schemas.PropertyImageCreate, db: Session = Depends(get_db)):
    prop = crud.get_property(db, payload.property_id)
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    return crud.create_property_image(db, payload)


@app.post("/messages", response_model=schemas.MessageRead)
def create_message(payload: schemas.MessageCreate, db: Session = Depends(get_db)):
    return crud.create_message(db, payload)


@app.get("/messages", response_model=list[schemas.MessageRead])
def list_messages(db: Session = Depends(get_db)):
    return crud.list_messages(db)


@app.delete("/messages/thread")
def delete_message_thread(
    user_id: int,
    other_user_id: int,
    property_id: int | None = None,
    db: Session = Depends(get_db),
):
    deleted_count = crud.delete_message_thread(db, user_id, other_user_id, property_id)
    if deleted_count == 0:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return {"ok": True, "deleted_count": deleted_count}


@app.get("/users/{user_id}/messages", response_model=list[schemas.MessageView])
def list_user_messages(user_id: int, db: Session = Depends(get_db)):
    return crud.list_messages_for_user(db, user_id)


@app.get("/properties/{property_id}/messages", response_model=list[schemas.MessageView])
def list_property_messages(property_id: int, db: Session = Depends(get_db)):
    return crud.list_messages_for_property(db, property_id)


@app.get("/owners/{owner_id}/property-message-counts")
def owner_property_message_counts(owner_id: int, db: Session = Depends(get_db)):
    return crud.get_owner_property_message_counts(db, owner_id)


@app.get("/owners/{owner_id}/property-stats", response_model=list[schemas.PropertyStatsRead])
def owner_property_stats(owner_id: int, db: Session = Depends(get_db)):
    return crud.list_property_stats_for_owner(db, owner_id)


@app.get("/owners/{owner_id}/visit-requests", response_model=list[schemas.PropertyVisitRequestRead])
def owner_visit_requests(owner_id: int, db: Session = Depends(get_db)):
    return crud.list_visit_requests_for_owner(db, owner_id)


@app.get("/users/{user_id}/notifications", response_model=list[schemas.NotificationRead])
def list_user_notifications(user_id: int, db: Session = Depends(get_db)):
    return crud.list_notifications_for_user(db, user_id)


@app.get("/users/{user_id}/notifications/count", response_model=schemas.NotificationCountRead)
def count_user_notifications(user_id: int, db: Session = Depends(get_db)):
    return crud.count_notifications_for_user(db, user_id)


@app.get("/users/{user_id}/visit-requests", response_model=list[schemas.PropertyVisitRequestRead])
def list_user_visit_requests(user_id: int, db: Session = Depends(get_db)):
    return crud.list_visit_requests_for_user(db, user_id)


@app.patch("/notifications/{notification_id}/read", response_model=schemas.NotificationRead)
def mark_notification_as_read(notification_id: int, db: Session = Depends(get_db)):
    notification = (
        db.query(models.Notification)
        .filter(models.Notification.id == notification_id)
        .first()
    )
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")

    notification.is_read = 1
    db.add(notification)
    db.commit()
    db.refresh(notification)
    return notification
