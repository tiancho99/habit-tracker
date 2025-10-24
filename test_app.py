
#!/usr/bin/env python3
"""
Simple test script to validate the Habit Tracker application setup
Run this after deployment to verify all components are working
"""

import requests
import json
import sys
from datetime import datetime

def test_backend_health():
    """Test if backend is responding"""
    try:
        response = requests.get("http://localhost:8000/docs", timeout=5)
        if response.status_code == 200:
            print("✅ Backend API is responding")
            return True
        else:
            print(f"❌ Backend API returned status {response.status_code}")
            return False
    except requests.exceptions.RequestException as e:
        print(f"❌ Backend API is not accessible: {e}")
        return False

def test_frontend_health():
    """Test if frontend is responding"""
    try:
        response = requests.get("http://localhost:5173", timeout=5)
        if response.status_code == 200:
            print("✅ Frontend is responding")
            return True
        else:
            print(f"❌ Frontend returned status {response.status_code}")
            return False
    except requests.exceptions.RequestException as e:
        print(f"❌ Frontend is not accessible: {e}")
        return False

def test_api_endpoints():
    """Test key API endpoints"""
    endpoints = [
        "/api/v1/login/access-token",
        "/api/v1/goals/", 
        "/api/v1/goal-categories/",
        "/api/v1/habit-completions/",
        "/api/v1/dashboard/statistics"
    ]
    
    print("\n🧪 Testing API endpoints:")
    for endpoint in endpoints:
        try:
            response = requests.get(f"http://localhost:8000{endpoint}", timeout=5)
            if response.status_code in [200, 401, 422]:  # 401/422 expected for protected routes
                print(f"✅ {endpoint} - Endpoint accessible")
            else:
                print(f"❌ {endpoint} - Unexpected status {response.status_code}")
        except requests.exceptions.RequestException as e:
            print(f"❌ {endpoint} - Not accessible: {e}")

def main():
    """Run all tests"""
    print("🎯 Habit Tracker Application Test")
    print("================================")
    
    all_tests_passed = True
    
    # Test backend
    if not test_backend_health():
        all_tests_passed = False
    
    # Test frontend  
    if not test_frontend_health():
        all_tests_passed = False
    
    # Test API endpoints
    test_api_endpoints()
    
    # Summary
    print("\n📊 Test Summary:")
    if all_tests_passed:
        print("✅ Core services are running successfully!")
        print("\n🚀 Next steps:")
        print("1. Visit http://localhost:5173 to access the application")
        print("2. Register a new account or login with admin credentials")
        print("3. Create your first habit and start tracking!")
    else:
        print("❌ Some services are not responding correctly")
        print("Please check the deployment logs: docker compose logs")
        sys.exit(1)

if __name__ == "__main__":
    main()
