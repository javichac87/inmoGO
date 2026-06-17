from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: Literal["tenant", "owner"] = "tenant"


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: EmailStr
    role: Literal["tenant", "owner"]
    avatar_url: Optional[str] = None


class UserUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    avatar_url: Optional[str] = None


class PasswordChangeRequest(BaseModel):
    current_password: str
    new_password: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class PropertyBase(BaseModel):
    title: str
    location: str
    price: int
    type: str = "Propiedad"
    rooms: int = 0
    bathrooms: int = 0
    area: int = 0
    description: str = ""
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    owner_id: Optional[int] = None


class PropertyCreate(PropertyBase):
    pass


class PropertyUpdate(BaseModel):
    title: Optional[str] = None
    location: Optional[str] = None
    price: Optional[int] = None
    type: Optional[str] = None
    rooms: Optional[int] = None
    bathrooms: Optional[int] = None
    area: Optional[int] = None
    description: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    owner_id: Optional[int] = None


class PropertyImageCreate(BaseModel):
    property_id: int
    url: str


class PropertyImageRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    property_id: int
    url: str


class PropertyRead(PropertyBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    images: list[PropertyImageRead] = Field(default_factory=list)


class PropertyListRead(PropertyBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    image: Optional[str] = None


class MessageCreate(BaseModel):
    sender_id: int
    recipient_id: int
    property_id: Optional[int] = None
    body: str


class MessageRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    sender_id: int
    recipient_id: int
    property_id: Optional[int]
    body: str


class MessageView(BaseModel):
    id: int
    body: str
    sender_id: int
    sender_name: str
    recipient_id: int
    recipient_name: str
    property_id: Optional[int]
    property_title: Optional[str] = None
    property_location: Optional[str] = None


class GeocodeResponse(BaseModel):
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class PropertyViewCreate(BaseModel):
    viewer_id: int


class PropertyVisitRequestCreate(BaseModel):
    tenant_id: int


class PropertyVisitRequestRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    property_id: int
    tenant_id: int
    status: str
    tenant_name: Optional[str] = None
    property_title: Optional[str] = None
    property_location: Optional[str] = None


class NotificationRead(BaseModel):
    id: int
    recipient_id: int
    actor_id: Optional[int] = None
    property_id: Optional[int] = None
    type: str
    title: str
    body: str
    is_read: int


class NotificationCountRead(BaseModel):
    unread_count: int = 0
    total_count: int = 0


class PropertyStatsRead(BaseModel):
    property_id: int
    views_count: int = 0
    requests_count: int = 0
    accepted_count: int = 0
