from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timedelta
import bcrypt
import jwt
from bson import ObjectId

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-super-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_DAYS = 30

# Security
security = HTTPBearer()

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# ==================== MODELS ====================

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    displayName: str
    phone: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    displayName: str
    phone: Optional[str] = None
    photoURL: Optional[str] = None
    createdAt: datetime = Field(default_factory=datetime.utcnow)

class UserResponse(BaseModel):
    id: str
    email: str
    displayName: str
    phone: Optional[str] = None
    photoURL: Optional[str] = None
    token: str

class ListingDetails(BaseModel):
    ram: Optional[str] = None
    fuel: Optional[str] = None
    year: Optional[int] = None
    brand: Optional[str] = None
    color: Optional[str] = None
    model: Optional[str] = None
    laundry: Optional[str] = None
    parking: Optional[str] = None
    storage: Optional[str] = None
    bedrooms: Optional[str] = None
    bathrooms: Optional[str] = None
    condition: Optional[str] = None
    furnished: Optional[str] = None
    utilities: Optional[str] = None
    screenSize: Optional[str] = None
    petFriendly: Optional[str] = None
    transmission: Optional[str] = None
    beyazEsyaBrand: Optional[str] = None
    beyazEsyaModel: Optional[str] = None
    electronicsBrand: Optional[str] = None
    electronicsModel: Optional[str] = None

class ListingCreate(BaseModel):
    category: str
    categoryName: str
    categoryIcon: str
    categoryColor: str
    title: str
    description: str
    price: float
    latitude: float
    longitude: float
    address: str
    city: str
    province: str
    postalCode: Optional[str] = None
    subcategory: Optional[str] = None
    image: str  # base64
    images: List[str] = []  # base64 list
    videos: List[str] = []
    year: Optional[int] = None
    showPhone: bool = True
    details: Optional[ListingDetails] = None

class Listing(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    userId: str
    category: str
    category_slug: str
    categoryName: str
    categoryIcon: str
    categoryColor: str
    title: str
    description: str
    price: float
    position: List[float]
    latitude: float
    longitude: float
    address: str
    city: str
    province: str
    postalCode: Optional[str] = None
    subcategory: Optional[str] = None
    image: str
    images: List[str] = []
    videos: List[str] = []
    status: str = "active"
    reserved_until: Optional[datetime] = None
    reserved_by: Optional[str] = None
    views: int = 0
    listingType: Optional[str] = None
    propertyType: Optional[str] = None
    bedrooms: Optional[int] = None
    bathrooms: Optional[int] = None
    sqft: Optional[int] = None
    mileage: Optional[int] = None
    year: Optional[int] = None
    showPhone: bool = True
    userPhone: Optional[str] = None
    userDisplayName: Optional[str] = None
    userPhotoURL: Optional[str] = None
    details: Optional[dict] = None
    business_id: Optional[str] = None
    business_name: Optional[str] = None
    business_type: Optional[str] = None
    createdAt: datetime = Field(default_factory=datetime.utcnow)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updatedAt: datetime = Field(default_factory=datetime.utcnow)

# ==================== AUTH HELPERS ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str) -> str:
    payload = {
        'user_id': user_id,
        'exp': datetime.utcnow() + timedelta(days=JWT_EXPIRATION_DAYS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_token(token: str) -> str:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload['user_id']
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    token = credentials.credentials
    user_id = decode_token(token)
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/register", response_model=UserResponse)
async def register(user_data: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user = User(
        email=user_data.email,
        displayName=user_data.displayName,
        phone=user_data.phone
    )
    
    user_dict = user.dict()
    user_dict['password'] = hash_password(user_data.password)
    
    await db.users.insert_one(user_dict)
    
    token = create_token(user.id)
    
    return UserResponse(
        id=user.id,
        email=user.email,
        displayName=user.displayName,
        phone=user.phone,
        photoURL=user.photoURL,
        token=token
    )

@api_router.post("/auth/login", response_model=UserResponse)
async def login(user_data: UserLogin):
    user = await db.users.find_one({"email": user_data.email})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(user_data.password, user['password']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user['id'])
    
    return UserResponse(
        id=user['id'],
        email=user['email'],
        displayName=user['displayName'],
        phone=user.get('phone'),
        photoURL=user.get('photoURL'),
        token=token
    )

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: dict = Depends(get_current_user)):
    return User(
        id=current_user['id'],
        email=current_user['email'],
        displayName=current_user['displayName'],
        phone=current_user.get('phone'),
        photoURL=current_user.get('photoURL'),
        createdAt=current_user.get('createdAt', datetime.utcnow())
    )

# ==================== LISTINGS ROUTES ====================

@api_router.get("/listings", response_model=List[Listing])
async def get_listings(
    category: Optional[str] = None,
    city: Optional[str] = None,
    search: Optional[str] = None,
    limit: int = 100
):
    query = {"status": "active"}
    
    if category:
        query["category_slug"] = category
    if city:
        query["city"] = {"$regex": city, "$options": "i"}
    if search:
        query["$or"] = [
            {"title": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}}
        ]
    
    listings = await db.listings.find(query).sort("createdAt", -1).limit(limit).to_list(limit)
    return [Listing(**listing) for listing in listings]

@api_router.get("/listings/{listing_id}", response_model=Listing)
async def get_listing(listing_id: str):
    listing = await db.listings.find_one({"id": listing_id})
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    
    # Increment views
    await db.listings.update_one(
        {"id": listing_id},
        {"$inc": {"views": 1}}
    )
    listing['views'] = listing.get('views', 0) + 1
    
    return Listing(**listing)

@api_router.post("/listings", response_model=Listing)
async def create_listing(listing_data: ListingCreate, current_user: dict = Depends(get_current_user)):
    listing = Listing(
        userId=current_user['id'],
        category=listing_data.category,
        category_slug=listing_data.category.lower(),
        categoryName=listing_data.categoryName,
        categoryIcon=listing_data.categoryIcon,
        categoryColor=listing_data.categoryColor,
        title=listing_data.title,
        description=listing_data.description,
        price=listing_data.price,
        position=[listing_data.latitude, listing_data.longitude],
        latitude=listing_data.latitude,
        longitude=listing_data.longitude,
        address=listing_data.address,
        city=listing_data.city,
        province=listing_data.province,
        postalCode=listing_data.postalCode,
        subcategory=listing_data.subcategory,
        image=listing_data.image,
        images=listing_data.images if listing_data.images else [listing_data.image],
        videos=listing_data.videos,
        year=listing_data.year,
        showPhone=listing_data.showPhone,
        userPhone=current_user.get('phone'),
        userDisplayName=current_user.get('displayName'),
        userPhotoURL=current_user.get('photoURL'),
        details=listing_data.details.dict() if listing_data.details else None
    )
    
    await db.listings.insert_one(listing.dict())
    return listing

@api_router.get("/listings/user/my-listings", response_model=List[Listing])
async def get_my_listings(current_user: dict = Depends(get_current_user)):
    listings = await db.listings.find({"userId": current_user['id']}).sort("createdAt", -1).to_list(100)
    return [Listing(**listing) for listing in listings]

@api_router.put("/listings/{listing_id}", response_model=Listing)
async def update_listing(listing_id: str, listing_data: ListingCreate, current_user: dict = Depends(get_current_user)):
    listing = await db.listings.find_one({"id": listing_id})
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    
    if listing['userId'] != current_user['id']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    update_data = listing_data.dict()
    update_data['updatedAt'] = datetime.utcnow()
    update_data['category_slug'] = listing_data.category.lower()
    update_data['position'] = [listing_data.latitude, listing_data.longitude]
    
    await db.listings.update_one({"id": listing_id}, {"$set": update_data})
    
    updated_listing = await db.listings.find_one({"id": listing_id})
    return Listing(**updated_listing)

@api_router.delete("/listings/{listing_id}")
async def delete_listing(listing_id: str, current_user: dict = Depends(get_current_user)):
    listing = await db.listings.find_one({"id": listing_id})
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    
    if listing['userId'] != current_user['id']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    await db.listings.delete_one({"id": listing_id})
    return {"message": "Listing deleted successfully"}

# ==================== CATEGORIES ====================

@api_router.get("/categories")
async def get_categories():
    return [
        {"slug": "araba", "name": "Araba", "icon": "🚗", "color": "#22C55E"},
        {"slug": "elektronik", "name": "Elektronik", "icon": "📱", "color": "#8B5CF6"},
        {"slug": "konut", "name": "Konut", "icon": "🏠", "color": "#3B82F6"},
        {"slug": "beyaz-esya", "name": "Beyaz Eşya", "icon": "🔌", "color": "#EF4444"},
        {"slug": "mobilya", "name": "Mobilya", "icon": "🛋️", "color": "#F59E0B"},
        {"slug": "giyim", "name": "Giyim", "icon": "👕", "color": "#EC4899"},
        {"slug": "diger", "name": "Diğer", "icon": "📦", "color": "#6B7280"}
    ]

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
