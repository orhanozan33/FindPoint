from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional
from datetime import datetime, timedelta
import jwt
import bcrypt
import os
from dotenv import load_dotenv
import asyncpg
from database import init_database, get_pool, SCHEMA, close_pool
import uvicorn

load_dotenv()

app = FastAPI(title="FindPoint API")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# JWT Configuration
JWT_SECRET = os.getenv('JWT_SECRET', 'your-super-secret-key')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_DAYS = 30

security = HTTPBearer()

# ==================== MODELS ====================

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    displayName: str
    phone: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    displayName: str
    phone: Optional[str] = None
    photoURL: Optional[str] = None
    token: str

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
    image: str
    images: List[str] = []
    videos: List[str] = []
    year: Optional[int] = None
    showPhone: bool = True
    details: Optional[dict] = None

class ListingResponse(BaseModel):
    id: str
    userId: str
    category_id: Optional[int] = None
    title: str
    description: Optional[str]
    price: float
    image: str
    images: List[str]
    videos: List[str]
    city: str
    province: str
    categoryName: str
    categoryIcon: str
    categoryColor: str
    status: str
    views: int
    clicks: int
    createdAt: datetime
    userDisplayName: Optional[str]
    userPhone: Optional[str]
    showPhone: bool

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

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    user_id = decode_token(token)
    
    pool = await get_pool()
    async with pool.acquire() as conn:
        user = await conn.fetchrow(f'SELECT * FROM {SCHEMA}.users WHERE id = $1', user_id)
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return dict(user)

# ==================== STARTUP/SHUTDOWN ====================

@app.on_event("startup")
async def startup():
    print("🚀 Starting FindPoint API...")
    await init_database()
    print("✅ Server ready")

@app.on_event("shutdown")
async def shutdown():
    await close_pool()
    print("👋 Server shutdown")

# ==================== AUTH ROUTES ====================

@app.post("/api/auth/register")
async def register(user_data: UserCreate):
    pool = await get_pool()
    async with pool.acquire() as conn:
        # Check if user exists
        existing = await conn.fetchval(f'SELECT id FROM {SCHEMA}.users WHERE email = $1', user_data.email)
        if existing:
            raise HTTPException(status_code=400, detail="Email already registered")
        
        # Create user
        password_hash = hash_password(user_data.password)
        user_id = await conn.fetchval(f'''
            INSERT INTO {SCHEMA}.users (email, password_hash, display_name, phone)
            VALUES ($1, $2, $3, $4)
            RETURNING id
        ''', user_data.email, password_hash, user_data.displayName, user_data.phone)
        
        token = create_token(str(user_id))
        
        return {
            "id": str(user_id),
            "email": user_data.email,
            "displayName": user_data.displayName,
            "phone": user_data.phone,
            "photoURL": None,
            "token": token
        }

@app.post("/api/auth/login")
async def login(user_data: UserLogin):
    pool = await get_pool()
    async with pool.acquire() as conn:
        user = await conn.fetchrow(f'SELECT * FROM {SCHEMA}.users WHERE email = $1', user_data.email)
        if not user:
            raise HTTPException(status_code=401, detail="Invalid credentials")
        
        if not verify_password(user_data.password, user['password_hash']):
            raise HTTPException(status_code=401, detail="Invalid credentials")
        
        token = create_token(str(user['id']))
        
        return {
            "id": str(user['id']),
            "email": user['email'],
            "displayName": user['display_name'],
            "phone": user.get('phone'),
            "photoURL": user.get('photo_url'),
            "token": token
        }

@app.get("/api/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return {
        "id": str(current_user['id']),
        "email": current_user['email'],
        "displayName": current_user['display_name'],
        "phone": current_user.get('phone'),
        "photoURL": current_user.get('photo_url'),
    }

# ==================== CATEGORIES ====================

@app.get("/api/categories")
async def get_categories():
    pool = await get_pool()
    async with pool.acquire() as conn:
        categories = await conn.fetch(f'SELECT * FROM {SCHEMA}.categories ORDER BY sort_order')
        return [
            {
                "id": cat['id'],
                "name": cat['name'],
                "slug": cat['slug'],
                "icon": cat['icon'],
                "color": cat['color']
            }
            for cat in categories
        ]

# ==================== LISTINGS ====================

@app.get("/api/listings")
async def get_listings(
    category: Optional[str] = None,
    city: Optional[str] = None,
    search: Optional[str] = None,
    limit: int = 100
):
    pool = await get_pool()
    async with pool.acquire() as conn:
        query = f'''
            SELECT l.*, c.name as category_name, c.icon as category_icon, c.color as category_color,
                   u.display_name as user_display_name, u.phone as user_phone
            FROM {SCHEMA}.listings l
            LEFT JOIN {SCHEMA}.categories c ON l.category_id = c.id
            LEFT JOIN {SCHEMA}.users u ON l.user_id = u.id
            WHERE l.status = 'active'
        '''
        params = []
        
        if category:
            params.append(category)
            query += f' AND c.slug = ${len(params)}'
        
        if city:
            params.append(f'%{city}%')
            query += f' AND l.city ILIKE ${len(params)}'
        
        if search:
            params.append(f'%{search}%')
            query += f' AND (l.title ILIKE ${len(params)} OR l.description ILIKE ${len(params)})'
        
        query += f' ORDER BY l.created_at DESC LIMIT {limit}'
        
        listings = await conn.fetch(query, *params)
        
        return [
            {
                "id": str(listing['id']),
                "userId": str(listing['user_id']),
                "category_id": listing['category_id'],
                "category_slug": category or 'all',
                "categoryName": listing.get('category_name', ''),
                "categoryIcon": listing.get('category_icon', ''),
                "categoryColor": listing.get('category_color', ''),
                "title": listing['title'],
                "description": listing['description'],
                "price": float(listing['price']),
                "latitude": float(listing['latitude']) if listing['latitude'] else None,
                "longitude": float(listing['longitude']) if listing['longitude'] else None,
                "address": listing['address'],
                "city": listing['city'],
                "province": listing['province'],
                "postalCode": listing['postal_code'],
                "image": listing['image'],
                "images": listing['images'],
                "videos": listing['videos'],
                "status": listing['status'],
                "views": listing['views'],
                "clicks": listing.get('clicks', 0),
                "createdAt": listing['created_at'].isoformat(),
                "created_at": listing['created_at'].isoformat(),
                "updatedAt": listing['updated_at'].isoformat(),
                "userDisplayName": listing.get('user_display_name'),
                "userPhone": listing.get('user_phone'),
                "showPhone": listing.get('show_phone', True),
                "year": listing.get('year'),
                "subcategory": listing.get('subcategory'),
            }
            for listing in listings
        ]

@app.get("/api/listings/{listing_id}")
async def get_listing(listing_id: str):
    pool = await get_pool()
    async with pool.acquire() as conn:
        # Increment views
        await conn.execute(f'UPDATE {SCHEMA}.listings SET views = views + 1 WHERE id = $1', listing_id)
        
        listing = await conn.fetchrow(f'''
            SELECT l.*, c.name as category_name, c.icon as category_icon, c.color as category_color,
                   u.display_name as user_display_name, u.phone as user_phone, ld.details
            FROM {SCHEMA}.listings l
            LEFT JOIN {SCHEMA}.categories c ON l.category_id = c.id
            LEFT JOIN {SCHEMA}.users u ON l.user_id = u.id
            LEFT JOIN {SCHEMA}.listing_details ld ON l.id = ld.listing_id
            WHERE l.id = $1
        ''', listing_id)
        
        if not listing:
            raise HTTPException(status_code=404, detail="Listing not found")
        
        return {
            "id": str(listing['id']),
            "userId": str(listing['user_id']),
            "category_id": listing['category_id'],
            "categoryName": listing.get('category_name', ''),
            "categoryIcon": listing.get('category_icon', ''),
            "categoryColor": listing.get('category_color', ''),
            "title": listing['title'],
            "description": listing['description'],
            "price": float(listing['price']),
            "latitude": float(listing['latitude']) if listing['latitude'] else None,
            "longitude": float(listing['longitude']) if listing['longitude'] else None,
            "address": listing['address'],
            "city": listing['city'],
            "province": listing['province'],
            "postalCode": listing['postal_code'],
            "image": listing['image'],
            "images": listing['images'],
            "videos": listing['videos'],
            "status": listing['status'],
            "views": listing['views'],
            "clicks": listing.get('clicks', 0),
            "createdAt": listing['created_at'].isoformat(),
            "updatedAt": listing['updated_at'].isoformat(),
            "userDisplayName": listing.get('user_display_name'),
            "userPhone": listing.get('user_phone'),
            "showPhone": listing.get('show_phone', True),
            "year": listing.get('year'),
            "subcategory": listing.get('subcategory'),
            "details": listing.get('details', {}),
        }

@app.post("/api/listings")
async def create_listing(listing_data: ListingCreate, current_user: dict = Depends(get_current_user)):
    pool = await get_pool()
    async with pool.acquire() as conn:
        # Get category_id from slug
        category_slug = listing_data.category.lower()
        category = await conn.fetchrow(f'SELECT id FROM {SCHEMA}.categories WHERE slug = $1', category_slug)
        
        if not category:
            raise HTTPException(status_code=404, detail="Category not found")
        
        # Insert listing
        listing_id = await conn.fetchval(f'''
            INSERT INTO {SCHEMA}.listings (
                user_id, category_id, title, description, price,
                latitude, longitude, address, city, province, postal_code,
                image, images, videos, year, show_phone, subcategory
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
            RETURNING id
        ''', 
            current_user['id'], category['id'], listing_data.title, listing_data.description, 
            listing_data.price, listing_data.latitude, listing_data.longitude,
            listing_data.address, listing_data.city, listing_data.province, listing_data.postalCode,
            listing_data.image, listing_data.images, listing_data.videos,
            listing_data.year, listing_data.showPhone, listing_data.subcategory
        )
        
        # Insert details if provided
        if listing_data.details:
            await conn.execute(f'''
                INSERT INTO {SCHEMA}.listing_details (listing_id, details)
                VALUES ($1, $2)
            ''', listing_id, listing_data.details)
        
        return {"id": str(listing_id), "message": "Listing created successfully"}

@app.get("/api/listings/user/my-listings")
async def get_my_listings(current_user: dict = Depends(get_current_user)):
    pool = await get_pool()
    async with pool.acquire() as conn:
        listings = await conn.fetch(f'''
            SELECT l.*, c.name as category_name, c.icon as category_icon, c.color as category_color
            FROM {SCHEMA}.listings l
            LEFT JOIN {SCHEMA}.categories c ON l.category_id = c.id
            WHERE l.user_id = $1
            ORDER BY l.created_at DESC
        ''', current_user['id'])
        
        return [
            {
                "id": str(listing['id']),
                "title": listing['title'],
                "price": float(listing['price']),
                "status": listing['status'],
                "views": listing['views'],
                "categoryName": listing.get('category_name', ''),
            }
            for listing in listings
        ]

if __name__ == "__main__":
    uvicorn.run("server:app", host="0.0.0.0", port=8001, reload=True)

# ==================== MESSAGES ====================

class MessageCreate(BaseModel):
    receiver_id: str
    listing_id: str
    message: str

@app.get("/api/conversations")
async def get_conversations(current_user: dict = Depends(get_current_user)):
    pool = await get_pool()
    async with pool.acquire() as conn:
        conversations = await conn.fetch(f'''
            WITH latest_messages AS (
                SELECT DISTINCT ON (conversation_id)
                    conversation_id,
                    sender_id,
                    receiver_id,
                    message,
                    created_at,
                    read
                FROM {SCHEMA}.messages
                WHERE (sender_id = $1 OR receiver_id = $1)
                    AND deleted_by IS NULL
                ORDER BY conversation_id, created_at DESC
            )
            SELECT 
                lm.*,
                CASE 
                    WHEN lm.sender_id = $1 THEN u2.display_name
                    ELSE u1.display_name
                END as other_user_name,
                CASE 
                    WHEN lm.sender_id = $1 THEN lm.receiver_id
                    ELSE lm.sender_id
                END as other_user_id,
                l.title as listing_title,
                l.image as listing_image
            FROM latest_messages lm
            LEFT JOIN {SCHEMA}.users u1 ON lm.sender_id = u1.id
            LEFT JOIN {SCHEMA}.users u2 ON lm.receiver_id = u2.id
            LEFT JOIN {SCHEMA}.listings l ON l.id = CAST(SPLIT_PART(lm.conversation_id, '-', 3) AS UUID)
            ORDER BY lm.created_at DESC
        ''', current_user['id'])
        
        return [dict(c) for c in conversations]

@app.get("/api/messages/{conversation_id}")
async def get_messages(conversation_id: str, current_user: dict = Depends(get_current_user)):
    pool = await get_pool()
    async with pool.acquire() as conn:
        messages = await conn.fetch(f'''
            SELECT m.*, u.display_name as sender_name
            FROM {SCHEMA}.messages m
            LEFT JOIN {SCHEMA}.users u ON m.sender_id = u.id
            WHERE m.conversation_id = $1
                AND (m.sender_id = $2 OR m.receiver_id = $2)
                AND m.deleted_by IS NULL
            ORDER BY m.created_at ASC
        ''', conversation_id, current_user['id'])
        
        # Mark as read
        await conn.execute(f'''
            UPDATE {SCHEMA}.messages
            SET read = true
            WHERE conversation_id = $1 AND receiver_id = $2
        ''', conversation_id, current_user['id'])
        
        return [dict(m) for m in messages]

@app.post("/api/messages")
async def send_message(msg: MessageCreate, current_user: dict = Depends(get_current_user)):
    pool = await get_pool()
    async with pool.acquire() as conn:
        conversation_id = f"{min(current_user['id'], msg.receiver_id)}-{max(current_user['id'], msg.receiver_id)}-{msg.listing_id}"
        
        message_id = await conn.fetchval(f'''
            INSERT INTO {SCHEMA}.messages (
                conversation_id, sender_id, receiver_id, listing_id, message
            )
            VALUES ($1, $2, $3, $4, $5)
            RETURNING id
        ''', conversation_id, current_user['id'], msg.receiver_id, msg.listing_id, msg.message)
        
        return {"id": str(message_id), "conversation_id": conversation_id}

# ==================== BUSINESS ====================

@app.get("/api/business/sectors")
async def get_business_sectors():
    pool = await get_pool()
    async with pool.acquire() as conn:
        sectors = await conn.fetch(f'SELECT * FROM {SCHEMA}.business_sectors ORDER BY name')
        return [dict(s) for s in sectors]

@app.get("/api/subcategories/{category_id}")
async def get_subcategories(category_id: int):
    pool = await get_pool()
    async with pool.acquire() as conn:
        subcats = await conn.fetch(f'''
            SELECT * FROM {SCHEMA}.subcategories
            WHERE category_id = $1 AND is_active = true
            ORDER BY sort_order
        ''', category_id)
        return [dict(s) for s in subcats]

# ==================== ORDERS ====================

class OrderCreate(BaseModel):
    listing_id: str
    order_data: dict
    notes: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None

@app.post("/api/orders")
async def create_order(order: OrderCreate, current_user: dict = Depends(get_current_user)):
    pool = await get_pool()
    async with pool.acquire() as conn:
        # Get listing owner
        listing = await conn.fetchrow(f'SELECT user_id, price FROM {SCHEMA}.listings WHERE id = $1', order.listing_id)
        if not listing:
            raise HTTPException(status_code=404, detail="Listing not found")
        
        order_id = await conn.fetchval(f'''
            INSERT INTO {SCHEMA}.orders (
                listing_id, customer_id, business_owner_id, order_data, 
                total_amount, notes, address, phone
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING id
        ''', order.listing_id, current_user['id'], listing['user_id'], 
             order.order_data, listing['price'], order.notes, order.address, order.phone)
        
        return {"id": str(order_id), "message": "Order created successfully"}

@app.get("/api/orders/my-orders")
async def get_my_orders(current_user: dict = Depends(get_current_user)):
    pool = await get_pool()
    async with pool.acquire() as conn:
        orders = await conn.fetch(f'''
            SELECT o.*, l.title as listing_title, l.image as listing_image,
                   u.display_name as business_name
            FROM {SCHEMA}.orders o
            LEFT JOIN {SCHEMA}.listings l ON o.listing_id = l.id
            LEFT JOIN {SCHEMA}.users u ON o.business_owner_id = u.id
            WHERE o.customer_id = $1
            ORDER BY o.created_at DESC
        ''', current_user['id'])
        return [dict(o) for o in orders]

@app.get("/api/orders/business-orders")
async def get_business_orders(current_user: dict = Depends(get_current_user)):
    pool = await get_pool()
    async with pool.acquire() as conn:
        orders = await conn.fetch(f'''
            SELECT o.*, l.title as listing_title, l.image as listing_image,
                   u.display_name as customer_name, u.phone as customer_phone
            FROM {SCHEMA}.orders o
            LEFT JOIN {SCHEMA}.listings l ON o.listing_id = l.id
            LEFT JOIN {SCHEMA}.users u ON o.customer_id = u.id
            WHERE o.business_owner_id = $1
            ORDER BY o.created_at DESC
        ''', current_user['id'])
        return [dict(o) for o in orders]

# ==================== RATINGS ====================

class RatingCreate(BaseModel):
    rated_user_id: str
    rating: int
    comment: Optional[str] = None

@app.post("/api/ratings")
async def create_rating(rating: RatingCreate, current_user: dict = Depends(get_current_user)):
    if rating.rating < 1 or rating.rating > 10:
        raise HTTPException(status_code=400, detail="Rating must be between 1 and 10")
    
    pool = await get_pool()
    async with pool.acquire() as conn:
        await conn.execute(f'''
            INSERT INTO {SCHEMA}.user_ratings (rated_user_id, rater_user_id, rating, comment)
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (rated_user_id, rater_user_id)
            DO UPDATE SET rating = $3, comment = $4, updated_at = CURRENT_TIMESTAMP
        ''', rating.rated_user_id, current_user['id'], rating.rating, rating.comment)
        
        return {"message": "Rating submitted successfully"}

@app.get("/api/ratings/{user_id}")
async def get_user_ratings(user_id: str):
    pool = await get_pool()
    async with pool.acquire() as conn:
        ratings = await conn.fetch(f'''
            SELECT r.*, u.display_name as rater_name
            FROM {SCHEMA}.user_ratings r
            LEFT JOIN {SCHEMA}.users u ON r.rater_user_id = u.id
            WHERE r.rated_user_id = $1
            ORDER BY r.created_at DESC
        ''', user_id)
        
        avg_rating = await conn.fetchval(f'''
            SELECT AVG(rating) FROM {SCHEMA}.user_ratings WHERE rated_user_id = $1
        ''', user_id)
        
        return {
            "ratings": [dict(r) for r in ratings],
            "average": float(avg_rating) if avg_rating else 0,
            "count": len(ratings)
        }

# ==================== ANALYTICS ====================

@app.post("/api/analytics/track")
async def track_event(
    listing_id: str,
    event_type: str,
    current_user: dict = Depends(get_current_user)
):
    pool = await get_pool()
    async with pool.acquire() as conn:
        await conn.execute(f'''
            INSERT INTO {SCHEMA}.listing_analytics (listing_id, event_type, user_id)
            VALUES ($1, $2, $3)
        ''', listing_id, event_type, current_user['id'])
        
        # Update clicks counter
        if event_type == 'click':
            await conn.execute(f'''
                UPDATE {SCHEMA}.listings SET clicks = clicks + 1 WHERE id = $1
            ''', listing_id)
        
        return {"message": "Event tracked"}

