# Walkthrough - Real-Time Notifications

We have successfully implemented the real-time notification feature using **Redis Streams** for async event streaming, **Socket.IO** for WebSocket delivery, and a custom **React + Tailwind CSS** UI dropdown in the user navigation header.

---

## What was Changed

### 1. Docker & Infrastructure Setup
- Added a `redis:alpine` container configuration to [docker-compose.yml](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/docker-compose.yml) to serve as our messaging backend.
- Installed backend dependencies (`socket.io`, `redis` client) and frontend dependencies (`socket.io-client`).

### 2. Backend Logic
- **Constants**: Created [notificationConstants.js](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/src/utils/notificationConstants.js) defining the categories, event types, status, and actions.
- **Model**: Created [Notification.js](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/src/models/Notification.js) mongoose schema with fields for `recipientId`, `category`, `eventType`, `payload`, and `actions` (navigation targets), with database performance indexes.
- **Redis Connection**: Created [redisClient.js](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/src/config/redisClient.js) to initialize connections with default/environment variables.
- **Redis Streams Consumer**: Created [redisStreamService.js](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/src/services/redisStreamService.js) implementing group creation, event publishing, and continuous stream checking. Event processing is designed using the **Strategy Pattern** to keep event type parsing decoupled and easy to extend. Handled events are saved as DB notifications and pushed through WebSockets.
- **Socket.IO Gateway**: Created [socketService.js](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/src/services/socketService.js) which authenticates connecting sockets using the standard `jwt` cookie, joins private user-specific rooms (`user:<userId>`), and pushes updates.
- **Services & Controllers**: Extended [notificationService.js](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/src/services/notificationService.js) and [notificationController.js](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/src/controllers/notificationController.js) with 30-day historical filter query logic, count queries, individual reads, and "mark all as read" API handlers.
- **Router Integration**: Registered endpoints under `/api/v1` in [api.js](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/src/routes/api.js).
- **Hooks**: Initialized sockets and consumers inside [main.js](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/src/main.js).

### 3. Decoupled Event Triggers
- **Course Purchases**: Modified `processPayment` in [orderService.js](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/src/services/orderService.js) to publish a `COURSE_PURCHASE_SUCCESS` event to the Redis Stream.
- **Post Comments**: Modified `createComment` in [communityController.js](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/src/controllers/communityController.js) to publish a `POST_COMMENTED` event to the Redis Stream if the commenter is not the post author.

### 4. Frontend Integration
- **API service**: Created [notification.service.js](file:///c:/school/cnpmm/LearningEnglishFullStack/FrontEnd/src/services/notification.service.js) mapping API requests.
- **React Hook**: Created [useNotifications.js](file:///c:/school/cnpmm/LearningEnglishFullStack/FrontEnd/src/hooks/useNotifications.js) that manages the user's Socket.IO socket connections (establishing/tearing down based on auth status), fetches initial histories, increments counts, and prepends real-time notifications to the top of the feed list.
- **Bell Dropdown UI**: Created [NotificationDropdown.jsx](file:///c:/school/cnpmm/LearningEnglishFullStack/FrontEnd/src/components/layout/User/components/NotificationDropdown.jsx) styled with Tailwind CSS containing notification lists, custom category icons, navigation routes, and trigger functions.
- **Layout Integration**: Mounted the dropdown and hooks inside [Header.jsx](file:///c:/school/cnpmm/LearningEnglishFullStack/FrontEnd/src/components/layout/User/Header.jsx).

---

## Verification & Testing Instructions

Since you opted to run the environment locally, here are the step-by-step commands and procedures to test the implementation:

### Step 1: Start Redis
Start all backend services including MongoDB and Redis:
```bash
cd BackEnd
docker-compose up -d
```
Verify that the `redis_notifications` container is running alongside `mongodb_auth`.

### Step 2: Boot Servers
Ensure all dependencies are clean and start backend and frontend servers:
* **Backend**:
  ```bash
  cd BackEnd
  npm install
  npm run dev
  ```
  *(Check console logs to confirm `Connected to Redis successfully` and `Started Redis Stream consumer group notification-group` are printed).*
* **Frontend**:
  ```bash
  cd FrontEnd
  npm install
  npm run dev
  ```

### Step 3: Test Notification Flows

#### Scenario A: Course Purchase Success
1. Log in to the Frontend.
2. Select a course and proceed with payment (simulation callback).
3. Upon checkout success, verify that:
   - A real-time toast alert is received.
   - The unread badge on the Bell Icon increments by 1.
   - Clicking the Bell Icon opens the dropdown, displaying the `"Mua khóa học thành công"` notification at the top of the list.
   - Upon dropdown opening, the unread badge resets to `0` and a `PATCH /api/notifications/read-all` network call is made.
   - Clicking the notification navigates you to `/my-courses`.

#### Scenario B: Post Comments
1. Open two browser sessions (e.g. standard and incognito window).
2. Log in as **User A** on Browser 1.
3. Log in as **User B** on Browser 2.
4. On Browser 2, **User B** publishes a community post.
5. On Browser 1, **User A** comments on **User B**'s post.
6. Check Browser 2 (**User B**):
   - Verify that **User B** receives a real-time notification alert.
   - Open the Bell dropdown and check that the `"Bình luận mới"` message is prepended to the top of the list.
   - Click the comment notification and verify you are navigated to `/community?postId=...`.
7. Check Browser 1 (**User A**):
   - Confirm **User A** receives NO notification (prevents self-notification).
