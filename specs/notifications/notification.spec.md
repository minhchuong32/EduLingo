# Notification Spec

## Scope
Real-time notifications for:
1. Course purchase success (sent to the buying user)
2. Course student registration (sent to the teacher)
3. Post comment notifications

## System
- Redis Streams publishes notification events
- Backend consumer turns events into MongoDB notifications
- Socket.IO pushes live updates to the recipient
- Frontend shows unread count, dropdown history, and navigation actions

## Data Model
Each notification stores:
- `recipientId`
- `category` (`COURSE`, `COMMENT`)
- `eventType` (`COURSE_PURCHASE_SUCCESS`, `POST_COMMENTED`, `COURSE_STUDENT_REGISTERED`)
- `title`, `message`
- `status` (`UNREAD`, `READ`)
- `payload`
- `actions[]` with `label`, `actionType`, `target`
- timestamps and `readAt`

## Backend Behavior
- `GET /api/v1/notifications` returns only the last 30 days, newest first
- `GET /api/v1/notifications/unread-count` returns unread total
- `PATCH /api/v1/notifications/:id/read` marks one notification read
- `PATCH /api/v1/notifications/read-all` marks all user notifications read
- `processPayment` publishes `COURSE_PURCHASE_SUCCESS` (for the student) and `COURSE_STUDENT_REGISTERED` (for the teacher)
- `createComment` publishes `POST_COMMENTED` only when the commenter is not the post author

## Event Payloads

### Course Purchase (Student)
Published with:
- `recipientId`
- `courseId`
- `courseName`

Generated notification:
- title: `Mua khóa học thành công`
- action target: `/courses/:courseId`

### Course Student Registered (Teacher)
Published with:
- `recipientId`
- `courseId`
- `courseName`
- `studentName`

Generated notification:
- title: `Học viên mới đăng ký`
- message: `Học viên [studentName] đã đăng ký khóa học: [courseName].`
- action target: `/teacher/courses/:courseId`

### Post Comment
Published with:
- `recipientId`
- `postId`
- `commentId`
- `postTitle`
- `authorId`
- `authorName`

Generated notification:
- title: `Bình luận mới`
- action target: `/community?postId=:postId&commentId=:commentId`

## Frontend Behavior
- The bell dropdown loads history and unread count
- Opening the dropdown marks all notifications read
- New socket notifications are prepended to the top of the list
- Clicking a notification runs its first `NAVIGATE` action
- Comment notifications open the community page, expand the target post, and scroll to the matching comment when `commentId` exists
- Purchase notifications navigate directly to the course detail page
- Older course notifications that still point to `/my-courses` should fall back to `/courses/:courseId` when `payload.courseId` exists

## Community Page Deep Link
`/community?postId=...&commentId=...` must:
- open the target post comments
- scroll the page to the target post or comment
- highlight the target briefly so the user can find it quickly

## Acceptance
- Purchase success creates a real-time notification for the student and opens the course directly
- Purchase success creates a real-time notification for the course teacher with student's name details
- Comment notification opens the correct post and comment
- Notifications persist in MongoDB
- Unread state resets on open or read-all
- Only the last 30 days are shown in the dropdown
