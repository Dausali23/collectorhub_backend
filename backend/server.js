const express = require('express');
const admin = require('firebase-admin');
const cors = require('cors');

// Initialize Firebase Admin with service account
// Note: You'll need to download your service account key from Firebase Console
// Project settings > Service accounts > Generate new private key
let serviceAccount;
try {
  serviceAccount = require('./serviceAccountKey.json');
} catch (error) {
  console.error('Service account key not found. Please download it from Firebase Console');
  console.error('See instructions in the README.md file');
}

// Initialize Firebase Admin SDK if we have the service account
if (serviceAccount) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const app = express();
app.use(cors());
app.use(express.json());

// Add request logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

// Middleware to check if Firebase Admin SDK is initialized
const checkAdminSDK = (req, res, next) => {
  if (!serviceAccount) {
    return res.status(500).json({ 
      error: 'Firebase Admin SDK not initialized. Missing serviceAccountKey.json' 
    });
  }
  next();
};

// Root endpoint
app.get('/', (req, res) => {
  res.json({ message: 'Admin API is running' });
});

// Test endpoint to check server connectivity
app.get('/test', (req, res) => {
  res.json({ 
    message: 'Server is reachable',
    timestamp: new Date().toISOString(),
    adminInitialized: !!serviceAccount
  });
});

// Create user endpoint
app.post('/api/users', checkAdminSDK, async (req, res) => {
  try {
    const { email, password, displayName, role, phoneNumber } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    
    // Create user in Firebase Auth
    const userRecord = await admin.auth().createUser({
      email,
      password,
      displayName
    });
    
    // Store additional data in Firestore
    await admin.firestore().collection('users').doc(userRecord.uid).set({
      email,
      displayName,
      role: role || 'buyer',
      phoneNumber,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });
    
    res.status(201).json({ 
      success: true,
      user: {
        uid: userRecord.uid,
        email: userRecord.email,
        displayName: userRecord.displayName
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get user endpoint
app.get('/api/users/:uid', checkAdminSDK, async (req, res) => {
  try {
    const { uid } = req.params;
    
    // Get user from Firebase Auth
    const userRecord = await admin.auth().getUser(uid);
    
    // Get additional data from Firestore
    const userDoc = await admin.firestore().collection('users').doc(uid).get();
    const userData = userDoc.exists ? userDoc.data() : {};
    
    res.json({
      success: true,
      user: {
        ...userRecord.toJSON(),
        ...userData
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update user endpoint
app.put('/api/users/:uid', checkAdminSDK, async (req, res) => {
  try {
    const { uid } = req.params;
    const { displayName, password, role, phoneNumber } = req.body;
    
    // Update auth data
    const authUpdate = {};
    if (displayName) authUpdate.displayName = displayName;
    if (password) authUpdate.password = password;
    
    if (Object.keys(authUpdate).length > 0) {
      await admin.auth().updateUser(uid, authUpdate);
    }
    
    // Update Firestore data
    const firestoreUpdate = {};
    if (displayName) firestoreUpdate.displayName = displayName;
    if (role) firestoreUpdate.role = role;
    if (phoneNumber) firestoreUpdate.phoneNumber = phoneNumber;
    
    if (Object.keys(firestoreUpdate).length > 0) {
      await admin.firestore().collection('users').doc(uid).update(firestoreUpdate);
    }
    
    // Get updated user
    const updatedUser = await admin.auth().getUser(uid);
    
    res.json({
      success: true,
      user: {
        uid: updatedUser.uid,
        email: updatedUser.email,
        displayName: updatedUser.displayName
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete user endpoint
app.delete('/api/users/:uid', checkAdminSDK, async (req, res) => {
  try {
    const { uid } = req.params;
    
    // Delete user from Firebase Auth
    await admin.auth().deleteUser(uid);
    
    // Delete user document from Firestore
    await admin.firestore().collection('users').doc(uid).delete();
    
    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all users
app.get('/api/users', checkAdminSDK, async (req, res) => {
  try {
    // Get 1000 users max (you might want to add pagination)
    const listUsersResult = await admin.auth().listUsers(1000);
    const users = listUsersResult.users.map(user => user.toJSON());
    
    res.json({
      success: true,
      users
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Run server locally
const PORT = process.env.PORT || 3002;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Server also accessible on http://0.0.0.0:${PORT}`);
  if (!serviceAccount) {
    console.error('\x1b[31m%s\x1b[0m', 'WARNING: serviceAccountKey.json not found');
    console.error('\x1b[31m%s\x1b[0m', 'Download your Firebase service account key and save it as serviceAccountKey.json');
  }
}); 