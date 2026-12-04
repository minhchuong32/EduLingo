# Task Checklist - Real-Time Notifications

## Infrastructure & Configuration
- [x] Add Redis service to `BackEnd/docker-compose.yml`
- [x] Install npm dependencies in `BackEnd` (`socket.io`, `redis`)
- [x] Install npm dependencies in `FrontEnd` (`socket.io-client`)

## Backend Implementation
- [x] Create `BackEnd/src/utils/notificationConstants.js`
- [x] Create `BackEnd/src/config/redisClient.js`
- [x] Create `BackEnd/src/services/redisStreamService.js`
- [x] Create `BackEnd/src/models/Notification.js`
- [x] Create `BackEnd/src/services/socketService.js`
- [x] Implement query/update logic in `BackEnd/src/services/notificationService.js`
- [x] Implement controllers in `BackEnd/src/controllers/notificationController.js`
- [x] Register notification routes in `BackEnd/src/routes/api.js`
- [x] Integrate Socket.io & start Redis consumer loop in `BackEnd/src/main.js`

## Event Triggers
- [x] Publish `COURSE_PURCHASE_SUCCESS` stream event in `BackEnd/src/services/orderService.js`
- [x] Publish `POST_COMMENTED` stream event in `BackEnd/src/controllers/communityController.js`

## Frontend Implementation
- [x] Create notification hook `FrontEnd/src/hooks/useNotifications.js`
- [x] Create Tailwind styled dropdown `FrontEnd/src/components/layout/User/components/NotificationDropdown.jsx`
- [x] Integrate dropdown & unread badge count in `FrontEnd/src/components/layout/User/Header.jsx`

## Verification & Testing
- [ ] Spin up Docker Compose and check running containers
- [ ] Test purchase success notification flow
- [ ] Test post comment notification flow
- [ ] Test auto-read on open and 30-day window filter
