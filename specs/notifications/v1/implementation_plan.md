# Implementation Plan - Real-Time Notification Feature (with Redis Streams)

This plan outlines the design and implementation details for the real-time notification feature. The system will use **Redis Streams** for asynchronous event propagation and decoupling, **Socket.IO** for real-time WebSocket communication, and save notification state in MongoDB.

---

## User Review Required

> [!IMPORTANT]
> **Redis Integration**
> - We will add a Redis service to `BackEnd/docker-compose.yml` on port `6379`.
> - We will install the official `redis` client package in the backend to interact with Redis Streams.
> - We will implement a publisher helper and a consumer group listener running in the backend process to process incoming notification events.

---

## Proposed Changes

### Docker Infrastructure

#### [MODIFY] [docker-compose.yml](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/docker-compose.yml)
- Add the Redis service definition:
  ```yaml
    redis:
      image: redis:alpine
      container_name: redis_notifications
      restart: always
      ports:
        - "6379:6379"
      volumes:
        - redis_data:/data
  ```
- Add `redis_data` to the root-level `volumes` list.

---

### Backend (Express + MongoDB + Socket.IO + Redis Streams)

#### [MODIFY] [package.json](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/package.json)
- Add dependencies:
  - `socket.io`
  - `redis` (for Redis Streams publishing and consuming)

#### [NEW] [notificationConstants.js](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/src/utils/notificationConstants.js)
- Define constants and enums used across the backend and model files:
  ```javascript
  const NOTIFICATION_CATEGORIES = {
    COURSE: 'COURSE',
    COMMENT: 'COMMENT'
  };

  const NOTIFICATION_EVENT_TYPES = {
    COURSE_PURCHASE_SUCCESS: 'COURSE_PURCHASE_SUCCESS',
    POST_COMMENTED: 'POST_COMMENTED'
  };

  const NOTIFICATION_STATUS = {
    UNREAD: 'UNREAD',
    READ: 'READ'
  };

  const NOTIFICATION_PRIORITIES = {
    NORMAL: 'NORMAL',
    HIGH: 'HIGH'
  };

  const NOTIFICATION_ACTION_TYPES = {
    NAVIGATE: 'NAVIGATE'
  };

  module.exports = {
    NOTIFICATION_CATEGORIES,
    NOTIFICATION_EVENT_TYPES,
    NOTIFICATION_STATUS,
    NOTIFICATION_PRIORITIES,
    NOTIFICATION_ACTION_TYPES
  };
  ```

#### [NEW] [redisClient.js](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/src/config/redisClient.js)
- Initialize and export a global Redis client connection using standard environment variables (`REDIS_URL` or `localhost:6379` default).

#### [NEW] [redisStreamService.js](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/src/services/redisStreamService.js)
- Implement `publishEvent(streamName, eventData)`:
  - Publishes an event payload onto a Redis Stream (e.g., `mystream:notifications`) using `XADD`.
- Implement `startStreamConsumer(streamName, groupName, consumerName)`:
  - Prepares the consumer group using `XGROUP CREATE` (if not already existing).
  - Listens continuously in a loop using `XREADGROUP` to receive new events.
  - On processing an event, delegates it to the notification generation logic and acknowledges it using `XACK`.

#### [NEW] [Notification.js](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/src/models/Notification.js)
- Define the MongoDB schema for storing notifications using the constants:
  ```javascript
  const mongoose = require('mongoose');
  const { 
    NOTIFICATION_CATEGORIES, 
    NOTIFICATION_EVENT_TYPES, 
    NOTIFICATION_STATUS, 
    NOTIFICATION_PRIORITIES,
    NOTIFICATION_ACTION_TYPES 
  } = require('../utils/notificationConstants');

  const notificationSchema = new mongoose.Schema({
    recipientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    category: { 
      type: String, 
      enum: Object.values(NOTIFICATION_CATEGORIES), 
      required: true 
    },
    eventType: { 
      type: String, 
      enum: Object.values(NOTIFICATION_EVENT_TYPES), 
      required: true 
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    status: { 
      type: String, 
      enum: Object.values(NOTIFICATION_STATUS), 
      default: NOTIFICATION_STATUS.UNREAD 
    },
    priority: { 
      type: String, 
      enum: Object.values(NOTIFICATION_PRIORITIES), 
      default: NOTIFICATION_PRIORITIES.NORMAL 
    },
    payload: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    actions: [
      {
        label: { type: String, required: true },
        actionType: { 
          type: String, 
          enum: Object.values(NOTIFICATION_ACTION_TYPES), 
          default: NOTIFICATION_ACTION_TYPES.NAVIGATE 
        },
        target: { type: String, required: true }
      }
    ],
    readAt: { type: Date, default: null }
  }, { timestamps: true });
  ```
- Add indexes:
  - `db.notifications.createIndex({ recipientId: 1, createdAt: -1 })`
  - `db.notifications.createIndex({ recipientId: 1, status: 1 })`

#### [NEW] [socketService.js](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/src/services/socketService.js)
- Initialize Socket.IO server, bound to the Express HTTP server.
- Extract user information from incoming socket handshakes (JWT token).
- Let authenticated users join a private room matching their `userId` (e.g. `user:<userId>`).
- Implement helper method to push a real-time event to a user: `io.to('user:<recipientId>').emit('notification', data)`.

#### [MODIFY] [notificationService.js](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/src/services/notificationService.js)
- Add methods:
  - `saveAndEmitNotification(recipientId, category, eventType, title, message, payload, actions)`: Saves to MongoDB, then pushes the notification in real-time via Socket.IO helper.
  - `getUserNotifications(userId)`: Retrieves historical notifications from **the last 30 days** (i.e. `createdAt >= now - 30 days`), ordered by `createdAt: -1`.
  - `getUnreadCount(userId)`: Counts unread notifications.
  - `markAsRead(notificationId, userId)`: Updates status to `READ` and sets `readAt`.
  - `markAllAsRead(userId)`: Marks all notifications of the user as read.

#### [MODIFY] [notificationController.js](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/src/controllers/notificationController.js)
- Bind controller routes to return JSON responses for:
  - `GET /api/notifications` (applies the 30-day filter filter via the service)
  - `GET /api/notifications/unread-count`
  - `PATCH /api/notifications/:id/read`
  - `PATCH /api/notifications/read-all`

#### [MODIFY] [api.js](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/src/routes/api.js)
- Add the routes mapping to `notificationController` methods (wrapped under user roles/authentication where needed).

#### [MODIFY] [main.js](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/src/main.js)
- Setup Socket.IO on the Express server instance.
- Initialize Redis client and start the Redis Streams consumer group loop on server boot.

#### [MODIFY] [orderService.js](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/src/services/orderService.js)
- Inside `processPayment`, when payment status is `"success"`, publish a `COURSE_PURCHASE_SUCCESS` event to the Redis Stream containing recipient, course name, and ID.

#### [MODIFY] [communityController.js](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/src/controllers/communityController.js)
- Inside `createComment`, after saving the comment, fetch `post.author`. If the commenter is not the post author, publish a `POST_COMMENTED` event to the Redis Stream containing post owner, comment author, and post details.

---

### Frontend (React + Tailwind CSS)

#### [MODIFY] [package.json](file:///c:/school/cnpmm/LearningEnglishFullStack/FrontEnd/package.json)
- Add `socket.io-client` to `dependencies`.

#### [NEW] [useNotifications.js](file:///c:/school/cnpmm/LearningEnglishFullStack/FrontEnd/src/hooks/useNotifications.js) (or notification hook)
- Setup client-side socket connection on login, clean it up on logout.
- Fetch initial history list (last 30 days) and unread count from API.
- Listen for `notification` WebSocket event:
  - Display standard toast alert.
  - Increment unread count.
  - **Prepend to history**: Add the new notification to the **very top** (beginning) of the notifications list state array to ensure it is immediately displayed as the newest item.
- Expose status management operations (mark as read/mark all as read).

#### [NEW] [NotificationDropdown.jsx](file:///c:/school/cnpmm/LearningEnglishFullStack/FrontEnd/src/components/layout/User/components/NotificationDropdown.jsx)
- Responsive popover styled with Tailwind CSS.
- Renders list of notifications with custom category icons (e.g. ShoppingCart/Book for Course Purchase, MessageSquare for Comments).
- Visual status indicators (unread indicator, font weight, background highlight).
- **Auto-Read on Open**: When the user clicks the Bell icon to open the dropdown, immediately send a request to `PATCH /api/notifications/read-all` to mark all notifications as read and clear the unread badge.
- **Handling Actions**:
  - The notification list items will render a clickable container. If the item has `actions` (like `NAVIGATE`), clicking the notification (or the action button) triggers a redirect to the action's `target` (using React Router's `navigate(action.target)`).
  - For `POST_COMMENTED` events, navigating to `/community?postId=...` will trigger a scroll/highlight behavior in the community component.

#### [MODIFY] [Header.jsx](file:///c:/school/cnpmm/LearningEnglishFullStack/FrontEnd/src/components/layout/User/Header.jsx)
- Integrate dynamic `<NotificationDropdown />` inside the Header menu replacing the static Bell icon.
- Bind notification unread badge count to the UI dynamically.
- When opening the dropdown, trigger the auto-read function.

---

## Verification Plan

### Automated Tests
- Run validation queries to fetch notifications from Mongoose and confirm that Redis stream writes/reads succeed.

### Manual Verification
1. **Docker check**: Start backend services using `docker-compose up -d` and verify Redis container is running successfully.
2. **Purchase verification**: Purchase a course, ensure event is put on Redis Stream, processed, saved, and delivered to the UI in real-time.
3. **Comment verification**: Log in as User A and User B. User A comments on User B's post. Ensure User B gets Socket.IO alert instantly.
4. **Auto-Read verification**: With unread notifications showing in the badge count, click the Bell icon. Verify that the badge count immediately disappears/resets to 0, and a network call is dispatched to `PATCH /api/notifications/read-all`.
5. **30-Day Window verification**: Seed/create a notification with a `createdAt` date from 40 days ago, and another from 5 days ago. Open the notifications dropdown and verify only the notification from 5 days ago is returned.
6. **Chronological Prepend verification**: With the Bell dropdown open or closed, trigger a new notification. Ensure that when it is received by the client, it is prepended at the top of the history feed list.
7. **Action/Navigation verification**: Click on a purchase notification, check it redirects to `/my-courses`. Click on a comment notification, check it redirects to `/community?postId=...` and focuses the post.
