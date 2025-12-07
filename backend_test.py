#!/usr/bin/env python3
"""
Backend API Testing Suite for Mobile Marketplace App
Tests all authentication and listing endpoints
"""

import requests
import json
import sys
from datetime import datetime
import uuid

# Backend URL from frontend .env
BACKEND_URL = "https://mobile-site-sync.preview.emergentagent.com/api"

class BackendTester:
    def __init__(self):
        self.session = requests.Session()
        self.auth_token = None
        self.test_user_id = None
        self.test_listing_id = None
        self.results = {
            "passed": 0,
            "failed": 0,
            "errors": []
        }
    
    def log_result(self, test_name, success, message="", response=None):
        """Log test result"""
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status}: {test_name}")
        if message:
            print(f"   {message}")
        if response and not success:
            print(f"   Status: {response.status_code}")
            try:
                print(f"   Response: {response.json()}")
            except:
                print(f"   Response: {response.text}")
        
        if success:
            self.results["passed"] += 1
        else:
            self.results["failed"] += 1
            self.results["errors"].append(f"{test_name}: {message}")
        print()
    
    def test_register(self):
        """Test user registration"""
        print("🔐 Testing User Registration...")
        
        # Generate unique test data
        test_email = f"testuser_{uuid.uuid4().hex[:8]}@example.com"
        test_data = {
            "email": test_email,
            "password": "testpass123",
            "displayName": "Test User",
            "phone": "+1234567890"
        }
        
        try:
            response = self.session.post(f"{BACKEND_URL}/auth/register", json=test_data)
            
            if response.status_code == 200:
                data = response.json()
                if "token" in data and "id" in data:
                    self.auth_token = data["token"]
                    self.test_user_id = data["id"]
                    self.session.headers.update({"Authorization": f"Bearer {self.auth_token}"})
                    self.log_result("POST /api/auth/register", True, f"User registered successfully with ID: {self.test_user_id}")
                    return True
                else:
                    self.log_result("POST /api/auth/register", False, "Missing token or id in response", response)
            else:
                self.log_result("POST /api/auth/register", False, f"Registration failed", response)
        except Exception as e:
            self.log_result("POST /api/auth/register", False, f"Exception: {str(e)}")
        
        return False
    
    def test_login(self):
        """Test user login with existing test credentials"""
        print("🔑 Testing User Login...")
        
        login_data = {
            "email": "test@example.com",
            "password": "test123"
        }
        
        try:
            response = self.session.post(f"{BACKEND_URL}/auth/login", json=login_data)
            
            if response.status_code == 200:
                data = response.json()
                if "token" in data and "id" in data:
                    # Use this token for subsequent tests if registration failed
                    if not self.auth_token:
                        self.auth_token = data["token"]
                        self.test_user_id = data["id"]
                        self.session.headers.update({"Authorization": f"Bearer {self.auth_token}"})
                    self.log_result("POST /api/auth/login", True, f"Login successful for existing user")
                    return True
                else:
                    self.log_result("POST /api/auth/login", False, "Missing token or id in response", response)
            else:
                self.log_result("POST /api/auth/login", False, "Login failed", response)
        except Exception as e:
            self.log_result("POST /api/auth/login", False, f"Exception: {str(e)}")
        
        return False
    
    def test_get_me(self):
        """Test get current user info"""
        print("👤 Testing Get Current User...")
        
        if not self.auth_token:
            self.log_result("GET /api/auth/me", False, "No auth token available")
            return False
        
        try:
            response = self.session.get(f"{BACKEND_URL}/auth/me")
            
            if response.status_code == 200:
                data = response.json()
                if "id" in data and "email" in data:
                    self.log_result("GET /api/auth/me", True, f"User info retrieved: {data['email']}")
                    return True
                else:
                    self.log_result("GET /api/auth/me", False, "Missing required fields in response", response)
            else:
                self.log_result("GET /api/auth/me", False, "Failed to get user info", response)
        except Exception as e:
            self.log_result("GET /api/auth/me", False, f"Exception: {str(e)}")
        
        return False
    
    def test_categories(self):
        """Test get categories"""
        print("📂 Testing Categories...")
        
        try:
            response = self.session.get(f"{BACKEND_URL}/categories")
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list) and len(data) > 0:
                    # Check if categories have required fields
                    first_category = data[0]
                    if "slug" in first_category and "name" in first_category:
                        self.log_result("GET /api/categories", True, f"Retrieved {len(data)} categories")
                        return True
                    else:
                        self.log_result("GET /api/categories", False, "Categories missing required fields", response)
                else:
                    self.log_result("GET /api/categories", False, "No categories returned or invalid format", response)
            else:
                self.log_result("GET /api/categories", False, "Failed to get categories", response)
        except Exception as e:
            self.log_result("GET /api/categories", False, f"Exception: {str(e)}")
        
        return False
    
    def test_get_listings(self):
        """Test get all listings"""
        print("📋 Testing Get All Listings...")
        
        try:
            response = self.session.get(f"{BACKEND_URL}/listings")
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    self.log_result("GET /api/listings", True, f"Retrieved {len(data)} listings")
                    return True
                else:
                    self.log_result("GET /api/listings", False, "Invalid response format", response)
            else:
                self.log_result("GET /api/listings", False, "Failed to get listings", response)
        except Exception as e:
            self.log_result("GET /api/listings", False, f"Exception: {str(e)}")
        
        return False
    
    def test_get_listings_with_filters(self):
        """Test get listings with filters"""
        print("🔍 Testing Get Listings with Filters...")
        
        # Test category filter
        try:
            response = self.session.get(f"{BACKEND_URL}/listings?category=araba")
            if response.status_code == 200:
                self.log_result("GET /api/listings?category=araba", True, "Category filter working")
            else:
                self.log_result("GET /api/listings?category=araba", False, "Category filter failed", response)
        except Exception as e:
            self.log_result("GET /api/listings?category=araba", False, f"Exception: {str(e)}")
        
        # Test search filter
        try:
            response = self.session.get(f"{BACKEND_URL}/listings?search=test")
            if response.status_code == 200:
                self.log_result("GET /api/listings?search=test", True, "Search filter working")
            else:
                self.log_result("GET /api/listings?search=test", False, "Search filter failed", response)
        except Exception as e:
            self.log_result("GET /api/listings?search=test", False, f"Exception: {str(e)}")
    
    def test_create_listing(self):
        """Test create new listing"""
        print("➕ Testing Create Listing...")
        
        if not self.auth_token:
            self.log_result("POST /api/listings", False, "No auth token available")
            return False
        
        listing_data = {
            "category": "elektronik",
            "categoryName": "Elektronik",
            "categoryIcon": "📱",
            "categoryColor": "#8B5CF6",
            "title": "Test iPhone 15",
            "description": "Test listing for iPhone 15 in excellent condition",
            "price": 999.99,
            "latitude": 41.0082,
            "longitude": 28.9784,
            "address": "Test Address, Istanbul",
            "city": "Istanbul",
            "province": "Istanbul",
            "postalCode": "34000",
            "image": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCdABmX/9k=",
            "images": [],
            "videos": [],
            "showPhone": True
        }
        
        try:
            response = self.session.post(f"{BACKEND_URL}/listings", json=listing_data)
            
            if response.status_code == 200:
                data = response.json()
                if "id" in data:
                    self.test_listing_id = data["id"]
                    self.log_result("POST /api/listings", True, f"Listing created with ID: {self.test_listing_id}")
                    return True
                else:
                    self.log_result("POST /api/listings", False, "Missing id in response", response)
            else:
                self.log_result("POST /api/listings", False, "Failed to create listing", response)
        except Exception as e:
            self.log_result("POST /api/listings", False, f"Exception: {str(e)}")
        
        return False
    
    def test_get_listing_by_id(self):
        """Test get specific listing by ID"""
        print("🔍 Testing Get Listing by ID...")
        
        if not self.test_listing_id:
            # Try to get any existing listing first
            try:
                response = self.session.get(f"{BACKEND_URL}/listings")
                if response.status_code == 200:
                    listings = response.json()
                    if listings and len(listings) > 0:
                        self.test_listing_id = listings[0]["id"]
                    else:
                        self.log_result("GET /api/listings/{id}", False, "No listings available to test")
                        return False
            except:
                self.log_result("GET /api/listings/{id}", False, "Could not get listings to test")
                return False
        
        try:
            response = self.session.get(f"{BACKEND_URL}/listings/{self.test_listing_id}")
            
            if response.status_code == 200:
                data = response.json()
                if "id" in data and data["id"] == self.test_listing_id:
                    self.log_result("GET /api/listings/{id}", True, f"Retrieved listing: {data.get('title', 'No title')}")
                    return True
                else:
                    self.log_result("GET /api/listings/{id}", False, "Invalid listing data", response)
            else:
                self.log_result("GET /api/listings/{id}", False, "Failed to get listing", response)
        except Exception as e:
            self.log_result("GET /api/listings/{id}", False, f"Exception: {str(e)}")
        
        return False
    
    def test_get_my_listings(self):
        """Test get current user's listings"""
        print("👤 Testing Get My Listings...")
        
        if not self.auth_token:
            self.log_result("GET /api/listings/user/my-listings", False, "No auth token available")
            return False
        
        try:
            response = self.session.get(f"{BACKEND_URL}/listings/user/my-listings")
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    self.log_result("GET /api/listings/user/my-listings", True, f"Retrieved {len(data)} user listings")
                    return True
                else:
                    self.log_result("GET /api/listings/user/my-listings", False, "Invalid response format", response)
            else:
                self.log_result("GET /api/listings/user/my-listings", False, "Failed to get user listings", response)
        except Exception as e:
            self.log_result("GET /api/listings/user/my-listings", False, f"Exception: {str(e)}")
        
        return False
    
    def run_all_tests(self):
        """Run all backend tests"""
        print("🚀 Starting Backend API Tests...")
        print(f"Backend URL: {BACKEND_URL}")
        print("=" * 60)
        
        # Authentication Tests
        self.test_register()
        self.test_login()
        self.test_get_me()
        
        # Categories Test
        self.test_categories()
        
        # Listings Tests
        self.test_get_listings()
        self.test_get_listings_with_filters()
        self.test_create_listing()
        self.test_get_listing_by_id()
        self.test_get_my_listings()
        
        # Summary
        print("=" * 60)
        print("📊 TEST SUMMARY")
        print(f"✅ Passed: {self.results['passed']}")
        print(f"❌ Failed: {self.results['failed']}")
        print(f"📈 Success Rate: {(self.results['passed'] / (self.results['passed'] + self.results['failed']) * 100):.1f}%")
        
        if self.results['errors']:
            print("\n🚨 FAILED TESTS:")
            for error in self.results['errors']:
                print(f"   • {error}")
        
        return self.results['failed'] == 0

if __name__ == "__main__":
    tester = BackendTester()
    success = tester.run_all_tests()
    sys.exit(0 if success else 1)