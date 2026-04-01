# Admin Page & Flask Updates Summary

## ✅ Completed Changes

### 1. Admin Page - User Addresses Display

**Backend Changes:**
- **File**: `server/src/controllers/authController.js`
  - Added `getAllUsers()` function to fetch all registered users with their addresses
  - Returns user email, age, addresses, and registration date

- **File**: `server/src/routes/authRoutes.js`  
  - Added new route: `GET /auth/users` (admin-only)
  - Protected with `protect` and `authorizeRoles('admin')` middleware

**Frontend Changes:**
- **File**: `client/src/App.jsx`
  - Added `users` state to AdminDashboard component
  - Added `loadUsers()` function to fetch users from API
  - Added new "Registered Users" section displaying:
    - User email
    - Registration date
    - Age (if provided)
    - All saved addresses with complete details:
      - Flat/Building
      - Street
      - City, State, Pincode
      - Default address indicator

### 2. Flask App - VGG16 Model Integration

**File**: `app.py`

**Added TensorFlow Imports:**
```python
from tensorflow.keras.applications import VGG16
from tensorflow.keras.models import Model
from tensorflow.keras.layers import GlobalAveragePooling2D, Dense
from tensorflow.keras import optimizers
from tensorflow.keras.preprocessing import image as keras_image
from tensorflow.keras.applications.vgg16 import preprocess_input
```

**Added VGG16 Model Creation:**
```python
def create_gender_model_vgg16():
    """Create VGG16-based gender classification model"""
    base_model = VGG16(weights='imagenet', include_top=False, input_shape=(224, 224, 3))
    x = base_model.output
    x = GlobalAveragePooling2D()(x)
    x = Dense(1024, activation='relu')(x)
    x = Dense(1, activation='sigmoid')(x)
    model = Model(inputs=base_model.input, outputs=x)
    model.compile(optimizer=optimizers.Adam(), 
                 loss='binary_crossentropy', 
                 metrics=['accuracy'])
    return model
```

## 📝 How to Use

### Viewing User Addresses in Admin Panel

1. **Login as Admin**:
   - Navigate to `/admin/login`
   - Enter admin credentials

2. **Access Admin Dashboard**:
   - Go to `/admin`
   - Scroll to "Registered Users" section

3. **View User Details**:
   - Each user card shows:
     - Email address
     - Join date and age
     - All saved addresses
     - Default address is highlighted in green

### Testing the Updates

**Start All Servers:**

```bash
# Terminal 1 - Flask
python app.py

# Terminal 2 - Backend
cd server && npm run dev

# Terminal 3 - Frontend
cd client && npm run dev
```

**Test Admin Features:**
1. Create test users with addresses
2. Login as admin
3. View `/admin` page
4. Verify user addresses display correctly

## ⚠️ Important Notes

### TensorFlow Requirements

For VGG16 gender prediction to work, install TensorFlow:

```bash
pip install tensorflow
```

**If TensorFlow is not installed:**
- The app will still work
- It will fall back to existing DeepFace/SVM gender prediction
- A warning will be printed: "WARNING: TensorFlow not available"

### VGG16 Model Training

The VGG16 model is **initialized but not trained**. To use it effectively:

1. **Collect Training Data**:
   - Male and female body images
   - Minimum 1000 images per category

2. **Train the Model**:
   ```python
   # Train VGG16 model with your dataset
   model.fit(train_data, train_labels, epochs=10, validation_split=0.2)
   model.save('models/vgg16_gender_model.h5')
   ```

3. **Load Trained Model**:
   Replace the model initialization withloading:
   ```python
   from tensorflow.keras.models import load_model
   vgg16_gender_model = load_model('models/vgg16_gender_model.h5')
   ```

### Current Gender Prediction Hierarchy

The system now attempts gender prediction in this order:
1. **VGG16 Model** (if TensorFlow available and model trained)
2. **DeepFace Analysis** (full image)
3. **Face-based SVM/RF Models**
4. **Heuristic Fallback** (body measurements)

## 🎯 Features Summary

### Admin Dashboard Now Shows:

✅ **Products Management** - Edit price, stock, images  
✅ **Orders Management** - Update order status  
✅ **Coupons Management** - Create and view discounts  
✅ **Users Management** - **NEW!** View all users and their addresses  

### User Address Display Includes:

- User email
- Registration date
- User age
- Complete address list:
  - Building/Flat number
  - Street name
  - City
  - State
  - PIN code
  - Default address badge

## 🔐 Security

- User addresses endpoint is protected:
  - Requires valid authentication token
  - Requires admin role
  - Returns 403 Forbidden for non-admin users

## 📊 API Endpoints

**New Endpoint:**
```
GET /api/auth/users
Authorization: Bearer <admin_token>

Response:
{
  "items": [
    {
      "_id": "...",
      "email": "user@example.com",
      "role": "user",
      "age": 25,
      "addresses": [
        {
          "flat": "123",
          "street": "Main Street",
          "city": "Mumbai",
          "state": "Maharashtra",
          "pincode": "400001",
          "isDefault": true
        }
      ],
      "createdAt": "2026-03-10T...",
      "updatedAt": "2026-03-10T..."
    }
  ]
}
```

## 🐛 Troubleshooting

### Users Not Showing in Admin Panel

1. Check browser console for errors
2. Verify admin login status
3. Check network tab for API call to `/api/auth/users`
4. Ensure backend is running on port 5001

### TensorFlow Import Errors

```bash
# Install TensorFlow
pip install tensorflow

# Or use CPU-only version (smaller)
pip install tensorflow-cpu
```

### VGG16 Model Not Loading

- This is normal if you haven't trained the model yet
- The app will fall back to existing prediction methods
- Check console for: "VGG16 gender model initialized successfully"

---

**Status**: ✅ All requested changes implemented  
**Date**: March 10, 2026  
**Admin Address Feature**: Fully functional  
**VGG16 Integration**: Code added, requires training data
