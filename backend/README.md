# Firebase Admin Backend

This is a Node.js backend server that uses Firebase Admin SDK to manage users in your Firebase project.

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Download Firebase Service Account Key

1. Go to the [Firebase Console](https://console.firebase.google.com/)
2. Select your project
3. Go to Project Settings > Service accounts
4. Click "Generate new private key"
5. Save the JSON file as `serviceAccountKey.json` in this directory

### 3. Start the Server

```bash
node server.js
```

The server will run on http://localhost:3002 by default.

## API Endpoints

### User Management

#### Create User
- **URL**: `POST /api/users`
- **Body**:
  ```json
  {
    "email": "user@example.com",
    "password": "password123",
    "displayName": "User Name",
    "role": "buyer",
    "phoneNumber": "+1234567890"
  }
  ```

#### Get All Users
- **URL**: `GET /api/users`

#### Get User
- **URL**: `GET /api/users/:uid`

#### Update User
- **URL**: `PUT /api/users/:uid`
- **Body**:
  ```json
  {
    "displayName": "New Name",
    "password": "newpassword123",
    "role": "seller",
    "phoneNumber": "+1987654321"
  }
  ```

#### Delete User
- **URL**: `DELETE /api/users/:uid`

## Notes

- This server should be run locally for development purposes only
- For production, consider using Firebase Cloud Functions
- The server requires the Firebase Admin SDK service account key, which should be kept secure 