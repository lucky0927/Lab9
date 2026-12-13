# Campus Lost & Found (`CampusLostAndFound`)

A React Native (Expo) mobile application built for **Practical Tutorial 09: Cloud Databases in React Native** using **Firebase Cloud Firestore** and the **Firebase Modular Web SDK**.

## What Was Built

- **Firebase & Cloud Firestore Integration (`config/firebaseConfig.ts`)**: Connected the Expo app to Firebase using the Modular Web SDK (`initializeApp`, `getFirestore`) so it works directly in Expo Go without custom native builds.
- **Firestore CRUD Service (`services/itemService.ts`)**: Implemented modular database operations against the `lost_items` collection:
  - **Create (`addItem`)**: Saves lost/found notices with trimmed fields and a `serverTimestamp()`.
  - **Read Real-Time (`subscribeToItems`)**: Subscribes to live Firestore updates ordered by `createdAt` descending via `onSnapshot`.
  - **Update (`updateItem`, `toggleItemStatus`)**: Supports full notice editing and one-tap toggling between `"Lost"` and `"Found"` statuses.
  - **Delete (`deleteItem`)**: Permanently removes a document from Firestore.
- **Navigation Layout (`src/app/_layout.tsx`)**: Configured Expo Router `Stack` with `headerShown: false` to display the custom dashboard header.
- **Lost & Found UI (`src/app/index.tsx`)**:
  - Fixed top dashboard with title, live sync subtitle, `+ Post` button, live `Lost Items` / `Found Items` summary cards, and `All` / `Lost` / `Found` filter chips.
  - Scrollable real-time `FlatList` feed with status badges, location and contact rows, `Mark as Found` / `Mark as Lost` toggle, edit button, and delete confirmation alert (`Delete Notice`).
  - Slide-up bottom modal (`Post New Notice` / `Edit Notice`) with red/green status selector, validation, and loading indicator.
- **Output Screenshots (`Output_Screens/`)**: Directory prepared for saving application and Firestore Console screenshots for submission.

## Running the Project

```bash
npm install
npx expo start
```
