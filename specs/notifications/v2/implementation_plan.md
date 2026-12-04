# Notification for Course Registration to Teachers – Implementation Plan

## Goal
Notify teachers in real-time when a student successfully registers or purchases their course.

---

## Proposed Changes

### Backend

---

#### [MODIFY] [notificationConstants.js](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/src/utils/notificationConstants.js)
- Add a new event type `COURSE_STUDENT_REGISTERED` under `NOTIFICATION_EVENT_TYPES`.

```diff
 const NOTIFICATION_EVENT_TYPES = {
   COURSE_PURCHASE_SUCCESS: 'COURSE_PURCHASE_SUCCESS',
-  POST_COMMENTED: 'POST_COMMENTED'
+  POST_COMMENTED: 'POST_COMMENTED',
+  COURSE_STUDENT_REGISTERED: 'COURSE_STUDENT_REGISTERED'
 };
```

---

#### [MODIFY] [redisStreamService.js](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/src/services/redisStreamService.js)
- Register a strategy handler for the new `COURSE_STUDENT_REGISTERED` event type.
- The handler will save and emit a notification to the teacher with target link `/teacher/courses/:courseId`.

```javascript
  [NOTIFICATION_EVENT_TYPES.COURSE_STUDENT_REGISTERED]: async (recipientId, payload) => {
    const title = "Học viên mới đăng ký";
    const message = `Học viên ${payload.studentName} đã đăng ký khóa học: ${payload.courseName}.`;
    const actions = [
      {
        label: "Xem chi tiết",
        actionType: "NAVIGATE",
        target: `/teacher/courses/${payload.courseId}`,
      },
    ];

    await notificationService.saveAndEmitNotification(
      recipientId,
      NOTIFICATION_CATEGORIES.COURSE,
      NOTIFICATION_EVENT_TYPES.COURSE_STUDENT_REGISTERED,
      title,
      message,
      payload,
      actions
    );
  },
```

---

#### [MODIFY] [orderService.js](file:///c:/school/cnpmm/LearningEnglishFullStack/BackEnd/src/services/orderService.js)
- In the `processPayment` method:
  1. Retrieve student user details using `User.findById(order.userId)` to get their full name or username.
  2. If the course has a valid `teacherId`, publish the `COURSE_STUDENT_REGISTERED` event to the Redis Stream.

```javascript
      // Publish COURSE_STUDENT_REGISTERED to Redis Stream for the teacher
      try {
        if (course.teacherId) {
          const User = require("../models/User");
          const student = await User.findById(order.userId);
          const studentName = student?.profile?.fullName || student?.username || "Một học viên";

          await publishEvent("mystream:notifications", {
            eventType: NOTIFICATION_EVENT_TYPES.COURSE_STUDENT_REGISTERED,
            recipientId: course.teacherId.toString(),
            payload: {
              courseId: course._id.toString(),
              courseName: course.title,
              studentName: studentName
            },
            createdAt: new Date().toISOString()
          });
        }
      } catch (streamError) {
        console.error("Lỗi khi publish event học viên đăng ký vào Redis Stream:", streamError);
      }
```

---

## Verification Plan

### Manual Verification
1. Purchase a course with a test user account.
2. Verify that the buying user receives the `COURSE_PURCHASE_SUCCESS` notification.
3. Log in as the teacher of that course, or check the teacher's notification list/socket connection.
4. Verify that the teacher receives the `COURSE_STUDENT_REGISTERED` notification stating `"Học viên [studentName] đã đăng ký khóa học: [courseName]"` in real-time.
5. Click on the notification and check that it navigates to `/teacher/courses/:courseId`.
