import asyncpg
import os
from dotenv import load_dotenv
import bcrypt

load_dotenv()

# PostgreSQL connection config
DB_CONFIG = {
    'host': os.getenv('DB_HOST', 'localhost'),
    'port': int(os.getenv('DB_PORT', 5432)),
    'database': os.getenv('DB_NAME', 'marketplace'),
    'user': os.getenv('DB_USER', 'postgres'),
    'password': os.getenv('DB_PASSWORD', '333333'),
}

SCHEMA = os.getenv('DB_SCHEMA', 'uygulama')

# Global connection pool
pool = None

async def get_pool():
    global pool
    if pool is None:
        pool = await asyncpg.create_pool(**DB_CONFIG, min_size=2, max_size=10)
    return pool

async def init_database():
    """Initialize database schema and tables"""
    conn_pool = await get_pool()
    async with conn_pool.acquire() as conn:
        # Create schema
        await conn.execute(f'CREATE SCHEMA IF NOT EXISTS {SCHEMA}')
        print(f'✅ Schema "{SCHEMA}" ready')
        
        # Create categories table
        await conn.execute(f'''
            CREATE TABLE IF NOT EXISTS {SCHEMA}.categories (
                id SERIAL PRIMARY KEY,
                name VARCHAR(100) NOT NULL UNIQUE,
                slug VARCHAR(100) NOT NULL UNIQUE,
                icon VARCHAR(50),
                color VARCHAR(20),
                sort_order INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        # Create subcategories table
        await conn.execute(f'''
            CREATE TABLE IF NOT EXISTS {SCHEMA}.subcategories (
                id SERIAL PRIMARY KEY,
                category_id INTEGER REFERENCES {SCHEMA}.categories(id) ON DELETE CASCADE,
                name VARCHAR(100) NOT NULL,
                slug VARCHAR(100) NOT NULL,
                group_name VARCHAR(100),
                sort_order INTEGER DEFAULT 0,
                is_active BOOLEAN DEFAULT true,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(category_id, slug)
            )
        ''')
        
        # Create users table
        await conn.execute(f'''
            CREATE TABLE IF NOT EXISTS {SCHEMA}.users (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                email VARCHAR(255) UNIQUE NOT NULL,
                password_hash VARCHAR(255),
                display_name VARCHAR(100),
                first_name VARCHAR(100),
                last_name VARCHAR(100),
                phone VARCHAR(20),
                address TEXT,
                province VARCHAR(100),
                city VARCHAR(100),
                postal_code VARCHAR(20),
                photo_url TEXT,
                role VARCHAR(20) DEFAULT 'user',
                language VARCHAR(10) DEFAULT 'en',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        # Create listings table
        await conn.execute(f'''
            CREATE TABLE IF NOT EXISTS {SCHEMA}.listings (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                user_id UUID REFERENCES {SCHEMA}.users(id),
                category_id INTEGER REFERENCES {SCHEMA}.categories(id),
                title VARCHAR(255) NOT NULL,
                description TEXT,
                price DECIMAL(12, 2) NOT NULL,
                latitude DECIMAL(10, 8),
                longitude DECIMAL(11, 8),
                address TEXT,
                city VARCHAR(100),
                province VARCHAR(100),
                postal_code VARCHAR(20),
                image TEXT,
                images JSONB DEFAULT '[]'::jsonb,
                videos JSONB DEFAULT '[]'::jsonb,
                status VARCHAR(20) DEFAULT 'active',
                views INTEGER DEFAULT 0,
                clicks INTEGER DEFAULT 0,
                listing_type VARCHAR(50),
                property_type VARCHAR(50),
                subcategory VARCHAR(100),
                bedrooms INTEGER,
                bathrooms INTEGER,
                sqft INTEGER,
                mileage INTEGER,
                year INTEGER,
                show_phone BOOLEAN DEFAULT true,
                reserved_until TIMESTAMP,
                reserved_by UUID REFERENCES {SCHEMA}.users(id) ON DELETE SET NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        # Create listing_details table
        await conn.execute(f'''
            CREATE TABLE IF NOT EXISTS {SCHEMA}.listing_details (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                listing_id UUID REFERENCES {SCHEMA}.listings(id) ON DELETE CASCADE UNIQUE,
                details JSONB DEFAULT '{{}}'::jsonb,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        # Create messages table
        await conn.execute(f'''
            CREATE TABLE IF NOT EXISTS {SCHEMA}.messages (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                conversation_id VARCHAR(255) NOT NULL,
                sender_id UUID REFERENCES {SCHEMA}.users(id) ON DELETE CASCADE,
                receiver_id UUID REFERENCES {SCHEMA}.users(id) ON DELETE CASCADE,
                listing_id UUID REFERENCES {SCHEMA}.listings(id) ON DELETE CASCADE,
                message TEXT NOT NULL,
                read BOOLEAN DEFAULT FALSE,
                deleted_by UUID REFERENCES {SCHEMA}.users(id) ON DELETE SET NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        # Create user_ratings table
        await conn.execute(f'''
            CREATE TABLE IF NOT EXISTS {SCHEMA}.user_ratings (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                rated_user_id UUID REFERENCES {SCHEMA}.users(id) ON DELETE CASCADE,
                rater_user_id UUID REFERENCES {SCHEMA}.users(id) ON DELETE CASCADE,
                rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 10),
                comment TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(rated_user_id, rater_user_id)
            )
        ''')
        
        # Create orders table
        await conn.execute(f'''
            CREATE TABLE IF NOT EXISTS {SCHEMA}.orders (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                listing_id UUID REFERENCES {SCHEMA}.listings(id) ON DELETE CASCADE,
                customer_id UUID REFERENCES {SCHEMA}.users(id) ON DELETE CASCADE,
                business_owner_id UUID REFERENCES {SCHEMA}.users(id) ON DELETE CASCADE,
                order_data JSONB DEFAULT '{{}}'::jsonb,
                status VARCHAR(50) DEFAULT 'pending',
                total_amount DECIMAL(12, 2),
                notes TEXT,
                address TEXT,
                phone VARCHAR(50),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        # Create indexes
        await conn.execute(f'''
            CREATE INDEX IF NOT EXISTS idx_listings_category ON {SCHEMA}.listings(category_id);
            CREATE INDEX IF NOT EXISTS idx_listings_status ON {SCHEMA}.listings(status);
            CREATE INDEX IF NOT EXISTS idx_listings_location ON {SCHEMA}.listings(latitude, longitude);
            CREATE INDEX IF NOT EXISTS idx_listings_created ON {SCHEMA}.listings(created_at DESC);
            CREATE INDEX IF NOT EXISTS idx_messages_conversation ON {SCHEMA}.messages(conversation_id);
            CREATE INDEX IF NOT EXISTS idx_messages_sender ON {SCHEMA}.messages(sender_id);
            CREATE INDEX IF NOT EXISTS idx_messages_receiver ON {SCHEMA}.messages(receiver_id);
        ''')
        
        # Insert default categories
        categories = [
            ('Konut', 'konut', '🏠', '#3B82F6', 1),
            ('Araba', 'araba', '🚗', '#22C55E', 2),
            ('Beyaz Eşya', 'beyaz-esya', '🏠', '#06B6D4', 3),
            ('Elektronik', 'elektronik', '📱', '#8B5CF6', 4),
            ('Giyim', 'giyim', '👕', '#EC4899', 5),
            ('Mobilya', 'mobilya', '🪑', '#F97316', 6),
            ('İşletme', 'isletme', '🏢', '#10B981', 7),
            ('Personel Arayanlar', 'eleman-arayanlar', '💼', '#6366F1', 8),
            ('İş Arayanlar', 'is-arayanlar', '🔍', '#3B82F6', 9),
        ]
        
        for name, slug, icon, color, sort_order in categories:
            await conn.execute(f'''
                INSERT INTO {SCHEMA}.categories (name, slug, icon, color, sort_order)
                VALUES ($1, $2, $3, $4, $5)
                ON CONFLICT (slug) DO NOTHING
            ''', name, slug, icon, color, sort_order)
        
        # Create default users
        admin_email = 'orhanozan33@gmail.com'
        admin_password = '33333333'
        user_email = 'emir@gmail.com'
        user_password = '33333333'
        
        # Check and create admin
        admin_exists = await conn.fetchval(f'SELECT id FROM {SCHEMA}.users WHERE email = $1', admin_email)
        if not admin_exists:
            admin_hash = bcrypt.hashpw(admin_password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
            await conn.execute(f'''
                INSERT INTO {SCHEMA}.users (email, password_hash, display_name, role)
                VALUES ($1, $2, $3, $4)
            ''', admin_email, admin_hash, 'Admin', 'admin')
            print('✅ Default admin user created')
        
        # Check and create user
        user_exists = await conn.fetchval(f'SELECT id FROM {SCHEMA}.users WHERE email = $1', user_email)
        if not user_exists:
            user_hash = bcrypt.hashpw(user_password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
            await conn.execute(f'''
                INSERT INTO {SCHEMA}.users (email, password_hash, display_name, role)
                VALUES ($1, $2, $3, $4)
            ''', user_email, user_hash, 'Emir', 'user')
            print('✅ Default user created')
        
        print('✅ Database tables ready')

async def close_pool():
    global pool
    if pool:
        await pool.close()
